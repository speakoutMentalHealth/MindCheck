import {nextChannel,dispatch,reminder} from './reminders.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const now=Date.UTC(2026,11,28,9)
const job={to:'2348000000000',active:true,verifiedNumber:true,withdrawn:false,adult:true,due:now,expires:now+86400000,whatsappConsent:true,smsConsent:true,waState:'unsent',smsState:'unsent',privateNote:'do not transmit'}
const config={enabled:true,version:'v25.0',phoneId:'12345678',templateApproved:true,senderApproved:true,smsToken:'synthetic',metaToken:'synthetic'}
test('Only confirmed failure allows fallback after a WhatsApp attempt',()=>{
 assert.equal(nextChannel(job,now),'whatsapp')
 assert.equal(nextChannel({...job,whatsappConsent:false},now),'sms')
 assert.equal(nextChannel({...job,waState:'failed'},now),'sms')
 for(const delta of [{withdrawn:true},{active:false},{adult:false},{verifiedNumber:false},{to:'invalid'},{expires:now},{due:now+1000},{smsState:'accepted'},{waState:'failed',smsConsent:false},...['unknown','delivered','accepted','read','sending'].map(waState=>({waState}))])assert.equal(nextChannel({...job,...delta},now),null)
 assert.equal(nextChannel(job,now+10*3600000),null)
})
test('No real provider traffic, health text or secrets in outcomes',async()=>{
 const calls=[]
 const send=async(url,init)=>{
  calls.push(JSON.parse(init.body))
  return Response.json(url.includes('facebook.com')?{messages:[{id:'wa'}]}:{status:'success',code:'BSNG-0000',data:{message_id:'sms'}})
 }
 assert.equal((await dispatch(job,now,{},send)).state,'held')
 assert.equal((await dispatch(job,now,config,send)).id,'wa')
 assert.equal((await dispatch({...job,waState:'failed'},now,config,send)).id,'sms')
 assert.equal(calls.length,2)
 assert(!JSON.stringify(calls).includes(job.privateNote))
 assert(reminder.length<=160)
 assert.deepEqual(await dispatch(job,now,config,async()=>{throw Error('secret')}),{channel:'whatsapp',state:'unknown'})
})
