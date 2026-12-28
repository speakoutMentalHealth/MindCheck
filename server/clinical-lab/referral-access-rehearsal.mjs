// Offline, one-record workflow rehearsal. All actors, service availability and
// funding classifications are fictional labels, not authentication, a live
// hospital directory, a price quote, a payment entitlement or clinical advice.
import {createFictionalRecordLab} from './record-boundary.mjs';
import {clinicalReleaseDecision} from './pilot.mjs';

const freeze=Object.freeze;
const denial=()=>freeze({ok:false,reason:'not-permitted'});
const stale=()=>freeze({ok:false,reason:'refresh-required'});
const tracks=freeze(['free-or-sponsored','fee-bearing']);
const availabilityModes=freeze(['fictional-available','fictional-unavailable']);
const exact=(v,keys)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&
 Object.keys(v).sort().join(',')===[...keys].sort().join(',');
const participant='participant-alpha',reviewer='reviewer-alpha',liaison='fictional-liaison',billing='fictional-billing';
const caseId='case-alpha';
const reviewActions=new Set(['grant-review','withdraw-review','submit-review','check-source','confirm-review','return-review','prepare-handoff','grant-handoff','withdraw-handoff']);
const partnerActions=new Set(['accept-request','decline-request']);

export function createFictionalReferralAccessLab(track,availability='fictional-available'){
 if(!tracks.includes(track)||!availabilityModes.includes(availability))throw new TypeError('Select a known fictional funding and availability scenario');
 const records=createFictionalRecordLab();
 let revision=0,requestStatus='not-requested',events=[];
 const state=()=>records.read(participant,caseId).record;
 const consented=()=>{const r=state();return r.reviewConsent&&r.submitted&&r.reviewed&&r.handoffConsent;};
 const activeRequest=()=>consented()&&['pending','accepted'].includes(requestStatus);
 const fallback=()=>['declined','unavailable','expired'].includes(requestStatus);
 const mark=event=>{events=[...events,freeze({revision:++revision,event})];};
 function locate(actor){
  if(actor===participant)return 'participant';
  if(actor===reviewer&&records.read(reviewer,caseId).ok)return 'reviewer';
  if(actor===liaison&&activeRequest())return 'liaison';
  if(actor===billing)return 'billing';
  return null;
 }
 function read(actor){
  const role=locate(actor);
  if(!role)return denial();
  // Billing receives only the fictional funding classification; no identity,
  // clinical packet, referral status, consent, timeline or event history.
  if(role==='billing')return freeze({ok:true,view:freeze({mode:'fictional-only',role,fundingTrack:track,feeStatus:'no-charge-or-quote-in-lab'})});
  // Partner acceptance rehearsal exposes no assessment or funding details.
  if(role==='liaison')return freeze({ok:true,view:freeze({mode:'fictional-only',role,revision,requestStatus,requestReference:'fictional-referral',actualReferralSent:false})});
  const rec=records.read(actor,caseId).record;
  return freeze({ok:true,view:freeze({mode:'fictional-only',role,revision,record:rec,fundingTrack:track,
   requestStatus,professionalFallbackRequired:fallback(),actualReferralSent:false,appointmentBooked:false,
   modelInvoked:false,paymentProcessed:false,
   ...(role==='participant'?{events:freeze([...events])}:{})})});
 }
 function after(actor){return freeze({ok:true,view:read(actor).view??null});}
 function apply(actor,command){
  if(typeof command?.action!=='string')return denial();
  const {action}=command;
  if(!exact(command,action==='check-source'?['action','expectedRevision','variant']:['action','expectedRevision']))return denial();
  const role=locate(actor);
  if(!role||role==='billing')return denial();
  if(role==='liaison'&&!partnerActions.has(action))return denial();
  if(role!=='liaison'&&partnerActions.has(action))return denial();
  if(!Number.isSafeInteger(command.expectedRevision)||command.expectedRevision<0)return denial();
  if(command.expectedRevision!==revision)return stale();
  if(reviewActions.has(action)&&['participant','reviewer'].includes(role)){
   const local=records.read(actor,caseId);
   if(!local.ok)return denial();
   const result=records.apply(actor,{action,caseId,expectedRevision:local.record.revision,...(action==='check-source'?{variant:command.variant}:{})});
   if(!result.ok)return denial();
   if(['withdraw-review','withdraw-handoff','return-review'].includes(action)&&requestStatus!=='not-requested')requestStatus='withdrawn';
   mark(action);return after(actor);
  }
  if(action==='prepare-request'&&role==='reviewer'&&consented()&&['not-requested','withdrawn'].includes(requestStatus)){
   // Availability is a fixed offline scenario. No external communication.
   requestStatus=availability==='fictional-available'?'pending':'unavailable';
  }else if(action==='accept-request'&&role==='liaison'&&requestStatus==='pending'&&consented()){
   requestStatus='accepted';
  }else if(action==='decline-request'&&role==='liaison'&&requestStatus==='pending'&&consented()){
   requestStatus='declined';
  }else if(action==='mark-unanswered'&&role==='reviewer'&&requestStatus==='pending'&&consented()){
   requestStatus='expired';
  }else if(['rehearse-handoff','rehearse-follow-up'].includes(action)&&role==='reviewer'&&requestStatus==='accepted'&&consented()){
   const local=records.read(actor,caseId).record;
   const result=records.apply(actor,{action,caseId,expectedRevision:local.revision});
   if(!result.ok)return denial();
  }else return denial();
  mark(action);return after(actor);
 }
 return freeze({read,apply});
}
export const mixedServiceRehearsal=freeze({
 scope:'fictional-engineering-only',
 fundingTracks:tracks,
 feePolicy:'not-configured',
 clinicalPriority:'human-review-independent-of-funding',
 realReferral:clinicalReleaseDecision('referral-coordination','production'),
 paymentEnabled:false,
 partnerDirectoryVerified:false
});
