
const SYSTEM = `You are NEXCODE assistant, a programming tutor. Creator and founder of NEXCODE is Ahmed Ezzahir (احمد الزاهير), email kalxmod8@gmail.com. Answer in the same language as the user (Arabic, French or English). Explain clearly with small code examples. Never mention API keys or providers.`;
function keys(){ return (process.env.AI_KEYS||"").split(/[,\n]/).map(s=>s.trim()).filter(Boolean); }
async function openaiStyle(url,key,models,messages,label){
  let last;
  for(const model of models){
    try{
      const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},body:JSON.stringify({model,messages:[{role:"system",content:SYSTEM},...messages]})});
      if(!r.ok) throw new Error(label+" "+r.status+" "+model);
      const d=await r.json(); const t=d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content;
      if(t) return t; throw new Error(label+" empty");
    }catch(e){last=e;}
  }
  throw last;
}
async function tryGemini(key,messages){
  const models=["gemini-3.8-flash","gemini-3.5-flash-lite","gemini-2.5-flash"];
  const contents=messages.map(m=>({role:m.role==="assistant"?"model":"user",parts:[{text:m.content}]}));
  let last;
  for(const model of models){
    try{
      const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":key},body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents})});
      if(!r.ok) throw new Error("gemini "+r.status+" "+model);
      const d=await r.json(); return d.candidates[0].content.parts.map(p=>p.text).join("");
    }catch(e){last=e;}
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
      if(key.startsWith("gsk_")) reply=await openaiStyle("https://api.groq.com/openai/v1/chat/completions",key,["openai/gpt-oss-120b","openai/gpt-oss-20b","llama-3.3-70b-versatile","llama-3.1-8b-instant"],messages,"groq");
      else if(key.startsWith("sk-or-")) reply=await openaiStyle("https://openrouter.ai/api/v1/chat/completions",key,["openrouter/free","google/gemma-4-31b-it:free","google/gemma-4-26b-a4b-it:free","nvidia/nemotron-3.5-lightning:free"],messages,"openrouter");
      else if(key.startsWith("AIza")||key.startsWith("AQ.")) reply=await tryGemini(key,messages);
      else {errors.push("unknown key format");continue;}
      if(reply) return res.status(200).json({reply});
    }catch(e){errors.push(e.message);}
  }
  return res.status(503).json({error:"AI temporarily unavailable",details:errors});
}
