import {createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
const uid=()=>randomBytes(18).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const check=(x,status=400)=>{if(!x)throw Object.assign(Error('Rejected'),{status})}
const str=(s,n)=>{check(typeof s==='string'&&s.trim()&&s.length<=n&&!/[<>\x00-\x1f]/.test(s));return s.trim()}
const lagosDay=ms=>new Date(ms+3600000).toISOString().slice(0,10)
export function queueStatus(c,now=Date.now()){
 if(c.state==='Closed')return 'Closed'
 if(c.state==='Requested')return 'New request'
 if(c.state!=='Follow-up')return 'Awaiting review'
 const today=lagosDay(now)
 return c.due<today?'Overdue':c.due===today?'Due today':'Scheduled'
}
export function createStore(db,key,origin,adminDigest="",googleMode=false){
 check((!key||key.length===32)&&new URL(origin).origin===origin)

 db.exec(`
 CREATE TABLE IF NOT EXISTS orgs(id TEXT PRIMARY KEY,name TEXT,tier TEXT,clinical INTEGER,logo TEXT);
 CREATE TABLE IF NOT EXISTS staff(id TEXT PRIMARY KEY,org TEXT REFERENCES orgs,role TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,org TEXT REFERENCES orgs,title TEXT,venue TEXT,day TEXT,target INTEGER,open INTEGER);
 CREATE TABLE IF NOT EXISTS visits(event TEXT REFERENCES events,stamp TEXT,PRIMARY KEY(event,stamp));
 CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,event TEXT REFERENCES events,contact TEXT,state TEXT,due TEXT,created INTEGER,receipt TEXT UNIQUE,consent TEXT);
 CREATE TABLE IF NOT EXISTS audit(staff TEXT,action TEXT,subject TEXT,at INTEGER);`)
 db.exec(`CREATE TABLE IF NOT EXISTS applications(id TEXT PRIMARY KEY,name TEXT,tier TEXT,stage TEXT,created INTEGER,org TEXT);
 CREATE TABLE IF NOT EXISTS memberships(staff TEXT PRIMARY KEY, label TEXT, issued INTEGER);
 CREATE TABLE IF NOT EXISTS blocked(org TEXT PRIMARY KEY);
 CREATE TABLE IF NOT EXISTS facilities(application TEXT PRIMARY KEY,kind TEXT,region TEXT,lga TEXT,office TEXT,interest TEXT);
 CREATE TABLE IF NOT EXISTS alert_keys(slot INTEGER PRIMARY KEY,digest TEXT,expires INTEGER,seen INTEGER);
 CREATE TABLE IF NOT EXISTS counts(event TEXT PRIMARY KEY,n INTEGER);`)
 const one=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a)
 const crypt=(value,id,open=false)=>contactCipher(key,value,id,open)
 function addOrg(name,tier='Community'){
  check(['Community','Professional','Enterprise'].includes(tier))
  const id=uid();run("INSERT INTO orgs VALUES(?,?,?,0,'')",id,str(name,70),tier);return id
 }
 function grant(org,role){
  check(['manager','clinician','analyst'].includes(role))
  const token=uid()+uid();run('INSERT INTO staff VALUES(?,?,?,?)',hash(token),org,role,Date.now()+86400000*30);return token
 }
 function purge(){
  const t=Date.now()-30*86400000
  run('DELETE FROM cases WHERE created<?',t)
  run("DELETE FROM applications WHERE stage IN ('Pending','Declined') AND created<?",t)
  run('DELETE FROM facilities WHERE application NOT IN (SELECT id FROM applications)')
  run("DELETE FROM audit WHERE at<?",Date.now()-90*86400000)
  run("INSERT OR REPLACE INTO counts SELECT e.id,coalesce(c.n,0)+count(*) FROM events e JOIN visits v ON v.event=e.id LEFT JOIN counts c ON e.id=c.event WHERE e.open=0 AND e.day<date(?,'unixepoch') GROUP BY e.id",Math.floor(t/1000))
  run('DELETE FROM visits WHERE event IN (SELECT id FROM events WHERE open=0 AND day<date(?,\'unixepoch\'))',Math.floor(t/1000))
 }
 function route(path,d,token,verifiedOwner=false){
  const admin=googleMode?verifiedOwner===true:adminDigest.length===64 && token.length>=32 && hash(token)===adminDigest
  const auditAdmin=(subject)=>run('INSERT INTO audit VALUES(?,?,?,?)','administrator',path,subject,Date.now())
  if(path==='status')return {service:'MindCheck Outreach',applications:googleMode||/^[a-f0-9]{64}$/.test(adminDigest),clinical:false}
  if(path==='application-status'||path==='cancel-application'){
   check(typeof token==='string'&&/^[a-zA-Z0-9_-]{48}$/.test(token),403)
   const id=hash(token),a=one('SELECT stage,created FROM applications WHERE id=?',id)
   const until=a?.created+30*86400000
   check(a&&until>Date.now(),403)
   if(path==='cancel-application'){
    check(d.confirm===true,400)
    check(a.stage==='Pending',409)
    run('DELETE FROM facilities WHERE application=?',id)
    run("DELETE FROM applications WHERE id=? AND stage='Pending'",id)
    return {stage:'Withdrawn'}
   }
   return {stage:a.stage,reference:id.slice(0,12),until}
  }
  if(path==='apply'){
   check(googleMode||adminDigest.length===64,503)
   const name=str(d.name,70)
   check(['Community','Professional','Enterprise'].includes(d.tier))
   check(one("SELECT count(*) n FROM applications WHERE stage='Pending'").n<200,429)
   let facility
   if(d.kind!==undefined){
    check(['Primary health centre','Federal Medical Centre','General hospital','Teaching hospital','Private hospital','Specialist hospital','Other health facility'].includes(d.kind))
    check(['Community outreach','Referral partnership','Both'].includes(d.interest))
    const office=str(d.office,120)
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(office))
    facility=[d.kind,str(d.region,45),str(d.lga,60),office,d.interest]
   }
   const code=uid()+uid()
   run("INSERT INTO applications VALUES(?,?,?,'Pending',?,NULL)",hash(code),name,d.tier,Date.now())
   if(facility)run('INSERT INTO facilities VALUES(?,?,?,?,?,?)',hash(code),...facility)
   return {code,reference:hash(code).slice(0,12)}
  }
  if(path==='alert-feed'){
   check(typeof token==='string'&&/^mc_alert_[A-Za-z0-9_-]{48}$/.test(token),403)
   const key=one('SELECT expires FROM alert_keys WHERE slot=1 AND digest=? AND expires>?',hash(token),Date.now())
   check(key,403)
   const rows=all("SELECT id FROM applications WHERE stage='Pending' AND created>? ORDER BY id",Date.now()-30*86400000)
   run('UPDATE alert_keys SET seen=? WHERE slot=1',Date.now())
   return {count:rows.length,revision:hash(rows.map(r=>r.id).join(','))}
  }
  if(admin){
   if(path==='alert-enable'){
    check(d.confirm===true)
    const access='mc_alert_'+uid()+uid()
    run('INSERT OR REPLACE INTO alert_keys VALUES(1,?,?,0)',hash(access),Date.now()+90*86400000)
    auditAdmin('mail');return {access}
   }
   if(path==='alert-disable'){
    check(d.confirm===true)
    run('DELETE FROM alert_keys');auditAdmin('mail');return {ok:true}
   }
   if(path==='dashboard')return {role:'administrator',org:{name:'SpeakOut',tier:'Platform'},events:[],cases:[],
    mail:one('SELECT expires,seen FROM alert_keys WHERE slot=1 AND expires>?',Date.now())||null,
    metrics:one(`SELECT count(*) events,coalesce(sum(e.open),0) accepting,
      coalesce(sum(coalesce(c.n,0)),0)+(SELECT count(*) FROM visits) visits FROM events e LEFT JOIN counts c ON c.event=e.id`),
    applications:all(`SELECT a.*, b.org suspended,f.kind,f.region,f.lga,f.office,f.interest FROM applications a LEFT JOIN facilities f ON f.application=a.id LEFT JOIN blocked b ON a.org=b.org WHERE a.stage<>'Declined' AND (a.stage<>'Pending' OR a.created>?) ORDER BY a.created DESC`,Date.now()-30*86400000),
    members:all('SELECT s.id,s.org,s.role,s.expires,m.label FROM staff s LEFT JOIN memberships m ON s.id=m.staff ORDER BY s.expires DESC'),
    activity:all("SELECT action,at FROM audit WHERE staff='administrator' ORDER BY at DESC LIMIT 30")}
   const id=str(d.id,64)
   if(path==='decide'){
    const a=one("SELECT * FROM applications WHERE id=? AND stage='Pending'",id);check(a&&a.created+30*86400000>Date.now(),409)
    check(['Approve','Decline'].includes(d.decision))
    let org=null
    if(d.decision==='Approve'){
     check(d.verified===true)
     org=addOrg(a.name,a.tier)
     run("INSERT INTO staff VALUES(?,?,'manager',?)",id,org,Date.now()+30*86400000)
     run("INSERT INTO memberships VALUES(?,?,?)",id,'Initial manager',Date.now())
    }
    run("UPDATE applications SET stage=?,org=? WHERE id=?",org?'Approved':'Declined',org,id);run('INSERT INTO audit VALUES(?,?,?,?)','administrator',d.decision,id,Date.now());return {ok:true}
   }
   if(path==='issue'){
    check(one('SELECT id FROM orgs WHERE id=?',id),404)
    const label=str(d.label,50),access=grant(id,d.role)
    run('INSERT INTO memberships VALUES(?,?,?)',hash(access),label,Date.now())
    auditAdmin(id);return {access}
   }
   if(path==='revoke'){run('DELETE FROM staff WHERE id=?',id);auditAdmin(id);return {ok:true}}
   if(path==='suspend'){
    check(typeof d.block==='boolean'&&one('SELECT id FROM orgs WHERE id=?',id))
    if(d.block)run('INSERT OR IGNORE INTO blocked VALUES(?)',id)
    else run('DELETE FROM blocked WHERE org=?',id)
    auditAdmin(id);return {ok:true}
   }
   check(false,403)
  }
  const orgFields=key?'o.name,o.logo,o.clinical':'o.name,o.logo,0 AS clinical'
  const ev=()=>{const e=one('SELECT e.*,'+orgFields+' FROM events e JOIN orgs o ON e.org=o.id WHERE e.id=? AND e.open=1 AND NOT EXISTS(SELECT 1 FROM blocked b WHERE b.org=e.org)',str(d.event,28));check(e,404);return e}
  if(path==='event'){
   const {id,name,title,venue,day,logo,clinical}=ev();return {id,name,title,venue,day,logo,clinical}
  }
  if(path==='visit'){
   const e=ev();check(d.consent===true&&d.adult===true&&/^[a-f0-9-]{36}$/.test(d.nonce))
   run('INSERT OR IGNORE INTO visits VALUES(?,?)',e.id,hash(e.id+d.nonce));return {ok:true}
  }
  if(path==='refer'){
   const e=ev();check(e.clinical&&d.adult===true&&d.consent===true&&/^\+?[0-9]{8,15}$/.test(str(d.phone,16)))
   const id=uid(),receipt=uid()
   run("INSERT INTO cases VALUES(?,?,?,'Requested','',?,?,? )",id,e.id,crypt(d.phone,id),Date.now(),hash(receipt),'phone-v1')
   return {receipt}
  }
  if(path==='withdraw'){
   run('DELETE FROM cases WHERE receipt=?',hash(str(d.receipt,30)));return {ok:true}
  }
  const staff=one('SELECT * FROM staff WHERE id=? AND expires>?',hash(token),Date.now())
  check(staff,401)
  check(!one('SELECT org FROM blocked WHERE org=?',staff.org),401)
  const org=one('SELECT * FROM orgs WHERE id=?',staff.org),role=staff.role
  if(!key)org.clinical=0
  const audit=(id)=>run('INSERT INTO audit VALUES(?,?,?,?)',staff.id,path,id,Date.now())
  if(path==='education'){check(role==='clinician',403);return {allowed:true}}
  if(path==='dashboard'){
   const events=all('SELECT e.*, (SELECT count(*) FROM visits WHERE event=e.id)+coalesce((SELECT n FROM counts WHERE event=e.id),0) visits FROM events e WHERE org=? ORDER BY day DESC',org.id)
   const cases=role==='clinician'&&org.clinical?all('SELECT c.id,c.event,c.state,c.due,c.created FROM cases c JOIN events e ON c.event=e.id WHERE e.org=? ORDER BY c.created DESC',org.id):[]
   for(const c of cases)c.priority=queueStatus(c)
   const outcomes=all("SELECT c.event,count(*) AS requests,sum(c.state='Closed') AS closed,sum(c.state='Follow-up') AS followups,sum(c.state='Referred') AS referrals FROM cases c JOIN events e ON e.id=c.event WHERE e.org=? GROUP BY c.event HAVING count(*)>=10",org.id)
   if(org.clinical)for(const row of outcomes){
    const event=events.find(e=>e.id===row.event)
    event.outcomes={requests:row.requests}
    for(const k of ['closed','followups','referrals'])if(row[k]>=5&&row.requests-row[k]>=5)event.outcomes[k]=row[k]
   }
   return {org,role,events,cases}
  }
  if(path==='case'||path==='contact'){
   check(role==='clinician'&&org.clinical,403)
   const c=one('SELECT c.* FROM cases c JOIN events e ON c.event=e.id WHERE e.org=? AND c.id=?',org.id,str(d.id,30));check(c,404)
   check(c.state!=='Closed'&&c.created>Date.now()-30*86400000,409)
   if(path==='contact'){audit(c.id);return {phone:crypt(c.contact,c.id,true)}}
   check(({Requested:['Contacted','Closed'],Contacted:['Referred','Follow-up','Closed'],Referred:['Follow-up','Closed'],'Follow-up':['Follow-up','Closed']})[c.state]?.includes(d.state))
   const due=d.state==='Follow-up'?date(d.due):''
   if(due)check(due>=lagosDay(Date.now())&&due<lagosDay(c.created+30*86400000))
   run('UPDATE cases SET state=?, due=?, contact=? WHERE id=?',d.state,due,d.state==='Closed'?'':c.contact,c.id);audit(c.id);return {ok:true}
  }
  check(role==='manager',403)
  if(path==='create'){
   const id=uid();check(Number.isInteger(d.target)&&d.target>0&&d.target<=100000)
   run('INSERT INTO events VALUES(?,?,?,?,?,?,0)',id,org.id,str(d.title,72),str(d.venue,90),date(d.day),d.target);audit(id);return {id}
  }
  if(path==='toggle'){
   const id=str(d.id,28);check(typeof d.open==='boolean')
   check(run('UPDATE events SET open=? WHERE id=? AND org=?',+d.open,id,org.id).changes,404);audit(id);return {ok:true}
  }
  if(path==='logo'){
   check(d.logo===''||(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(d.logo)&&d.logo.length<90000))
   run('UPDATE orgs SET logo=? WHERE id=?',d.logo,org.id);audit(org.id);return {ok:true}
  }
  check(false,404)
 }
 function date(v){check(/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v);return v}
 return {route,addOrg,grant,purge}
}

