import {service} from './service.mjs'
import {randomBytes,randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import test from 'node:test'
test('Tenant isolation, grant expiry, consent, retention, check-ins and referrals',async()=>{
 const origin='https://test.invalid', {db,route:r,addOrg,grant,purge,server}=service(':memory:',randomBytes(32),origin)
 const a=addOrg('A'),b=addOrg('B'),m=grant(a,'manager'),x=grant(b,'manager'),c=grant(a,'clinician'),y=grant(b,'clinician'),v=grant(a,'analyst')
 const create={title:'Open house',day:'2027-02-10',target:90,venue:'Hall'}
 const {id}=r('create',create,m),event={event:id}
 assert.throws(()=>r('create',create,v))
 assert.throws(()=>r('event',event))
 assert.throws(()=>r('toggle',{id,open:true},x))
 assert.throws(()=>r('dashboard',{},'invalid'))
 r('toggle',{id,open:true},m)
 assert.equal(r('event',event).name,'A')
 const visit={...event,nonce:randomUUID(),consent:true,adult:true}
 assert.throws(()=>r('visit',{...visit,consent:false}))
 r('visit',visit);r('visit',visit)
 assert.equal(r('dashboard',{},v).events[0].visits,1)
 assert.equal(r('dashboard',{},x).events.length,0)
 const referral={...visit,phone:'+000000000000'}
 assert.throws(()=>r('refer',referral))
 db.exec('UPDATE orgs SET clinical=1')
 assert.throws(()=>r('refer',{...referral,consent:false}))
 const {receipt}=r('refer',referral)
 assert.equal(r('dashboard',{},m).cases.length,0)
 const item=r('dashboard',{},c).cases[0]
 assert.equal(item.contact,undefined)
 assert.notEqual(db.prepare('SELECT contact FROM cases').get().contact,referral.phone)
 for(const t of [x,m,y,v])assert.throws(()=>r('contact',item,t))
 assert.equal(r('contact',item,c).phone,referral.phone)
 for(const state of ['Contacted','Referred'])r('case',{...item,state},c)
 for(const due of ['2001-01-01','2099-01-01'])assert.throws(()=>r('case',{...item,state:'Follow-up',due},c))
 const due=new Date(Date.now()+3600000).toISOString().slice(0,10)
 r('case',{...item,state:'Follow-up',due},c)
 assert.equal(r('dashboard',{},c).cases[0].priority,'Due today')
 r('case',{...item,state:'Closed'},c)
 assert.throws(()=>r('contact',item,c))
 assert.equal(db.prepare('SELECT contact FROM cases').get().contact,'')
 r('withdraw',{receipt});assert.equal(r('dashboard',{},c).cases.length,0)
 r('refer',referral);db.exec('UPDATE cases SET created=1');purge()
 assert.equal(r('dashboard',{},c).cases.length,0)
 r('toggle',{id,open:false},m);assert.throws(()=>r('visit',visit))
 db.exec('UPDATE staff SET expires=1');assert.throws(()=>r('dashboard',{},c))
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{
 const url='http://127.0.0.1:'+server.address().port+'/outreach/'
 assert.match(await (await fetch(url)).text(),/outreach-service/)
 assert.equal((await fetch(url+'api/dashboard',{method:'POST',headers:{Origin:'https://evil.invalid','Content-Type':'application/json'},body:'{}'})).status,403)
 }finally{server.close();db.close()}
})
import {createHash} from 'node:crypto'
test('Application review, roles, aggregate preservation, suspensions and revocation',()=>{
 const key=randomBytes(32).toString('hex'),hash=k=>createHash('sha256').update(k).digest('hex')
 const {route:r,db,purge}=service(':memory:',null,'https://example.test',hash(key))
 const {code}=r('apply',{name:'Sample',tier:'Enterprise'},'')
 const id=hash(code)
 assert.throws(()=>r('dashboard',{},code))
 assert.throws(()=>r('decide',{id,verified:true,decision:'Approve'},code))
 assert.throws(()=>r('decide',{id,decision:'Approve'},key))
 r('decide',{id,verified:true,decision:'Approve'},key)
 const org=r('dashboard',{},code).org.id
 assert.throws(()=>r('decide',{id,verified:true,decision:'Approve'},key))
 const {access}=r('issue',{id:org,label:'Data officer',role:'analyst'},key)
 const {id:event}=r('create',{title:'Event',target:50,venue:'School',day:'2020-01-01'},code)
 r('toggle',{id:event,open:true},code)
 r('visit',{event,nonce:randomUUID(),consent:true,adult:true},'')
 assert.equal(r('event',{event},'').clinical,0)
 r('suspend',{id:org,block:true},key)
 assert.throws(()=>r('event',{event},''));assert.throws(()=>r('dashboard',{},access))
 r('suspend',{id:org,block:false},key)
 r('toggle',{id:event,open:false},code)
 purge();purge()
 assert.equal(db.prepare('SELECT COUNT(*) n FROM visits').get().n,0)
 assert.equal(r('dashboard',{},access).events[0].visits,1)
 r('revoke',{id:hash(access)},key);assert.throws(()=>r('dashboard',{},access))
 db.close()
})
import {createStore} from './store.mjs'
import {DatabaseSync} from 'node:sqlite'
test('Hosted approvals ignore request-supplied administrator flags and local service keys',()=>{
 const db=new DatabaseSync(':memory:')
 const r=createStore(db,null,'https://example.test','',true).route
 const {code}=r('apply',{name:'Trial NGO',tier:'Professional'},'')
 const id=createHash('sha256').update(code).digest('hex')
 const d={id,verified:true,decision:'Approve',admin:true,verifiedOwner:true}
 assert.throws(()=>r('decide',d,code))
 assert.throws(()=>r('dashboard',d,code))
 r('decide',d,'',true)
 assert.equal(r('dashboard',{},code).role,'manager')
 assert.throws(()=>r('issue',d,code))
 db.close()
})
import {lesson,topicOf,selectPrompt} from './education.mjs'
test('Only clinicians can request fixed education topics. Never send client text or return model text.',async()=>{
 const {db,route,grant,addOrg}=service(':memory:',null,'https://example.test')
 const org=addOrg('Private organisation')
 const payload={topic:'handover'}
 for(const role of ['manager','analyst'])assert.throws(()=>route('education',payload,grant(org,role)))
 assert.equal(route('education',payload,grant(org,'clinician')).allowed,true)
 for(const d of [{topic:'other'},{topic:'privacy',name:'forbidden'},{topic:'constructor'},{topic:['privacy']}])assert.throws(()=>topicOf(d))
 const index=await selectPrompt({run:async(model,d)=>{assert(!JSON.stringify(d).includes('Private organisation'));return {response:'B'}}},topicOf(payload))
 assert.equal(index,1)
 assert.equal(lesson('handover',index).questions.length,2)
 assert.equal(await selectPrompt({run:async()=>({response:'unapproved output'})},'privacy'),null)
 assert.equal(lesson('consent',null).assisted,false)
 db.close()
})

test('Production probe survives restarts, rejects key loss, substitutions and modified data',async()=>{
 const {verifyContactKey,contactCipher}=await import('./store.mjs')
 const {db}=service(':memory:',null,'https://test.invalid')
 const key=randomBytes(32),encoded=key.toString('base64')
 for(const bad of [undefined,'',encoded.slice(1),encoded+' ',randomBytes(33).toString('base64')])assert.equal(verifyContactKey(db,bad),null)
 assert.deepEqual(verifyContactKey(db,encoded),key)
 const read=()=>db.prepare('SELECT sealed FROM contact_key_check').get().sealed
 const original=read()
 assert.equal(verifyContactKey(db,randomBytes(32).toString('base64')),null)
 assert.equal(read(),original)
 assert.deepEqual(verifyContactKey(db,encoded),key)
 assert.equal(db.prepare('SELECT count(*) n FROM cases').get().n,0)
 const c=contactCipher(key,'synthetic','record-a')
 assert.notEqual(c,contactCipher(key,'synthetic','record-a'))
 assert.throws(()=>contactCipher(key,c,'record-b',true))
 assert.equal(contactCipher(key,c,'record-a',true),'synthetic')
 db.exec("UPDATE contact_key_check SET sealed='damaged'")
 assert.equal(verifyContactKey(db,encoded),null)
 assert.equal(read(),'damaged')
 db.close()
})

test('Facility details restricted to administrator and purged after expiry',()=>{
 const admin='a'.repeat(64)
 const {db,route,purge}=service(':memory:',null,'https://test.invalid',createHash('sha256').update(admin).digest('hex'))
 const f={name:'Test PHC',tier:'Community',kind:'Primary health centre',region:'FCT',lga:'Bwari',office:'office@example.invalid',interest:'Both'}
 for(const invalid of [{office:'bad'},{kind:'bad'},{interest:'bad'},{region:''}])assert.throws(()=>route('apply',{...f,...invalid},''))
 const {code}=route('apply',f,'')
 const item=route('dashboard',{},admin).applications[0]
 assert.equal(item.office,f.office)
 route('decide',{id:item.id,decision:'Approve',verified:true},admin)
 const view=route('dashboard',{},code)
 assert(!JSON.stringify(view).includes(f.office))
 assert.equal(view.org.clinical,0)
 route('apply',f,'')
 db.exec('UPDATE applications SET created=0')
 purge()
 assert.equal(db.prepare('SELECT count(*) n FROM facilities').get().n,1)
 db.close()
})

test('Tracking requires the full key and withdrawal cannot undo review',()=>{
 const admin='e'.repeat(64)
 const {db,route}=service(':memory:',null,'https://test.invalid',createHash('sha256').update(admin).digest('hex'))
 const apply=()=>route('apply',{name:'Test',tier:'Community'},'')
 const {code,reference}=apply(),status=k=>route('application-status',{},k)
 assert.throws(()=>status(reference))
 assert.throws(()=>status('a'.repeat(48)))
 assert.equal(status(code).stage,'Pending')
 assert.throws(()=>route('cancel-application',{},code))
 const item=route('dashboard',{},admin).applications[0]
 route('decide',{id:item.id,decision:'Approve',verified:true},admin)
 assert.equal(status(code).stage,'Approved')
 assert.throws(()=>route('cancel-application',{confirm:true},code))
 const other=apply()
 route('cancel-application',{confirm:true},other.code)
 assert.throws(()=>status(other.code))
 db.exec('UPDATE applications SET created=0')
 assert.throws(()=>status(code))
 db.close()
})
test('Restricted notification feed, rotation, expiry and revocation',()=>{
 const admin='a'.repeat(64)
 const {db,route:r}=service(':memory:',null,'https://test.invalid',createHash('sha256').update(admin).digest('hex'))
 const issue=()=>r('alert-enable',{confirm:true},admin).access
 const key=issue(),feed=k=>r('alert-feed',{},k)
 assert.equal(feed(key).count,0)
 r('apply',{name:'Private NGO',tier:'Community'},'')
 assert.deepEqual(Object.keys(feed(key)),['count','revision'])
 assert.equal(feed(key).count,1)
 assert.ok(r('dashboard',{},admin).mail.seen)
 for(const path of ['dashboard','alert-enable','alert-disable'])assert.throws(()=>r(path,{confirm:true},key))
 const next=issue()
 assert.throws(()=>feed(key))
 db.exec('UPDATE alert_keys SET expires=0')
 assert.throws(()=>feed(next))
 const last=issue()
 r('alert-disable',{confirm:true},admin)
 assert.throws(()=>feed(last))
 db.close()
})
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
test('Email installation, digest cooldown, retry and fixed recipient',()=>{
 const src=readFileSync(new URL('../../outreach/app.js',import.meta.url),'utf8').split('// Email script start')[1].split('// Email script end')[0]
 const props={MINDCHECK_ALERT_KEY:'mc_alert_'+'a'.repeat(48)},sent=[],triggers=[]
 let revision='a',now=5000000,status=200
 const ctx={Date:{now:()=>now},Session:{getEffectiveUser:()=>({getEmail:()=> 'Speaaakout@gmail.com'})},
 LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k]??null,setProperties:v=>Object.assign(props,v)})},
 UrlFetchApp:{fetch:()=>({getResponseCode:()=>status,getContentText:()=>JSON.stringify({count:2,revision})})},
 MailApp:{sendEmail:(...args)=>sent.push(args)},ScriptApp:{getProjectTriggers:()=>triggers,newTrigger:name=>({timeBased:()=>({everyMinutes:n=>({create:()=>triggers.push({getHandlerFunction:()=>name,n})})})})}}
 runInNewContext(src,ctx)
 ctx.installMindCheckAlerts()
 assert.equal(triggers[0].n,15)
 assert.equal(sent[0][0],'speaaakout@gmail.com')
 ctx.checkMindCheckAlerts({})
 revision='b'
 ctx.checkMindCheckAlerts({})
 assert.equal(sent.length,1)
 now+=3600001
 status=503
 assert.throws(()=>ctx.checkMindCheckAlerts())
 status=200
 ctx.checkMindCheckAlerts()
 now+=3600001
 ctx.checkMindCheckAlerts()
 assert.equal(sent.length,2)
})
