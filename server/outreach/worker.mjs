import {lesson,topicOf,selectPrompt} from './education.mjs'
import {approvedIdentity} from './identity.mjs'
import {DurableObject} from 'cloudflare:workers'
import {createStore,verifyContactKey} from './store.mjs'
import {createHash} from 'node:crypto'
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'"}
const result=(data,status=200)=>Response.json(data,{headers,status})
const unavailable=status=>result({},status)
const digest=value=>createHash('sha256').update(value).digest('hex')
export class OutreachRegistry extends DurableObject{
 constructor(ctx,env){
  super(ctx,env)
  const sql=ctx.storage.sql
  const db={exec:s=>sql.exec(s),prepare:s=>({
   get:(...args)=>sql.exec(s,...args).toArray()[0],
   all:(...args)=>sql.exec(s,...args).toArray(),
   run:(...args)=>({changes:sql.exec(s,...args).rowsWritten})
  })}
  this.inflight=new Map()
  this.ai=env.AI
  const origin='https://mindcheck-outreach.speakout-platform-api.workers.dev'
  this.store=createStore(db,null,origin,'',true)
  const verified=verifyContactKey(db,env.OUTREACH_CONTACT_KEY_V1)
  this.encryptionReady=!!verified
  // Contact collection requires separate clinical activation. Keep store unkeyed.
  verified?.fill(0)
  sql.exec('CREATE TABLE IF NOT EXISTS limits(bucket TEXT PRIMARY KEY,n INTEGER,untilTime INTEGER)')
 }
 async training(k){
  if(this.inflight.has(k))return this.inflight.get(k)
  const job=this.pick(k).finally(()=>this.inflight.delete(k))
  this.inflight.set(k,job)
  return job
 }
 async pick(k){
  const key='education-v1:'+k,now=Date.now()
  const cached=await this.ctx.storage.get(key)
  if(cached&&cached.until>now)return lesson(k,cached.index)
  let index=null
  try{index=await selectPrompt(this.ai,k)}catch{}
  await this.ctx.storage.put(key,{index,until:now+(index===null?21600000:86400000)})
  return lesson(k,index)
 }
 async alarm(){
  this.ctx.storage.transactionSync(()=>{this.store.purge();this.ctx.storage.sql.exec('DELETE FROM limits WHERE untilTime<?',Date.now())})
  await this.ctx.storage.setAlarm(Date.now()+3600000)
 }
 async fetch(request){
  const path=new URL(request.url).pathname.slice(14)
  if(path==='education-status'){
   const health=await this.training('readiness')
   return result({mode:'staff-education',assisted:health.assisted})
  }
  if(path==='status')return result({service:'MindCheck Outreach',applications:true,contactEncryptionReady:this.encryptionReady,auth:'SpeakOut Google',clinical:false})
  const now=Date.now(),interval=path==='apply'?3600000:60000
  const bucket=digest(request.headers.get('cf-connecting-ip')+'|'+Math.floor(now/interval)+'|'+(path==='apply'?'signup':'api'))
  if(!await this.ctx.storage.getAlarm())await this.ctx.storage.setAlarm(now+3600000)
  const [{n}]=this.ctx.storage.sql.exec('INSERT INTO limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=n+1 RETURNING n',bucket,now+interval).toArray()
  if(n>(path==='apply'?6:600))return unavailable(429)
  try{
   const data=await request.json()
   if(!data||typeof data!=='object'||Array.isArray(data))return unavailable(400)
   const token=(request.headers.get('authorization')||'').replace(/^Bearer /,'')
   const owner=token.includes('.')&&await approvedIdentity(token)
   if(token.includes('.')&&!owner)return unavailable(401)
   const value=this.ctx.storage.transactionSync(()=>this.store.route(path,data,owner?'':token,owner))
   if(path==='education'){
    if(value.allowed!==true)return unavailable(403)
    return result(await this.training(topicOf(data)))
   }
   return result(value)
  }catch(e){return unavailable(e.status||500)}
 }
}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname
 if(path==='/')return Response.redirect(url.origin+'/outreach/',302)
 if(path.startsWith('/outreach/api/')){
  const feed=path==='/outreach/api/alert-feed'&&!request.headers.has('origin')&&request.headers.get('authorization')?.startsWith('Bearer mc_alert_')
  if(request.method!=='POST'||(!feed&&request.headers.get('origin')!==url.origin)||request.headers.get('content-type')?.split(';')[0]!=='application/json')return unavailable(403)
  if(!request.headers.has('content-length')||Number(request.headers.get('content-length'))>100000)return unavailable(413)
  if(!/^\/outreach\/api\/(status|alert-feed|alert-enable|alert-disable|education-status|education|apply|application-status|cancel-application|dashboard|issue|revoke|suspend|decide|event|visit|toggle|create|logo)$/.test(path))return unavailable(404)
  return env.REGISTRY.get(env.REGISTRY.idFromName('speakout-outreach-v1')).fetch(request)
 }
 if(request.method!=='GET'||!/^\/outreach\/(index\.html|style\.css|app\.js|qr\.js|LICENSE\.txt)?$/.test(path))return unavailable(404)
 const file=path.slice(10)||'index.html'
 const r=await env.FILES.fetch(new URL('/'+file,url.origin))
 if(!r.ok)return unavailable(503)
 const body=file==='index.html'?(await r.text()).replace('<head>','<head><meta name="outreach-service" content="active">'):r.body
 return new Response(body,{headers:{...headers,'Content-Type':r.headers.get('content-type')||'text/plain'}})
}}
