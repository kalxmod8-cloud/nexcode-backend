
const KEYS=(process.env.AI_KEYS||'').split(',').map(s=>s.trim()).filter(Boolean);
let idx=Math.floor(Math.random()*Math.max(KEYS.length,1));
async function groq(key,messages){
 const r=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.GROQ_MODEL||'llama-3.3-70b-versatile',messages})});
 if(!r.ok)throw new Error('groq '+r.status);
 const d=await r.json();return d.choices[0].message.content;
}
async function gemini(key,messages){
 const model=process.env.GEMINI_MODEL||'gemini-2.0-flash';
 const text=messages.map(m=>m.role+': '+m.content).join('\n');
 const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({contents:[{parts:[{text}]}]})});
 if(!r.ok)throw new Error('gemini '+r.status);
 const d=await r.json();return d.candidates[0].content.parts.map(p=>p.text).join('');
}

async function openrouter(key,messages){
 const r=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENROUTER_MODEL||'meta-llama/llama-3.3-70b-instruct:free',messages})});
 if(!r.ok)throw new Error('openrouter '+r.status);
 const d=await r.json();return d.choices[0].message.content;
}
async function askAI(messages){
 if(!KEYS.length)throw new Error('No AI_KEYS');
 let last;
 for(let n=0;n<KEYS.length;n++){
  const key=KEYS[idx++%KEYS.length];
  try{
   if(key.startsWith('gsk_'))return await groq(key,messages);
   if(key.startsWith('AIza'))return await gemini(key,messages);
   if(key.startsWith('sk-or-'))return await openrouter(key,messages);
  }catch(e){last=e;}
 }
 throw last||new Error('All keys failed');
}
const SYSTEM='You are the AI assistant of NEXCODE, a programming learning platform created by Ahmed Ezzahir (احمد الزاهير). Answer in the user language. Never mention API keys, providers, limits or pricing.';
module.exports={askAI,SYSTEM,KEYS};
