const {KEYS}=require('./_lib');
module.exports=(req,res)=>res.json({ok:true,service:'nexcode',keys:KEYS.length});
