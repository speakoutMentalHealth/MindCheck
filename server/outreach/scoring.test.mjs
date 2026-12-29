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

test('PHQ-4 validates both subscores and four published total ranges',()=>{
 for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
  const r=score('phq4',[a,b,c,d]);assert.deepEqual(r.subscales,{anxiety:a+b,depression:c+d});assert.equal(r.label,['None','Mild','Moderate','Severe'][Math.min(Math.floor((a+b+c+d)/3),3)]+' distress range');assert.equal(r.attention,false)
 }
})
test('K6 reports total only, without locally unverified cutoff',()=>{
 const r=score('k6',[4,3,2,1,0,4]);assert.equal(r.total,14);assert.equal(r.subscales,null);assert.match(r.label,/cannot establish a condition/);assert.equal(r.attention,false)
})

import {scoreHealthyDays} from '../../screening/healthy-days.mjs'
test('CDC Healthy Days estimates are bounded and nonresponse is not a zero',()=>{
 for(let a=0;a<=30;a++)for(let b=0;b<=30;b++){
  const r=scoreHealthyDays(2,a,b,0);assert.equal(r.healthyDays,30-Math.min(30,a+b));assert.equal(r.unhealthyDays,Math.min(30,a+b));assert.equal(r.rating,'Good')
 }
 assert.equal(scoreHealthyDays(0,0,0,undefined).activity,0)
 for(const value of [undefined,null,NaN,'0',-1,31,4.5]){
  assert.throws(()=>scoreHealthyDays(1,value,1,0));assert.throws(()=>scoreHealthyDays(1,1,value,0));assert.throws(()=>scoreHealthyDays(1,1,1,value))
 }
 assert.throws(()=>scoreHealthyDays(5,1,1,0))
})
