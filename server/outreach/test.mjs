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
 for(const state of ['Contacted','Referred','Follow-up','Closed'])r('case',{...item,state,due:'2027-03-12'},c)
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
