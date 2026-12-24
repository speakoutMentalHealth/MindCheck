import test from 'node:test';
import assert from 'node:assert/strict';
import { createFictionalRecordLab, liveRecordAccess } from './record-boundary.mjs';

const alpha = 'case-alpha', beta = 'case-beta', gamma = 'case-gamma';
const a = 'participant-alpha', b = 'participant-beta', g = 'participant-gamma';
const ra = 'reviewer-alpha', rb = 'reviewer-beta';
const denied = { ok: false, reason: 'not-permitted' };
const read = (lab, actor, caseId) => lab.read(actor, caseId).record;
function act(lab, actor, caseId, action, extra={}) {
  const revision = read(lab,actor,caseId)?.revision ?? 0;
  return lab.apply(actor,{action,caseId,expectedRevision:revision,...extra});
}
function submit(lab, owner=a, caseId=alpha) {
  assert(act(lab,owner,caseId,'grant-review').ok);
  assert(act(lab,owner,caseId,'submit-review').ok);
}
function review(lab, reviewer=ra, caseId=alpha) {
  assert(act(lab,reviewer,caseId,'check-source',{variant:'exact'}).ok);
  assert(act(lab,reviewer,caseId,'confirm-review').ok);
}
function handoff(lab) {
  submit(lab); review(lab);
  assert(act(lab,ra,alpha,'prepare-handoff').ok);
  assert(act(lab,a,alpha,'grant-handoff').ok);
  assert(act(lab,ra,alpha,'rehearse-handoff').ok);
  assert(act(lab,ra,alpha,'rehearse-follow-up').ok);
}

