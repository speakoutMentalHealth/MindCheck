// Node 24. Bind only behind a TLS proxy with rate limits. No external dependencies.
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomBytes,createCipheriv,createDecipheriv} from 'node:crypto'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const uid=()=>randomBytes(18).toString('base64url')
const hash=s=>createHash('sha256').update(s).digest('hex')
const check=(x,status=400)=>{if(!x)throw Object.assign(Error('Rejected'),{status})}
const str=(s,n)=>{check(typeof s==='string'&&s.trim()&&s.length<=n&&!/[<>\x00-\x1f]/.test(s));return s.trim()}
export function service(file,key,origin){
 check(key?.length===32&&new URL(origin).origin===origin)
 const db=new DatabaseSync(file)
 db.exec(`PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS orgs(id TEXT PRIMARY KEY,name TEXT,tier TEXT,clinical INTEGER,logo TEXT);
 CREATE TABLE IF NOT EXISTS staff(id TEXT PRIMARY KEY,org TEXT REFERENCES orgs,role TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY,org TEXT REFERENCES orgs,title TEXT,venue TEXT,day TEXT,target INTEGER,open INTEGER);
 CREATE TABLE IF NOT EXISTS visits(event TEXT REFERENCES events,stamp TEXT,PRIMARY KEY(event,stamp));
 CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY,event TEXT REFERENCES events,contact TEXT,state TEXT,due TEXT,created INTEGER,receipt TEXT UNIQUE,consent TEXT);
 CREATE TABLE IF NOT EXISTS audit(staff TEXT,action TEXT,subject TEXT,at INTEGER);`)
 const one=(q,...a)=>db.prepare(q).get(...a),all=(q,...a)=>db.prepare(q).all(...a),run=(q,...a)=>db.prepare(q).run(...a)
 function crypt(value,id,open=false){
  const b=open?Buffer.from(value,'base64'):randomBytes(12),iv=b.subarray(0,12)
  const c=(open?createDecipheriv:createCipheriv)('aes-256-gcm',key,iv)
  c.setAAD(Buffer.from(id))
  if(open)c.setAuthTag(b.subarray(12,28))
  const out=Buffer.concat([c.update(open?b.subarray(28):Buffer.from(value)),c.final()])
  return open?out.toString():Buffer.concat([iv,c.getAuthTag(),out]).toString('base64')
 }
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
  run('DELETE FROM visits WHERE event IN (SELECT id FROM events WHERE open=0 AND day<date(?,\'unixepoch\'))',Math.floor(t/1000))
 }
 function route(path,d,token){
  const orgFields='o.name,o.logo,o.clinical'
  const ev=()=>{const e=one('SELECT e.*,'+orgFields+' FROM events e JOIN orgs o ON e.org=o.id WHERE e.id=? AND e.open=1',str(d.event,28));check(e,404);return e}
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
  const org=one('SELECT * FROM orgs WHERE id=?',staff.org),role=staff.role
  const audit=(id)=>run('INSERT INTO audit VALUES(?,?,?,?)',staff.id,path,id,Date.now())
  if(path==='dashboard'){
   const events=all('SELECT e.*, (SELECT count(*) FROM visits WHERE event=e.id) visits FROM events e WHERE org=? ORDER BY day DESC',org.id)
   const cases=role==='clinician'&&org.clinical?all('SELECT c.id,c.event,c.state,c.due,c.created FROM cases c JOIN events e ON c.event=e.id WHERE e.org=? ORDER BY c.created DESC',org.id):[]
   return {org,role,events,cases}
  }
  if(path==='case'||path==='contact'){
   check(role==='clinician'&&org.clinical,403)
   const c=one('SELECT c.* FROM cases c JOIN events e ON c.event=e.id WHERE e.org=? AND c.id=?',org.id,str(d.id,30));check(c,404)
   check(c.state!=='Closed',409)
   if(path==='contact'){audit(c.id);return {phone:crypt(c.contact,c.id,true)}}
   check(({Requested:['Contacted','Closed'],Contacted:['Referred','Follow-up','Closed'],Referred:['Follow-up','Closed'],'Follow-up':['Follow-up','Closed']})[c.state]?.includes(d.state))
   const due=d.state==='Follow-up'?date(d.due):''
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
 const server=createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'")
  try{
   const path=new URL(req.url,origin).pathname
   if(req.method==='GET'){
    const f=path==='/outreach/'?'index.html':path.slice(10)
    check(path.startsWith('/outreach/')&&['index.html','app.js','qr.js','style.css','LICENSE.txt'].includes(f),404)
    res.setHeader('Content-Type',({'html':'text/html','css':'text/css','js':'text/javascript','txt':'text/plain'})[f.split('.').pop()]+'; charset=utf-8')
    const bytes=readFileSync(new URL('../../outreach/'+f,import.meta.url));return res.end(f==='index.html'?bytes.toString().replace('<head>','<head><meta name="outreach-service" content="active">'):bytes)
   }
   check(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json'&&path.startsWith('/outreach/api/'),403)
   let body='';req.setEncoding('utf8');for await(const chunk of req){body+=chunk;check(body.length<=100000,413)}
   const data=JSON.parse(body);check(data&&typeof data==='object')
   const reply=route(path.slice(14),data,(req.headers.authorization||'').replace(/^Bearer /,''))
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify(reply))
  }catch(e){res.writeHead(e.status|| (e instanceof SyntaxError?400:500));res.end('{}')}
 })
 return {db,server,route,addOrg,grant,purge}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 process.umask(0o077)
 const {OUTREACH_DB,OUTREACH_KEY,OUTREACH_ORIGIN}=process.env
 check(OUTREACH_DB&&OUTREACH_ORIGIN?.startsWith('https://'))
 const api=service(OUTREACH_DB,Buffer.from(OUTREACH_KEY||'','base64'),OUTREACH_ORIGIN)
 const [op,a,b]=process.argv.slice(2)
 if(op==='org')console.log(api.addOrg(a,b))
 else if(op==='grant')console.log(api.grant(a,b))
 else if(op==='revoke')api.db.prepare('DELETE FROM staff WHERE id=?').run(a)
 else if(op==='serve'){api.purge();setInterval(api.purge,3600000).unref();api.server.listen(8787,'127.0.0.1')}
 else throw Error('Expected org, grant, revoke or serve')
}
