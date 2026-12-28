import assert from 'node:assert/strict'
const origin='https://mindcheck-outreach.speakout-platform-api.workers.dev'
const base=origin+'/outreach/'
async function get(url,match){
 const response=await fetch(url,{signal:AbortSignal.timeout(12000),redirect:'error'})
 assert.equal(response.status,200,url+' HTTP '+response.status)
 assert.match(await response.text(),match)
}
await get(base,/name="outreach-service"/)
await get(base+'app.js',/function adminHome/)
await get(base+'style.css',/\.layout/)
await get(base+'qr.js',/makeQR/)
async function status(originHeader){
 return fetch(base+'api/status',{method:'POST',headers:{Origin:originHeader,'Content-Type':'application/json'},body:'{}',signal:AbortSignal.timeout(12000),redirect:'error'})
}
assert.equal((await status('https://example.invalid')).status,403)
const res=await status(origin)
assert.equal(res.status,200)
const flags=await res.json()
assert.equal(flags.service,'MindCheck Outreach')
assert.equal(flags.clinical,false)
console.log('Worker verified. Partner registration active:',flags.applications)
if(process.env.CHECK_PUBLIC==='true'){
 const home='https://mindcheck.speakoutmentalhealth.org/'
 for(let attempt=0;;attempt++){
  try{
   await get(home+'assessment-centre.html',/href="screening\/"/)
   await get(home+'screening/',/Private self-checks/)
   await get(home+'screening/check.mjs',/score\(k,/)
   await get(home+'outreach/app.js',/function adminHome/)
   await get(home+'care/',/tel:[+]2349033126900/)
   await get(home+'care/care.js',/BEGIN:VCALENDAR/)
   await get(home+'index.html',/tel:[+]2349033126900/)
   console.log('Published assessment links and Outreach verified')
   break
  }catch(e){if(attempt>=15)throw e;await new Promise(r=>setTimeout(r,10000))}
 }
}
