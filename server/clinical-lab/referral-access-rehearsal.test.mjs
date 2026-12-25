import test from 'node:test';
import assert from 'node:assert/strict';
import {createFictionalReferralAccessLab,mixedServiceRehearsal} from './referral-access-rehearsal.mjs';
import {clinicalReadinessReport} from './readiness.mjs';
const p='participant-alpha',r='reviewer-alpha',l='fictional-liaison',b='fictional-billing';
const denied={ok:false,reason:'not-permitted'};
const tracks=['free-or-sponsored','fee-bearing'];
const view=(lab,actor)=>lab.read(actor).view;
function act(lab,actor,action,extra={}){
 return lab.apply(actor,{action,expectedRevision:view(lab,actor)?.revision??0,...extra});
}
function reviewed(lab){
 assert(act(lab,p,'grant-review').ok);assert(act(lab,p,'submit-review').ok);
 assert(act(lab,r,'check-source',{variant:'exact'}).ok);assert(act(lab,r,'confirm-review').ok);
 assert(act(lab,r,'prepare-handoff').ok);
}
function pending(lab){
 reviewed(lab);assert(act(lab,p,'grant-handoff').ok);assert(act(lab,r,'prepare-request').ok);
}
function accepted(lab){
 pending(lab);assert(act(lab,l,'accept-request').ok);
}
test('both tracks are fictional and live referral/payment activation remains blocked',()=>{
 assert.deepEqual(mixedServiceRehearsal.fundingTracks,tracks);
 assert.equal(mixedServiceRehearsal.realReferral.allowed,false);
 assert.equal(mixedServiceRehearsal.paymentEnabled,false);
 assert.equal(mixedServiceRehearsal.partnerDirectoryVerified,false);
 assert.equal(mixedServiceRehearsal.feePolicy,'not-configured');
});
for(const track of tracks){
 test(track+': no referral request without reviewed record and separate consent',()=>{
  const lab=createFictionalReferralAccessLab(track);
  assert.deepEqual(lab.read(l),denied);
  assert.deepEqual(act(lab,r,'prepare-request'),denied);
  reviewed(lab);assert.deepEqual(act(lab,r,'prepare-request'),denied);
  assert.deepEqual(act(lab,r,'rehearse-handoff'),denied);
  assert(act(lab,p,'grant-handoff').ok);
  assert(act(lab,r,'prepare-request').ok);
  assert.equal(view(lab,p).requestStatus,'pending');
  assert.deepEqual(act(lab,r,'rehearse-handoff'),denied);
 });
 test(track+': explicit fictional liaison acceptance precedes fictional handoff and follow-up',()=>{
  const lab=createFictionalReferralAccessLab(track);pending(lab);
  const limited=view(lab,l);
  assert.deepEqual(Object.keys(limited).sort(),['actualReferralSent','mode','requestReference','requestStatus','revision','role'].sort());
  assert.deepEqual(act(lab,r,'accept-request'),denied);
  assert.deepEqual(act(lab,p,'accept-request'),denied);
  assert(act(lab,l,'accept-request').ok);
  assert.deepEqual(act(lab,r,'rehearse-follow-up'),denied);
  assert(act(lab,r,'rehearse-handoff').ok);
  assert(act(lab,r,'rehearse-follow-up').ok);
  const s=view(lab,p);
  assert.equal(s.record.followUpRehearsed,true);
  for(const k of ['actualReferralSent','appointmentBooked','paymentProcessed','modelInvoked'])assert.equal(s[k],false);
 });
}
test('funding does not alter identical clinical eligibility or acceptance transition',()=>{
 const results=tracks.map(track=>{const lab=createFictionalReferralAccessLab(track);accepted(lab);act(lab,r,'rehearse-handoff');act(lab,r,'rehearse-follow-up');const s=view(lab,p);return [s.record.reviewed,s.record.handoff,s.record.followUpRehearsed,s.requestStatus,s.events]});
 assert.deepEqual(results[0],results[1]);
});
test('billing has funding label only, no participant or clinical state and cannot alter workflow',()=>{
 const lab=createFictionalReferralAccessLab('fee-bearing'),before=view(lab,b);accepted(lab);
 assert.deepEqual(view(lab,b),before);
 assert.deepEqual(Object.keys(before).sort(),['feeStatus','fundingTrack','mode','role'].sort());
 for(const action of ['accept-request','prepare-request','rehearse-handoff','charge','set-priority'])
  assert.deepEqual(act(lab,b,action),denied);
});
test('declined referral reveals a fallback requirement and no booking or handoff',()=>{
 const lab=createFictionalReferralAccessLab(tracks[0]);pending(lab);
 const result=act(lab,l,'decline-request');assert(result.ok);assert.equal(result.view,null);
 assert.deepEqual(lab.read(l),denied);
 assert.equal(view(lab,p).requestStatus,'declined');assert.equal(view(lab,p).professionalFallbackRequired,true);
 assert.deepEqual(act(lab,r,'rehearse-handoff'),denied);
});
test('unanswered request requires fallback and cannot be silently treated as accepted',()=>{
 const lab=createFictionalReferralAccessLab(tracks[1]);pending(lab);assert(act(lab,r,'mark-unanswered').ok);
 assert.equal(view(lab,p).requestStatus,'expired');assert.equal(view(lab,p).professionalFallbackRequired,true);
 assert.deepEqual(lab.read(l),denied);assert.deepEqual(act(lab,r,'rehearse-handoff'),denied);
});
test('unavailable facility never opens liaison access or promises acceptance',()=>{
 const lab=createFictionalReferralAccessLab(tracks[0],'fictional-unavailable');pending(lab);
 assert.equal(view(lab,p).requestStatus,'unavailable');assert.equal(view(lab,p).professionalFallbackRequired,true);
 assert.deepEqual(lab.read(l),denied);assert.deepEqual(act(lab,r,'rehearse-handoff'),denied);
});
test('withdrawal invalidates pending referral and stale liaison acceptance',()=>{
 const lab=createFictionalReferralAccessLab(tracks[0]);pending(lab);const prior=view(lab,l).revision;
 assert(act(lab,p,'withdraw-handoff').ok);
 assert.equal(view(lab,p).requestStatus,'withdrawn');assert.deepEqual(lab.read(l),denied);
 assert.deepEqual(lab.apply(l,{action:'accept-request',expectedRevision:prior}),denied);
 assert.deepEqual(act(lab,r,'rehearse-handoff'),denied);
});
test('withdraw review consent after accepted referral removes both reviewer and liaison access',()=>{
 const lab=createFictionalReferralAccessLab(tracks[1]);accepted(lab);
 assert(act(lab,p,'withdraw-review').ok);assert.deepEqual(lab.read(r),denied);assert.deepEqual(lab.read(l),denied);
 assert.equal(view(lab,p).requestStatus,'withdrawn');assert.equal(view(lab,p).record.handoffConsent,false);
});
test('revision prevents replay or stale acceptance and unauthorized actors learn nothing',()=>{
 const lab=createFictionalReferralAccessLab(tracks[0]);pending(lab);const rev=view(lab,l).revision;
 assert(act(lab,l,'accept-request').ok);
 assert.deepEqual(lab.apply(l,{action:'accept-request',expectedRevision:rev}),{ok:false,reason:'refresh-required'});
 assert.deepEqual(act(lab,l,'accept-request'),denied);
 assert.deepEqual(lab.apply('unknown',{action:'accept-request',expectedRevision:rev}),denied);
});
test('arbitrary content, claimed payment, roles and partner identity cannot enter commands',()=>{
 const lab=createFictionalReferralAccessLab(tracks[1]);reviewed(lab);
 const command={action:'grant-handoff',expectedRevision:view(lab,p).revision};
 for(const fields of [{notes:'fictional private marker'},{paymentConfirmed:true},{role:'reviewer'},{partner:'actual-hospital'},{fee:5000},{approved:true}])
  assert.deepEqual(lab.apply(p,{...command,...fields}),denied);
 assert.equal(view(lab,p).record.handoffConsent,false);
 assert.throws(()=>createFictionalReferralAccessLab('real-patient'),TypeError);
 assert.throws(()=>createFictionalReferralAccessLab(tracks[0],'actual-available'),TypeError);
});
test('independent access labs cannot share consent or referral state',()=>{
 const free=createFictionalReferralAccessLab(tracks[0]),paid=createFictionalReferralAccessLab(tracks[1]);accepted(free);
 assert.equal(view(paid,p).requestStatus,'not-requested');assert.deepEqual(paid.read(l),denied);
});
test('rehearsal has no network, provider, actual fee or payment dependency',()=>{
 const old=globalThis.fetch;globalThis.fetch=()=>{throw Error('offline only')};
 try{const lab=createFictionalReferralAccessLab(tracks[1]);accepted(lab);assert(act(lab,r,'rehearse-handoff').ok);assert.equal(view(lab,p).paymentProcessed,false);}
 finally{globalThis.fetch=old;}
});

test('readiness report reflects funding scope without granting approval or changing gates',()=>{
 const readiness=clinicalReadinessReport();
 assert.deepEqual(readiness.mixedService,mixedServiceRehearsal);
 assert.equal(readiness.gates.length,10);
 assert(readiness.gates.every(g=>g.status==='not-verified'));
 assert.equal(readiness.realClinicalPilot,'blocked');
 assert.equal(readiness.advancedIntelligence,'planned-not-authorized');
});
