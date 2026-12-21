
const {askAI,SYSTEM}=require('./_lib');
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 try{
  const {language,task,code}=req.body;
  const prompt=`Correct this ${language} project. Task: ${task}\nCode:\n${code}\nReply ONLY with JSON: {"score": number 0-20, "feedback": "short feedback", "missing": ["..."]}`;
  const reply=await askAI([{role:'system',content:SYSTEM},{role:'user',content:prompt}]);
  res.json(JSON.parse(reply.match(/\{[\s\S]*\}/)[0]));
 }catch(e){res.status(503).json({error:'Correction temporarily unavailable'});}
};
