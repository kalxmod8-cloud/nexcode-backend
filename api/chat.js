
const {askAI,SYSTEM}=require('./_lib');
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 try{
  const history=Array.isArray(req.body.messages)?req.body.messages:[];
  const reply=await askAI([{role:'system',content:SYSTEM},...history]);
  res.json({reply});
 }catch(e){res.status(503).json({error:'AI temporarily unavailable'});}
};
