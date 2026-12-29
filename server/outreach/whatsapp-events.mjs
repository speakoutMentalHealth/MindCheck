// Server integration boundary. Feed exact request bytes, never parsed/re-serialised JSON.
// The caller must commit suppressions before applying receipts and acknowledging Meta.
import {createHmac,timingSafeEqual} from 'node:crypto'
export function verifiedEvents(bytes,signature,{appSecret,accountId,phoneId}){
 if(!(bytes instanceof Uint8Array)||bytes.length>1048576||typeof signature!=='string'||
    !/^sha256=[a-f0-9]{64}$/.test(signature)||typeof appSecret!=='string'||appSecret.length<16||
    ![accountId,phoneId].every(s=>typeof s==='string'&&/^\d{6,24}$/.test(s)))return null
 const expected=createHmac('sha256',appSecret).update(bytes).digest()
 if(!timingSafeEqual(expected,Buffer.from(signature.slice(7),'hex')))return null
 let event
 try{event=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{return null}
 if(event?.object!=='whatsapp_business_account'||!Array.isArray(event.entry))return null
 const stop=new Map(),receipts=new Map()
 for(const entry of event.entry){
  if(entry?.id!==accountId||!Array.isArray(entry.changes))continue
  for(const change of entry.changes){
   const v=change?.value
   if(change?.field!=='messages'||v?.messaging_product!=='whatsapp'||v.metadata?.phone_number_id!==phoneId)continue
   for(const m of Array.isArray(v.messages)?v.messages:[]){
    const text=m?.text?.body??m?.button?.text??m?.interactive?.button_reply?.title
    if(typeof text==='string'&&/^(stop|stop all|unsubscribe|cancel|end|quit)[.!]?$/i.test(text.trim())&&
      typeof m.from==='string'&&/^234[789][01][0-9]{8}$/.test(m.from)&&typeof m.id==='string'&&m.id.length>0){
     stop.set(m.id,{sourceId:m.id,to:m.from})
    }
   }
   for(const s of Array.isArray(v.statuses)?v.statuses:[]){
    if(typeof s?.id!=='string'||!s.id||!['failed','delivered','read'].includes(s.status))continue
    if(receipts.get(s.id)!=='delivered')receipts.set(s.id,s.status==='failed'?'failed':'delivered')
   }
  }
 }
 return {suppress:[...stop.values()],receipts:[...receipts].map(([id,status])=>({id,status}))}
}
