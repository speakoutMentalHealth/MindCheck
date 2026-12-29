// Backend only. The caller supplies a trusted consent lookup and verified delivery events.
// Only opaque internal job IDs and hashed provider IDs are stored. No contact or text.
import {createHash} from 'node:crypto'
import {dispatch,nextChannel} from './reminders.mjs'
const digest=x=>createHash('sha256').update(x).digest('hex')
export function deliveryLedger(db){
 db.exec(`CREATE TABLE IF NOT EXISTS delivery_claims(
 job TEXT,channel TEXT,state TEXT,receipt TEXT,expires INTEGER,
 PRIMARY KEY(job,channel),UNIQUE(channel,receipt))`)
 const statement=sql=>db.prepare(sql)
 const read=statement('SELECT channel,state FROM delivery_claims WHERE job=?')
 const claim=statement("INSERT OR IGNORE INTO delivery_claims VALUES(?,?,'sending',NULL,?)")
 const complete=statement("UPDATE delivery_claims SET state=?,receipt=? WHERE job=? AND channel=? AND state='sending'")
 const receipt=statement("UPDATE delivery_claims SET state=? WHERE channel=? AND receipt=? AND state='accepted'")
 return {
  async run(id,now,lookup,config,transport){
   if(!/^[a-zA-Z0-9_-]{24,64}$/.test(id)||typeof id!=='string'||config?.enabled!==true)return 'held'
   const ref=digest(id)
   const snapshot=lookup(id)
   if(!snapshot||snapshot.expires-now>30*86400000)return 'held'
   const rows=read.all(ref)
   const state=c=>rows.find(r=>r.channel===c)?.state||'unsent'
   const job={...snapshot,waState:state('whatsapp'),emailState:state('email')}
   const channel=nextChannel(job,now)
   if(!channel||!claim.run(ref,channel,job.expires).changes)return 'held'
   // A crash or timeout is held for manual review. It must not trigger a second send.
   const outcome=await dispatch(job,now,config,transport)
   if(outcome.state==='held'){
    statement("DELETE FROM delivery_claims WHERE job=? AND channel=? AND state='sending'").run(ref,channel)
    return 'held'
   }
   complete.run(outcome.state,outcome.id?digest(outcome.id):null,ref,channel)
   return outcome.state
  },
  verifiedReceipt(channel,id,status){
   if(!['whatsapp','email'].includes(channel)||!['failed','delivered'].includes(status)||typeof id!=='string'||!id)return false
   return receipt.run(status,channel,digest(id)).changes===1
  },
  purge(now){statement('DELETE FROM delivery_claims WHERE expires<=?').run(now)}
 }
}