export function contactCipher(key,value,id,open=false){
  const b=open?Buffer.from(value,'base64'):randomBytes(12),iv=b.subarray(0,12)
  const c=(open?createDecipheriv:createCipheriv)('aes-256-gcm',key,iv)
  c.setAAD(Buffer.from(id))
  if(open)c.setAuthTag(b.subarray(12,28))
  const out=Buffer.concat([c.update(open?b.subarray(28):Buffer.from(value)),c.final()])
  return open?out.toString():Buffer.concat([iv,c.getAuthTag(),out]).toString('base64')
 }

// The probe uses the contact cipher, but is separate from all patient tables.
// Never overwrite an existing probe or bootstrap over previously stored contacts.
export function verifyContactKey(db,secret){
 try{
  if(typeof secret!=='string'||!/^[A-Za-z0-9+/]{43}=$/.test(secret))return null
  const key=Buffer.from(secret,'base64')
  if(key.length!==32||key.toString('base64')!==secret)return null
  db.exec('CREATE TABLE IF NOT EXISTS contact_key_check(version INTEGER PRIMARY KEY, sealed TEXT NOT NULL)')
  const read=()=>db.prepare('SELECT sealed FROM contact_key_check WHERE version=1').get()
  const aad='MindCheck:contact-key:v1',marker='outreach-probe'
  if(!read()){
   if(db.prepare("SELECT 1 AS present FROM cases WHERE contact<>'' LIMIT 1").get())return null
   db.prepare('INSERT OR IGNORE INTO contact_key_check VALUES(1,?)').run(contactCipher(key,marker,aad))
  }
  return contactCipher(key,read().sealed,aad,true)===marker?key:null
 }catch{return null}
}
