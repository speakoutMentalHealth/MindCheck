// Node 24. Bind only behind a TLS proxy with rate limits. No external dependencies.
import {lesson,topicOf} from './education.mjs'
import {DatabaseSync} from 'node:sqlite'
import {createStore} from './store.mjs'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
const check=(x,status=400)=>{if(!x)throw Object.assign(Error('Rejected'),{status})}
export function service(file,key,origin,adminDigest=''){
 const db=new DatabaseSync(file)
 db.exec("PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000;")
 const {route,addOrg,grant,purge}=createStore(db,key,origin,adminDigest)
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
   res.setHeader('Content-Type','application/json');res.end(JSON.stringify(path.endsWith("/education")&&reply.allowed?lesson(topicOf(data),null):reply))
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