test('every live record capability remains blocked',()=>{
  for(const result of Object.values(liveRecordAccess)) assert.equal(result.allowed,false);
});
test('only owners can read their own fixtures without consent',()=>{
  const lab=createFictionalRecordLab();
  assert.equal(read(lab,a,alpha).packet.fixtureId,'demo-complete');
  assert.equal(read(lab,b,beta).packet.fixtureId,'demo-incomplete');
  for(const [actor,caseId] of [[a,beta],[b,alpha],[ra,alpha],[rb,beta],[ra,gamma],['admin',alpha],[null,alpha],[a,'unknown']])
    assert.deepEqual(lab.read(actor,caseId),denied);
});
test('review access requires consent AND submission',()=>{
  const lab=createFictionalRecordLab();
  assert.deepEqual(act(lab,a,alpha,'submit-review'),denied);
  assert(act(lab,a,alpha,'grant-review').ok);
  assert.deepEqual(lab.read(ra,alpha),denied);
  assert(act(lab,a,alpha,'submit-review').ok);
  assert.equal(read(lab,ra,alpha).role,'reviewer');
  assert.deepEqual(lab.read(rb,alpha),denied);
});
test('multiple consented records stay scoped to assigned reviewers',()=>{
  const lab=createFictionalRecordLab();submit(lab);submit(lab,b,beta);submit(lab,g,gamma);
  assert.equal(read(lab,ra,alpha).packet.fixtureId,'demo-complete');
  assert.equal(read(lab,ra,gamma).packet.fixtureId,'demo-review');
  assert.equal(read(lab,rb,beta).packet.fixtureId,'demo-incomplete');
  assert.deepEqual(lab.read(ra,beta),denied);
  assert.deepEqual(lab.read(rb,gamma),denied);
  assert.deepEqual(act(lab,rb,alpha,'check-source',{variant:'exact'}),denied);
  assert.deepEqual(act(lab,a,gamma,'withdraw-review'),denied);
  assert.equal(read(lab,g,gamma).reviewConsent,true);
});
test('owner and assigned reviewer action privileges are distinct',()=>{
  const lab=createFictionalRecordLab();submit(lab);
  assert.deepEqual(act(lab,a,alpha,'check-source',{variant:'exact'}),denied);
  assert.deepEqual(act(lab,a,alpha,'confirm-review'),denied);
  assert.deepEqual(act(lab,ra,alpha,'withdraw-review'),denied);
  assert.deepEqual(act(lab,ra,alpha,'grant-handoff'),denied);
  assert.equal(read(lab,a,alpha).reviewed,false);
});
test('private free text, forged roles and unsupported inputs are rejected without echo',()=>{
  const lab=createFictionalRecordLab(),marker='PRIVATE-SYNTHETIC-MARKER';
  for(const command of [
    {action:'grant-review',caseId:alpha,expectedRevision:0,notes:marker},
    {action:'grant-review',caseId:alpha,expectedRevision:0,role:'admin'},
    {action:'grant-review',caseId:marker,expectedRevision:0},
    {action:'grant-review',caseId:alpha,expectedRevision:'0'},
    {action:'grant-review',caseId:alpha,expectedRevision:-1},
    {action:'enable-production',caseId:alpha,expectedRevision:0},
    null, [], marker,
  ]) assert.deepEqual(lab.apply(a,command),denied);
  assert(!JSON.stringify(read(lab,a,alpha)).includes(marker));
  assert.equal(read(lab,a,alpha).revision,0);
});
test('stale revision cannot overwrite a newer grant or leak other record state',()=>{
  const lab=createFictionalRecordLab();
  assert(act(lab,a,alpha,'grant-review').ok);
  assert.deepEqual(lab.apply(a,{action:'withdraw-review',caseId:alpha,expectedRevision:0}),{ok:false,reason:'refresh-required'});
  assert.deepEqual(lab.apply(b,{action:'withdraw-review',caseId:alpha,expectedRevision:0}),denied);
  assert.equal(read(lab,a,alpha).reviewConsent,true);
});
for(const variant of ['wrong-value','extra-field','missing-field']) {
  test('source disagreement invalidates review readiness: '+variant,()=>{
    const lab=createFictionalRecordLab();submit(lab);
    assert(act(lab,ra,alpha,'check-source',{variant:'exact'}).ok);
    assert.equal(read(lab,ra,alpha).sourceChecked,true);
    assert(act(lab,ra,alpha,'check-source',{variant}).ok);
    assert.equal(read(lab,ra,alpha).sourceChecked,false);
    assert.deepEqual(act(lab,ra,alpha,'confirm-review'),denied);
    assert.equal(read(lab,a,alpha).events.at(-1).event,'fictional-source-rejected');
    assert(act(lab,ra,alpha,'check-source',{variant:'exact'}).ok);
    assert(act(lab,ra,alpha,'confirm-review').ok);
  });
}
test('unsupported candidate variants cannot submit free text or record changes',()=>{
  const lab=createFictionalRecordLab();submit(lab);
  const before=read(lab,a,alpha);
  assert.deepEqual(act(lab,ra,alpha,'check-source',{variant:'PRIVATE-MARKER'}),denied);
  assert.deepEqual(read(lab,a,alpha),before);
});
test('review is mandatory and cannot be revised after confirmation',()=>{
  const lab=createFictionalRecordLab();submit(lab);
  assert.deepEqual(act(lab,ra,alpha,'confirm-review'),denied);
  assert.deepEqual(act(lab,ra,alpha,'prepare-handoff'),denied);
  review(lab);
  assert.deepEqual(act(lab,ra,alpha,'check-source',{variant:'wrong-value'}),denied);
  assert.equal(read(lab,a,alpha).packet.clinicalInterpretation,null);
});
test('returned review removes reviewer access even in action response',()=>{
  const lab=createFictionalRecordLab();submit(lab);
  assert(act(lab,ra,alpha,'check-source',{variant:'exact'}).ok);
  assert.deepEqual(act(lab,ra,alpha,'return-review'),{ok:true,record:null});
  assert.deepEqual(lab.read(ra,alpha),denied);
  assert.equal(read(lab,a,alpha).sourceChecked,false);
  assert(act(lab,a,alpha,'submit-review').ok);
  assert.equal(read(lab,ra,alpha).sourceChecked,false);
});
test('incomplete and review-only packets cannot advance to handoff',()=>{
  const lab=createFictionalRecordLab();submit(lab,b,beta);submit(lab,g,gamma);
  for(const [reviewer,caseId] of [[rb,beta],[ra,gamma]]) {
    review(lab,reviewer,caseId);
    assert.deepEqual(act(lab,reviewer,caseId,'prepare-handoff'),denied);
    assert.equal(read(lab,reviewer,caseId).packet.fictionalTotal,null);
  }
});
test('separate handoff consent and human review required; no real referral or follow-up',()=>{
  const lab=createFictionalRecordLab();submit(lab);review(lab);
  assert.deepEqual(act(lab,a,alpha,'grant-handoff'),denied);
  assert(act(lab,ra,alpha,'prepare-handoff').ok);
  assert.deepEqual(act(lab,ra,alpha,'rehearse-handoff'),denied);
  assert(act(lab,a,alpha,'grant-handoff').ok);
  assert.deepEqual(act(lab,ra,alpha,'rehearse-follow-up'),denied);
  assert(act(lab,ra,alpha,'rehearse-handoff').ok);
  assert(act(lab,ra,alpha,'rehearse-follow-up').ok);
  const state=read(lab,a,alpha);
  assert.equal(state.followUpRehearsed,true);
  assert.equal(state.packet.referralDecision,null);
  assert.equal(state.modelInvoked,false);
});
test('withdrawal of handoff consent resets coordination but does not remove review access',()=>{
  const lab=createFictionalRecordLab();handoff(lab);
  assert(act(lab,a,alpha,'withdraw-handoff').ok);
  const state=read(lab,ra,alpha);
  assert.equal(state.reviewed,true);assert.equal(state.handoff,'not-prepared');assert.equal(state.followUpRehearsed,false);
  assert.deepEqual(act(lab,ra,alpha,'rehearse-follow-up'),denied);
});
test('review revocation invalidates previous reviewer commands even with the old revision',()=>{
  const lab=createFictionalRecordLab();handoff(lab);
  const revision=read(lab,ra,alpha).revision;
  assert(act(lab,a,alpha,'withdraw-review').ok);
  assert.deepEqual(lab.read(ra,alpha),denied);
  assert.deepEqual(lab.apply(ra,{action:'rehearse-follow-up',caseId:alpha,expectedRevision:revision}),denied);
  const state=read(lab,a,alpha);
  for(const field of ['reviewConsent','submitted','reviewed','sourceChecked','handoffConsent','followUpRehearsed'])assert.equal(state[field],false);
  assert.equal(state.handoff,'not-prepared');
  submit(lab);
  assert.equal(read(lab,ra,alpha).reviewed,false);
  assert.deepEqual(lab.apply(ra,{action:'confirm-review',caseId:alpha,expectedRevision:revision}),{ok:false,reason:'refresh-required'});
});
test('revoking one record does not revoke or grant access to another',()=>{
  const lab=createFictionalRecordLab();submit(lab);submit(lab,g,gamma);review(lab,ra,gamma);
  assert(act(lab,a,alpha,'withdraw-review').ok);
  assert.deepEqual(lab.read(ra,alpha),denied);
  assert.equal(read(lab,ra,gamma).reviewed,true);
});
test('record views are immutable and event history is owner-only',()=>{
  const lab=createFictionalRecordLab();submit(lab);
  const own=read(lab,a,alpha), professional=read(lab,ra,alpha);
  assert.equal(Object.hasOwn(professional,'events'),false);
  for(const value of [own,own.packet,own.events,own.events[0],professional])assert(Object.isFrozen(value));
  assert.throws(()=>{own.reviewConsent=false},TypeError);
  assert.throws(()=>{own.events.push({})},TypeError);
  assert.deepEqual(own.events.map(e=>Object.keys(e).sort()),[['event','revision'],['event','revision']]);
});
test('independent lab instances never share records or commands',()=>{
  const lab=createFictionalRecordLab(), other=createFictionalRecordLab();
  handoff(lab);
  assert.equal(read(other,a,alpha).revision,0);
  assert.deepEqual(other.read(ra,alpha),denied);
});
test('network is not needed and the rehearsal never invokes a model',()=>{
  const before=globalThis.fetch;
  globalThis.fetch=()=>{throw Error('network disabled')};
  try{const lab=createFictionalRecordLab();handoff(lab);assert.equal(read(lab,a,alpha).modelInvoked,false);}
  finally{globalThis.fetch=before;}
});
