import {nextChannel,dispatch,reminder} from './reminders.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
const now=Date.UTC(2026,11,28,9)
const job={to:'2348000000000',active:true,email:'person@example.invalid',verifiedEmail:true,verifiedNumber:true,withdrawn:false,adult:true,due:now,expires:now+86400000,whatsappConsent:true,emailConsent:true,waState:'unsent',emailState:'unsent',privateNote:'do not transmit'}
const config={emailReady:true,whatsappReady:true,replyMonitoring:true,sender:'test@speakoutmentalhealth.org',enabled:true,version:'v25.0',phoneId:'12345678',templateApproved:true,senderApproved:true,brevoToken:'synthetic',metaToken:'synthetic'}
test('Only confirmed failure allows fallback after a WhatsApp attempt',()=>{
 assert.equal(nextChannel(job,now),'whatsapp')
 assert.equal(nextChannel({...job,whatsappConsent:false},now),'email')
 assert.equal(nextChannel({...job,waState:'failed'},now),'email')
 for(const delta of [{withdrawn:true},{active:false},{adult:false},{verifiedNumber:false},{to:'invalid'},{expires:now},{due:now+1000},{emailState:'accepted'},{waState:'failed',emailConsent:false},...['unknown','delivered','accepted','read','sending'].map(waState=>({waState}))])assert.equal(nextChannel({...job,...delta},now),null)
 assert.equal(nextChannel(job,now+10*3600000),null)
})
test('No real provider traffic, health text or secrets in outcomes',async()=>{
 const calls=[]
 const send=async(url,init)=>{
  calls.push(JSON.parse(init.body))
  return Response.json(url.includes('facebook.com')?{messages:[{id:'wa'}]}:{messageId:'email'})
 }
 assert.equal((await dispatch(job,now,{},send)).state,'held')
 assert.equal((await dispatch(job,now,config,send)).id,'wa')
 assert.equal((await dispatch({...job,waState:'failed'},now,config,send)).id,'email')
 assert.equal(calls.length,2)
 assert(!JSON.stringify(calls).includes(job.privateNote))
 assert(reminder.length<=160)
 assert.deepEqual(await dispatch(job,now,config,async()=>{throw Error('secret')}),{channel:'whatsapp',state:'unknown'})
})

import {DatabaseSync} from 'node:sqlite'
import {deliveryLedger} from './delivery.mjs'
import {wrapContactKey} from './recovery.mjs'
import {generateKeyPairSync,privateDecrypt,randomBytes,createHash,constants} from 'node:crypto'
test('Single claim survives a concurrent retry, fresh consent required after delivery failure',async()=>{
 const db=new DatabaseSync(':memory:'),q=deliveryLedger(db)
 const calls=[],id='x'.repeat(24)
 const run=(extra={})=>q.run(id,now,()=>({...job,...extra}),config,async(url)=>{
  calls.push(url)
  return Response.json(url.includes('facebook.com')?{messages:[{id:'wa_123'}]}:{messageId:'email_123'})
 })
 assert.deepEqual(await Promise.all([run(),run()]),['accepted','held'])
 assert.equal(q.verifiedReceipt('email','wa_123','failed'),false)
 assert.equal(q.verifiedReceipt('whatsapp','wa_123','failed'),true)
 assert.equal(q.verifiedReceipt('whatsapp','wa_123','failed'),false)
 assert.equal(await run({withdrawn:true}),'held')
 assert.equal(await run({emailConsent:false}),'held')
 assert.equal(await run(),'accepted')
 assert.equal(await run(),'held')
 assert.equal(q.verifiedReceipt('email','email_123','delivered'),true)
 assert.equal(calls.length,2)
 const rows=JSON.stringify(db.prepare('SELECT * FROM delivery_claims').all())
 for(const value of [job.email,job.to,job.privateNote,'wa_123','email_123',id])assert(!rows.includes(value))
 q.purge(job.expires)
 assert.equal(db.prepare('SELECT count(*) n FROM delivery_claims').get().n,0)
 db.close()
})
test('Unknown provider result stays held across ledger reinitialisation',async()=>{
 const db=new DatabaseSync(':memory:')
 let n=0
 const send=()=>deliveryLedger(db).run('y'.repeat(24),now,()=>job,config,async()=>{n++;throw Error()})
 assert.equal(await send(),'unknown')
 assert.equal(await send(),'held')
 assert.equal(n,1)
 db.close()
})
test('Synthetic offline recovery drill validates destination and restores exactly 32 bytes',async()=>{
 const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:3072})
 const der=publicKey.export({type:'spki',format:'der'})
 const pin={arn:'arn:aws:kms:eu-west-1:000000000000:key/00000000-0000-0000-0000-000000000000',sha256:createHash('sha256').update(der).digest('hex')}
 const descriptor={KeySpec:'RSA_3072',KeyUsage:'ENCRYPT_DECRYPT',KeyId:pin.arn,PublicKey:der.toString('base64'),EncryptionAlgorithms:['RSAES_OAEP_SHA_256']}
 const secret=randomBytes(32)
 await assert.rejects(wrapContactKey(secret,descriptor,{...pin,sha256:'incorrect'}))
 await assert.rejects(wrapContactKey(secret,{...descriptor,KeyUsage:'SIGN_VERIFY'},pin))
 const bundle=await wrapContactKey(secret,descriptor,pin)
 assert(!JSON.stringify(bundle).includes(secret.toString('base64')))
 const restored=privateDecrypt({key:privateKey,padding:constants.RSA_PKCS1_OAEP_PADDING,oaepHash:'sha256'},Buffer.from(bundle.ciphertext,'base64'))
 assert.deepEqual(restored,secret)
 secret.fill(0);restored.fill(0)
})

