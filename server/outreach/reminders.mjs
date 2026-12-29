// Server-side only. No route or timer calls this before provider and privacy approval.
// Invoke after locking the job and re-reading current consent and verified receipts.
export function nextChannel(job,now){
 if(!job||job.adult!==true||job.active!==true||job.withdrawn!==false||job.verifiedNumber!==true||
    ![now,job.due,job.expires].every(Number.isSafeInteger)||now<job.due||now>=job.expires||
    !/^234[789][01][0-9]{8}$/.test(job.to)||typeof job.to!=='string')return null
 const hour=new Date(now+3600000).getUTCHours()
 if(!(hour>=9&&hour<18)||job.smsState!=='unsent')return null
 if(job.waState==='unsent'&&job.whatsappConsent===true)return 'whatsapp'
 if(job.smsConsent===true&&(job.waState==='failed'||(job.waState==='unsent'&&job.whatsappConsent===false)))return 'sms'
 return null
}

export const reminder='SpeakOut: This is the reminder you requested. Please check your schedule. To stop reminders, contact speaaakout@gmail.com.'
// A network timeout is ambiguous. Never retry or fall back based on an ambiguous outcome.
export async function dispatch(job,now,config,transport){
 const channel=nextChannel(job,now)
 if(!channel||(channel==='sms'&&config?.allowSms!==true)||config?.enabled!==true||typeof transport!=='function')return {state:'held'}
 let url,body,secret
 if(channel==='whatsapp'){
  if(!/^v[0-9]{2}\.0$/.test(config.version)||!/^\d{6,24}$/.test(config.phoneId)||config.templateApproved!==true)return {state:'held'}
  url='https://graph.facebook.com/'+config.version+'/'+config.phoneId+'/messages'
  body={messaging_product:'whatsapp',to:job.to,type:'template',template:{name:'speakout_requested_reminder',language:{code:'en'}}}
  secret=config.metaToken
 }else{
  if(config.senderApproved!==true)return {state:'held'}
  url='https://www.bulksmsnigeria.com/api/v2/sms'
  body={from:'SpeakOut',to:job.to,body:reminder,gateway:'direct-refund'}
  secret=config.smsToken
 }
 if(typeof secret!=='string'||!secret.trim())return {state:'held'}
 try{
  const res=await transport(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',Authorization:'Bearer '+secret,Accept:'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
  const r=await res.json()
  const id=channel==='sms'?(r.status==='success'&&r.code==='BSNG-0000'&&r.data?.message_id):r.messages?.[0]?.id
  if(res.ok&&typeof id==='string'&&id)return {channel,state:'accepted',id}
 }catch{}
 return {channel,state:'unknown'}
}
