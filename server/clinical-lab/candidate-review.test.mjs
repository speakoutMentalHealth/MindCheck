import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateReviewRegister,candidateExecutionDecision,readCandidateReview} from './candidate-review.mjs';
import {clinicalReadinessReport} from './readiness.mjs';
import {buildSyntheticReviewPacket,clinicalReleaseDecision} from './pilot.mjs';

const ids=['who-5','phq-9','gad-7','pss-10'];
const read=candidateId=>readCandidateReview({candidateId,environment:'synthetic-lab',operation:'review-metadata'});
test('exact four selected candidates remain review-only and unverified',()=>{
 const r=candidateReviewRegister();
 assert.deepEqual(r.map(x=>x.id),ids);
 for(const c of r){
  assert.equal(c.status,'candidate-review-only');
  for(const k of ['exactEditionApproved','rightsVerified','clinicalValidated','pilotAuthorized'])assert.equal(c[k],false);
  assert(Object.isFrozen(c));assert(Object.isFrozen(c.sources));assert(Object.isFrozen(c.requirements));
  assert.equal(c.requirements.length,8);
  assert(c.sources.every(s=>s.url.startsWith('https://')&&Object.isFrozen(s)));
  assert.equal(Object.hasOwn(c,'items'),false);
  assert.equal(Object.hasOwn(c,'scoring'),false);
  assert.equal(Object.hasOwn(c,'thresholds'),false);
 }
 assert(Object.isFrozen(r));
});
test('distinct rights review steps retained; clinical review does not authorize copying',()=>{
 const r=Object.fromEntries(candidateReviewRegister().map(c=>[c.id,c]));
 assert.equal(r['who-5'].rightsCheck,'review-noncommercial-license-and-use-scope');
 for(const id of ['phq-9','gad-7'])assert.equal(r[id].rightsCheck,'review-publisher-terms-and-exact-edition');
 assert.equal(r['pss-10'].rightsCheck,'request-and-document-permission');
});
test('only offline metadata lookup is permitted for known candidates',()=>{
 for(const id of ids){
  const result=read(id);assert.equal(result.ok,true);assert.equal(result.candidate.id,id);
  assert.deepEqual(candidateExecutionDecision(id),{allowed:false,reason:'candidate-not-validated'});
 }
});
test('cannot use the review register to administer, score, diagnose, refer or generate explanations',()=>{
 for(const id of ids){
  for(const operation of ['administer','score','clinical-interpretation','referral','model-call','activate']){
   assert.deepEqual(readCandidateReview({candidateId:id,environment:'synthetic-lab',operation}),{ok:false,reason:'not-permitted',candidate:null});
  }
  for(const environment of ['production','staging','clinical-pilot','advanced',null])
   assert.equal(readCandidateReview({candidateId:id,environment,operation:'review-metadata'}).ok,false);
 }
});
test('claimed approvals, response data and role flags cannot activate or change the register',()=>{
 const request={candidateId:'phq-9',environment:'synthetic-lab',operation:'review-metadata'};
 for(const extra of [{approved:true},{role:'clinical-lead'},{rightsVerified:true},{responses:[1,2,3]},{provider:'gemini'}])
  assert.deepEqual(readCandidateReview({...request,...extra}),{ok:false,reason:'not-permitted',candidate:null});
 assert.throws(()=>{read('phq-9').candidate.clinicalValidated=true},TypeError);
 assert.equal(read('phq-9').candidate.clinicalValidated,false);
});
test('unknown IDs and invalid objects are denied without echo',()=>{
 for(const id of ['constructor','__proto__','unknown',null,{},['phq-9']]){
  assert.deepEqual(candidateExecutionDecision(id),{allowed:false,reason:'unknown-candidate'});
  assert.deepEqual(read(id),{ok:false,reason:'not-permitted',candidate:null});
 }
 for(const invalid of [null,[],{},Object.create(null),'who-5'])assert.equal(readCandidateReview(invalid).ok,false);
});
test('real candidates cannot be used as fictional assessment fixtures',()=>{
 for(const id of ids)assert.throws(()=>buildSyntheticReviewPacket(id),TypeError);
 assert.equal(clinicalReleaseDecision('screening-navigation','production').allowed,false);
 assert.equal(clinicalReleaseDecision('assessment-summary','production').allowed,false);
});
test('readiness disclosure shows candidate review only without changing release gates',()=>{
 const r=clinicalReadinessReport();
 assert.deepEqual(r.candidateReview.map(c=>c.id),ids);
 assert(r.candidateReview.every(c=>c.status==='candidate-review-only'&&!c.pilotAuthorized));
 assert(r.gates.every(g=>g.status==='not-verified'));
 assert.equal(r.realClinicalPilot,'blocked');
 assert.equal(r.advancedIntelligence,'planned-not-authorized');
});
test('metadata inspection is entirely offline',()=>{
 const old=globalThis.fetch;globalThis.fetch=()=>{throw Error('offline-only')};
 try{assert.equal(read('pss-10').candidate.rightsVerified,false);}
 finally{globalThis.fetch=old;}
});
