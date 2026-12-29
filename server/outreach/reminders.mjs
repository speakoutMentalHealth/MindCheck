// Version two, server only. No active route or scheduler. Re-read consent before every send.
const validAddress=value=>typeof value==='string'&&value.length<=254&&/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,63}$/i.test(value)&&!/[\r\n]/.test(value)
export function nextChannel(job,now){
 if(!job||job.adult!==true||job.active!==true||job.withdrawn!==false||
    ![now,job.due,job.expires].every(Number.isSafeInteger)||now<job.due||now>=job.expires)return null
 const hour=new Date(now+3600000).getUTCHours()
 if(!(hour>=9&&hour<18)||job.emailState!=='unsent')return null
 if(job.waState==='unsent'&&job.whatsappConsent===true&&job.verifiedNumber===true&&
    typeof job.to==='string'&&/^234[789][01][0-9]{8}$/.test(job.to))return 'whatsapp'
 if(job.emailConsent===true&&job.verifiedEmail===true&&validAddress(job.email)&&
   (job.waState==='failed'||(job.waState==='unsent'&&job.whatsappConsent===false)))return 'email'
 return null
}
export const reminder='This is the reminder you requested. Please check your schedule. To stop reminders, reply STOP.'
export async function dispatch(job,now,config,transport){
 const channel=nextChannel(job,now)
 if(!channel||config?.enabled!==true||typeof transport!=='function')return {state:'held'}
 let url,body,secret
 if(channel==='whatsapp'){
  if(!/^v[0-9]{2}\.0$/.test(config.version)||!/^\d{6,24}$/.test(config.phoneId)||config.templateApproved!==true||config.whatsappReady!==true)return {state:'held'}
  url='https://graph.facebook.com/'+config.version+'/'+config.phoneId+'/messages'
  body={messaging_product:'whatsapp',to:job.to,type:'template',template:{name:'speakout_requested_reminder',language:{code:'en'}}}
  secret=config.metaToken
 }else{
  if(config.emailReady!==true||config.senderApproved!==true||!validAddress(config.sender)||
    !config.sender.endsWith('@speakoutmentalhealth.org')||config.replyMonitoring!==true)return {state:'held'}
  url='https://api.brevo.com/v3/smtp/email'
  body={sender:{name:'SpeakOut',email:config.sender},replyTo:{email:config.sender},to:[{email:job.email}],subject:'Your requested reminder',textContent:reminder}
  secret=config.brevoToken
 }
 if(typeof secret!=='string'||!secret.trim())return {state:'held'}
 const auth=channel==='email'?{'api-key':secret}:{Authorization:'Bearer '+secret}
 try{
  const res=await transport(url,{method:'POST',redirect:'error',headers:{'Content-Type':'application/json',...auth,Accept:'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)})
  const r=await res.json()
  const id=channel==='email'?r.messageId:r.messages?.[0]?.id
  if(res.ok&&typeof id==='string'&&id)return {channel,state:'accepted',id}
 }catch{}
 return {channel,state:'unknown'}
}
