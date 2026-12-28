import test from 'node:test'
import assert from 'node:assert/strict'
import {score,rules} from '../../screening/score.mjs'
test('All attainable totals and invalid answers',()=>{
 for(const [id,{max,count}] of Object.entries(rules)){
  for(let n=0;n<=max*count;n++){
   const v=Array.from({length:count},(_,i)=>Math.min(max,Math.max(0,n-i*max)))
   if(id==='pss')for(const oneBased of [4,5,7,8])v[oneBased-1]=4-v[oneBased-1]
   const r=score(id,v)
   assert.equal(r.total,n)
   if(id==='who'){assert.equal(r.percent,n*4);assert.equal(r.label.startsWith('Below'),n<13)}
   if(['gad','phq'].includes(id))assert.equal(r.label,(n<5?'Minimal':n<10?'Mild':n<15?'Moderate':n<20&&id==='phq'?'Moderately severe':'Severe')+' symptom range')
  }
  for(const bad of [null,NaN,undefined,'1',-1,max+1,1.1])assert.throws(()=>score(id,Array(count).fill(bad)))
  assert.throws(()=>score(id,new Array(count)))
  assert.throws(()=>score(id,[]))
 }
})
test('Safety depends on PHQ-9 item nine even when total is low',()=>{
 for(const n of [0,1,2,3])assert.equal(score('phq',[0,0,0,0,0,0,0,0,n]).attention,n>0)
 assert.equal(score('pss',[0,0,0,4,4,0,4,4,0,0]).total,0)
})
