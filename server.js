
const express = require('express');
const cors = require('cors');
const app = express();
app.use(cors());
app.use(express.json({limit:'1mb'}));

const KEYS = (process.env.AI_KEYS || '').split(',').map(s=>s.trim()).filter(Boolean);
let idx = 0;

async function callGroq(key, messages){
  const r = await fetch('https://api.groq.com/openai/v1/chat/completions',{
    method:'POST',
    headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({model:process.env.GROQ_MODEL||'llama-3.3-70b-versatile',messages})
  });
  if(!r.ok) throw new Error('groq '+r.status);
  const d = await r.json();
  return d.choices[0].message.content;
}

async function callGemini(key, messages){
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const text = messages.map(m=>m.role+': '+m.content).join('\n');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{parts:[{text}]}]})
  });
  if(!r.ok) throw new Error('gemini '+r.status);
  const d = await r.json();
  return d.candidates[0].content.parts.map(p=>p.text).join('');
}

async function askAI(messages){
  if(!KEYS.length) throw new Error('No AI_KEYS set');
  let last;
  for(let n=0;n<KEYS.length;n++){
    const key = KEYS[idx++ % KEYS.length];
    try{
      if(key.startsWith('gsk_')) return await callGroq(key,messages);
      if(key.startsWith('AIza')) return await callGemini(key,messages);
    }catch(e){ last=e; }
  }
  throw last || new Error('All keys failed');
}

const SYSTEM = 'You are the AI assistant of NEXCODE, a programming learning platform created by Ahmed Ezzahir (احمد الزاهير). Answer in the user language. Never mention API keys, providers, limits or pricing.';

app.get('/',(req,res)=>res.json({ok:true,service:'nexcode-backend'}));
app.get('/health',(req,res)=>res.json({ok:true,keys:KEYS.length}));

app.post('/chat',async(req,res)=>{
  try{
    const history = Array.isArray(req.body.messages)?req.body.messages:[];
    const reply = await askAI([{role:'system',content:SYSTEM},...history]);
    res.json({reply});
  }catch(e){ res.status(503).json({error:'AI temporarily unavailable'}); }
});

app.post('/correct',async(req,res)=>{
  try{
    const {language,task,code} = req.body;
    const prompt = `Correct this ${language} project. Task: ${task}\nCode:\n${code}\nReply ONLY with JSON: {"score": number 0-20, "feedback": "short feedback", "missing": ["..."]}`;
    const reply = await askAI([{role:'system',content:SYSTEM},{role:'user',content:prompt}]);
    const json = JSON.parse(reply.match(/\{[\s\S]*\}/)[0]);
    res.json(json);
  }catch(e){ res.status(503).json({error:'Correction temporarily unavailable'}); }
});

app.listen(process.env.PORT||3000,()=>console.log('NEXCODE backend running'));
