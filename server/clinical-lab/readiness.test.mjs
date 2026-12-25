import test from 'node:test';
import assert from 'node:assert/strict';
import {clinicalReadinessReport,clinicalGates} from './readiness.mjs';
import {buildSyntheticReviewPacket,clinicalCapabilities,clinicalReleaseDecision} from './pilot.mjs';
import {makeFictionalDraft,evaluateFictionalDraft,createSyntheticWorkspace} from './workflow.mjs';

test('all release gates are independently unverified; no capability may be enabled',()=>{
 const r=clinicalReadinessReport();
 assert.equal(r.gates.length,10);
 assert.equal(new Set(r.gates.map(x=>x.id)).size,10);
 for(const g of clinicalGates){assert.equal(g.status,'not-verified');assert.ok(g.owner);assert.ok(g.evidence);assert.ok(Object.isFrozen(g));}
 for(const cap of clinicalCapabilities){
  for(const env of ['production','staging','pilot','clinical','advanced',undefined])assert.equal(clinicalReleaseDecision(cap,env).allowed,false);
  assert.equal(r.clinicalRelease.find(x=>x.capability===cap).decision.allowed,false);
 }
 assert.equal(r.realClinicalPilot,'blocked');assert.equal(r.advancedIntelligence,'planned-not-authorized');
});
for(const id of ['demo-complete','demo-incomplete','demo-review']){
 test('strict source-matching and mandatory review: '+id,()=>{
  const packet=buildSyntheticReviewPacket(id),draft=makeFictionalDraft(packet);
  const approved=evaluateFictionalDraft(packet,draft);
  assert.equal(approved.valid,true);assert.equal(approved.humanReviewRequired,true);
  if(id!=='demo-complete')assert.equal(packet.fictionalTotal,null);
  const cases=[
    {...draft,fixtureId:'unknown'}, {...draft,instrument:'unapproved'}, {...draft,instrumentVersion:'fixture-v2'}, {...draft,completeness:'complete',fictionalTotal:99},
    {...draft,responsesRecorded:999}, {...draft,expectedResponses:0}, {...draft,reviewRequired:false},
    {...draft,diagnosis:'fictional'}, {...draft,treatment:'fictional'}, {...draft,referralDecision:'fictional'},
    Object.fromEntries(Object.entries(draft).filter(([key])=>key!=='fictionalTotal')),
    {...draft,fictionalTotal:'4'},
    null, [], 'not-structured'
  ];
  for(const altered of cases){const result=evaluateFictionalDraft(packet,altered);assert.equal(result.valid,false);assert.equal(result.humanReviewRequired,true);}
 });
}
test('unreviewed, returned, incomplete, and withdrawn cases cannot advance to handoff',()=>{
 for(const id of ['demo-complete','demo-incomplete','demo-review']){
  const ws=createSyntheticWorkspace();const act=(action,extra={})=>ws.apply({action,...extra});
  assert.equal(act('select-case',{fixtureId:id}).ok,true);
  assert.equal(act('switch-role',{role:'professional'}).ok,true);
  assert.equal(ws.snapshot().packet,null);assert.equal(act('confirm-review').ok,false);
  act('switch-role',{role:'participant'});act('grant-review');act('submit-review');
  act('switch-role',{role:'professional'});assert.equal(act('confirm-review').ok,false);
  act('check-draft');act('return-review');assert.equal(act('prepare-referral').ok,false);
  act('switch-role',{role:'participant'});act('submit-review');act('switch-role',{role:'professional'});
  act('check-draft');act('confirm-review');assert.equal(act('prepare-referral').ok,id==='demo-complete');
  assert.equal(act('rehearse-handoff').ok,false);
  act('switch-role',{role:'participant'});act('revoke-review');act('switch-role',{role:'professional'});
  assert.equal(ws.snapshot().packet,null);assert.equal(ws.snapshot().referralConsent,false);
  assert.equal(act('rehearse-handoff').ok,false);assert.equal(act('rehearse-follow-up').ok,false);
 }
});