import {verifiedEvents} from './whatsapp-events.mjs'
import {createHmac} from 'node:crypto'
test('Signed notifications restrict account, drop free text, prefer delivery and recognise opt-outs',()=>{
 const cfg={appSecret:'synthetic secret for tests',accountId:'1234567',phoneId:'3456789'}
 const value={messaging_product:'whatsapp',metadata:{phone_number_id:cfg.phoneId},
  messages:[{id:'m1',from:job.to,text:{body:' Stop! '}},{id:'m2',from:job.to,text:{body:'private note'}}],
  statuses:[{id:'a',status:'sent'},{id:'a',status:'read'},{id:'a',status:'failed'},{id:'b',status:'failed'}]}
 const bytes=Buffer.from(JSON.stringify({object:'whatsapp_business_account',entry:[{id:cfg.accountId,changes:[{field:'messages',value}]}]}))
 const sig='sha256='+createHmac('sha256',cfg.appSecret).update(bytes).digest('hex')
 assert.equal(verifiedEvents(Buffer.concat([bytes,Buffer.from(' ')]),sig,cfg),null)
 assert.equal(verifiedEvents(bytes,'',cfg),null)
 for(const field of ['phoneId','accountId'])assert.deepEqual(verifiedEvents(bytes,sig,{...cfg,[field]:'999999'}),{suppress:[],receipts:[]})
 assert.deepEqual(verifiedEvents(bytes,sig,cfg),{suppress:[{sourceId:'m1',to:job.to}],receipts:[{id:'a',status:'delivered'},{id:'b',status:'failed'}]})
})

test('Email without a phone requires separate permission, verified inbox and monitored replies',async()=>{
 const only={...job,to:undefined,verifiedNumber:false,whatsappConsent:false}
 let calls=0
 const transport=async(url,opts)=>{
  calls++
  assert.equal(url,'https://api.brevo.com/v3/smtp/email')
  const data=JSON.parse(opts.body)
  assert.deepEqual(data.to,[{email:only.email}])
  assert(!opts.body.includes(job.privateNote))
  assert(!opts.body.includes(job.to))
  assert.equal(opts.headers['api-key'],config.brevoToken)
  return Response.json({messageId:'email-001'})
 }
 for(const delta of [{emailConsent:false},{verifiedEmail:false},{email:'one@two.ng\r\nBCC: x@y.ng'},{withdrawn:true}]){
  assert.equal((await dispatch({...only,...delta},now,config,transport)).state,'held')
 }
 for(const delta of [{replyMonitoring:false},{emailReady:false},{senderApproved:false},{enabled:false}]){
  assert.equal((await dispatch(only,now,{...config,...delta},transport)).state,'held')
 }
 assert.equal((await dispatch(only,now,config,transport)).state,'accepted')
 assert.equal(calls,1)
})
