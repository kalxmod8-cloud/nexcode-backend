
const SYSTEM = `You are NEXCODE assistant, a programming tutor. Creator and founder of NEXCODE is Ahmed Ezzahir (احمد الزاهير), email kalxmod8@gmail.com. Answer in the same language as the user (Arabic, French or English). Explain clearly with small code examples. Never mention API keys or providers.`;

function keys(){ return (process.env.AI_KEYS||"").split(/[,\n]/).map(s=>s.trim()).filter(Boolean); }

async function tryGroq(key, messages){
  const r = await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify({model:"llama-3.3-70b-versatile",messages:[{role:"system",content:SYSTEM},...messages]})});
  if(!r.ok) throw new Error("groq "+r.status);
  const d = await r.json(); return d.choices[0].message.content;
}
async function tryOpenRouter(key, messages){
  const models=["meta-llama/llama-3.3-70b-instruct:free","deepseek/deepseek-chat-v3-0324:free","google/gemini-2.0-flash-exp:free"];
  let last;
  for(const model of models){
    try{
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify({model,messages:[{role:"system",content:SYSTEM},...messages]})});
      if(!r.ok) throw new Error("openrouter "+r.status);
      const d = await r.json(); return d.choices[0].message.content;
    }catch(e){ last=e; }
  }
  throw last;
}
async function tryGemini(key, messages){
  const models=["gemini-2.5-flash","gemini-2.0-flash","gemini-1.5-flash"];
  let last;
  const contents=messages.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}));
  for(const model of models){
    try{
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents})});
      if(!r.ok) throw new Error("gemini "+r.status);
      const d = await r.json(); return d.candidates[0].content.parts.map(p=>p.text).join("");
    }catch(e){ last=e; }
  }
  throw last;
}

export default async function handler(req,res){
  if(req.method!=="POST") return res.status(405).json({error:"POST only"});
  const messages=(req.body&&req.body.messages)||[];
  const errors=[];
  for(const key of keys()){
    try{
      let reply;
      if(key.startsWith("gsk_")) reply=await tryGroq(key,messages);
      else if(key.startsWith("sk-or-")) reply=await tryOpenRouter(key,messages);
      else if(key.startsWith("AIza")) reply=await tryGemini(key,messages);
      else { errors.push("unknown key format"); continue; }
      if(reply) return res.status(200).json({reply});
    }catch(e){ errors.push(e.message); }
  }
  return res.status(503).json({error:"AI temporarily unavailable",details:errors});
}
