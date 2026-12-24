import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateFictionalInstrument,listFictionalVersions} from './instrument-rehearsal.mjs';
import {buildSyntheticReviewPacket,clinicalReleaseDecision,runClinicalLab} from './pilot.mjs';
import {makeFictionalDraft,evaluateFictionalDraft} from './workflow.mjs';

test('registry contains immutable fictional-only versions, no clinically approved instruments',()=>{
 const versions=listFictionalVersions();
 assert(Object.isFrozen(versions));assert.equal(versions.length,2);
 for(const v of versions){assert.equal(v.status,'fictional-only');assert(Object.isFrozen(v));assert(Object.isFrozen(v.items));assert(Object.isFrozen(v.values));}
});
test('version-pinned deterministic fixture arithmetic reproduces expected results',()=>{
 for(const [id,version,total,count] of [['demo-complete','fixture-v1',4,3],['test-v2-complete','fixture-v2',5,4],['test-zero','fixture-v1',0,3],['test-max','fixture-v1',6,3]]){
  const result=evaluateFictionalInstrument(id,version);
  assert.equal(result.ok,true);assert.equal(result.status,'complete');assert.equal(result.fictionalTotal,total);
  assert.equal(result.responsesRecorded,count);assert.equal(result.expectedResponses,count);
  assert.equal(result.instrumentVersion,version);assert.equal(result.reviewRequired,true);assert.equal(result.modelInvoked,false);
  assert.deepEqual(result,evaluateFictionalInstrument(id,version));assert(Object.isFrozen(result));
 }
});
test('missing items and explicit fictional review markers never produce an example total',()=>{
 for(const [id,status,count] of [['demo-incomplete','incomplete',2],['demo-review','manual-review',3],['test-hold-incomplete','manual-review',1]]){
  const r=evaluateFictionalInstrument(id,'fixture-v1');assert.equal(r.ok,true);assert.equal(r.status,status);assert.equal(r.responsesRecorded,count);assert.equal(r.fictionalTotal,null);assert.equal(r.reviewRequired,true);
 }
});
for(const id of ['test-duplicate','test-unknown-item','test-out-of-range','test-wrong-type']){
 test('invalid fixture data cannot generate a total: '+id,()=>{
  assert.deepEqual(evaluateFictionalInstrument(id,'fixture-v1'),{ok:false,reason:'invalid-fixture-response',fictionalTotal:null});
 });
}
test('cross-version reuse is denied, including after a registry version change',()=>{
 for(const [id,version] of [['demo-complete','fixture-v2'],['test-v2-complete','fixture-v1']])
  assert.deepEqual(evaluateFictionalInstrument(id,version),{ok:false,reason:'version-mismatch',fictionalTotal:null});
});
test('arbitrary inputs, versions and prototype property names fail without echo',()=>{
 for(const id of ['unknown','constructor','__proto__',{},null,undefined,['demo-complete']])
  assert.deepEqual(evaluateFictionalInstrument(id,'fixture-v1'),{ok:false,reason:'unknown-fixture-or-version',fictionalTotal:null});
 for(const version of ['production','constructor','__proto__',null,{},'not-approved'])
  assert.deepEqual(evaluateFictionalInstrument('demo-complete',version),{ok:false,reason:'unknown-fixture-or-version',fictionalTotal:null});
});
test('fault fixtures are not available through the local lab packet interface',()=>{
 for(const id of ['test-v2-complete','test-duplicate','test-zero'])assert.throws(()=>buildSyntheticReviewPacket(id),TypeError);
});
test('packet has canonical version and matching draft; changed or omitted version is denied',()=>{
 const packet=buildSyntheticReviewPacket('demo-complete'),draft=makeFictionalDraft(packet);
 assert.equal(packet.schemaVersion,2);assert.equal(packet.instrumentVersion,'fixture-v1');
 assert.equal(draft.instrumentVersion,packet.instrumentVersion);
 assert.equal(evaluateFictionalDraft(packet,draft).valid,true);
 assert.equal(evaluateFictionalDraft(packet,{...draft,instrumentVersion:'fixture-v2'}).valid,false);
 const {instrumentVersion,...without}=draft;
 assert.equal(evaluateFictionalDraft(packet,without).valid,false);
});
test('caller-supplied changed baseline cannot legitimize the matching candidate',()=>{
 const packet=buildSyntheticReviewPacket('demo-complete');
 for(const changed of [{...packet,fictionalTotal:6},{...packet,instrumentVersion:'fixture-v2'},{...packet,fixtureId:'unknown'},{...packet,clinicalInterpretation:'fake'},{...packet,extra:'fake'},null,[]]){
  const draft=changed&&!Array.isArray(changed)?makeFictionalDraft(changed):{};
  assert.deepEqual(evaluateFictionalDraft(changed,draft),{valid:false,reason:'source-invalid',humanReviewRequired:true});
 }
});
test('never authorizes real instruments, clinical scoring, or model calls',()=>{
 for(const env of ['production','staging','clinical-pilot','advanced']) {
  assert.equal(clinicalReleaseDecision('assessment-summary',env).allowed,false);
  assert.equal(runClinicalLab({environment:env,capability:'assessment-summary',fixtureId:'demo-complete'}).packet,null);
 }
 const fetch=globalThis.fetch;globalThis.fetch=()=>{throw Error('offline only')};
 try{assert.equal(buildSyntheticReviewPacket('demo-complete').modelInvoked,false);}finally{globalThis.fetch=fetch;}
});
