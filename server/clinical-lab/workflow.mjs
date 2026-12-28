// Fictional workflow rehearsal only. No patient input, clinical scoring, external AI,
// clinical interpretation, booking, persistence or production authorization.
import {buildSyntheticReviewPacket, clinicalReleaseDecision} from './pilot.mjs';
const fixtures=Object.freeze(['demo-complete','demo-incomplete','demo-review']);
const roles=Object.freeze(['participant','professional']);
const noDataNotice='Fictional workspace. Do not enter or use patient information. No model, diagnostic or real referral service is connected.';
const freeze=x=>Object.freeze(x);
const exact=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).sort().join(',')===keys.slice().sort().join(',');
const draftKeys=['fixtureId','instrument','instrumentVersion','completeness','responsesRecorded','expectedResponses','fictionalTotal','reviewRequired'];

export function makeFictionalDraft(packet){
  return freeze(Object.fromEntries(draftKeys.map(k=>[k,packet[k]])));
}
// A strict structured output contract, not semantic approval, diagnosis or live model integration.
// Even a matching candidate is a draft needing qualified human review in any future clinical service.
export function evaluateFictionalDraft(packet,candidate){
  // Rebuild the canonical packet; a caller cannot invent a baseline and
  // have its matching draft accepted. Only the original closed fixture set.
  let trusted;try{trusted=buildSyntheticReviewPacket(packet?.fixtureId);}catch{return freeze({valid:false,reason:'source-invalid',humanReviewRequired:true});}
  if(!exact(packet,Object.keys(trusted))||Object.keys(trusted).some(k=>packet[k]!==trusted[k]))
    return freeze({valid:false,reason:'source-invalid',humanReviewRequired:true});
  if(!exact(candidate,draftKeys))return freeze({valid:false,reason:'schema-mismatch',humanReviewRequired:true});
  if(draftKeys.some(k=>candidate[k]!==packet[k]))return freeze({valid:false,reason:'source-mismatch',humanReviewRequired:true});
  return freeze({valid:true,reason:'exact-fictional-source-match',humanReviewRequired:true});
}

export function createSyntheticWorkspace(){
  let role='participant',fixtureId=fixtures[0],reviewConsent=false,referralConsent=false,submitted=false;
  let review='not-submitted',draftChecked=false,referral='not-prepared',followUp='not-scheduled';
  let events=[],revision=0;
  const record=event=>{events=[...events,freeze({sequence:++revision,event})];};
  const packet=()=>buildSyntheticReviewPacket(fixtureId);
  function reset(next=fixtures[0]){
    fixtureId=next;reviewConsent=false;referralConsent=false;submitted=false;
    review='not-submitted';draftChecked=false;referral='not-prepared';followUp='not-scheduled';role='participant';events=[];revision=0;
    record('fictional-case-selected');
  }
  reset();
  const reject=reason=>freeze({ok:false,reason,state:snapshot()});
  function snapshot(){
    const professionalVisible=role==='professional'&&reviewConsent&&submitted;
    const visible=role==='participant'||professionalVisible;
    return freeze({
      mode:'synthetic-lab',notice:noDataNotice,role,fixtures,revision,
      fixtureId:visible?fixtureId:null,packet:visible?packet():null,
      reviewConsent,referralConsent,submitted,review,draftChecked,referral,followUp,
      professionalVisible,modelInvoked:false,
      events:freeze(events.map(e=>freeze({...e}))),
      // No real data; these are fixed sample counts, not active-case or population analytics.
      fictionalResearch:freeze({label:'Fictional aggregate, illustrative only',caseCount:24,reviewedCount:16,followUpCount:8}),
      availableActions:freeze({
        selectCase:role==='participant',
        grantReview:role==='participant'&&!reviewConsent,
        revokeReview:role==='participant'&&reviewConsent,
        submit:role==='participant'&&reviewConsent&&!submitted,
        checkDraft:professionalVisible&&review==='awaiting-review'&&!draftChecked,
        confirmReview:professionalVisible&&review==='awaiting-review'&&draftChecked,
        returnReview:professionalVisible&&review==='awaiting-review',
        prepareReferral:professionalVisible&&review==='reviewed'&&packet().completeness==='complete'&&referral==='not-prepared',
        consentReferral:role==='participant'&&reviewConsent&&referral==='prepared'&&!referralConsent,
        cancelReferral:role==='participant'&&referralConsent,
        rehearseHandoff:professionalVisible&&review==='reviewed'&&referralConsent&&referral==='prepared',
        rehearseFollowUp:professionalVisible&&referralConsent&&referral==='fictional-handoff'&&followUp==='not-scheduled',
      }),
    });
  }
  function apply(command){
    if(!command||typeof command.action!=='string'||!exact(command,command.action==='select-case'?['action','fixtureId']:command.action==='switch-role'?['action','role']:['action']))return reject('invalid-command');
    const a=command.action, allowed=snapshot().availableActions;
    if(a==='switch-role'){
      if(!roles.includes(command.role))return reject('unknown-fictional-role');
      if(role!==command.role){role=command.role;record('fictional-role-switched');}
    }else if(a==='reset'){reset();}
    else if(a==='select-case'){
      if(!allowed.selectCase||!fixtures.includes(command.fixtureId))return reject('fixture-not-available');
      reset(command.fixtureId);
    }else if(a==='grant-review'&&allowed.grantReview){reviewConsent=true;record('fictional-review-consent-granted');}
    else if(a==='revoke-review'&&allowed.revokeReview){
      reviewConsent=false;referralConsent=false;submitted=false;review='not-submitted';draftChecked=false;referral='not-prepared';followUp='not-scheduled';record('fictional-review-consent-revoked');
    }else if(a==='submit-review'&&allowed.submit){submitted=true;review='awaiting-review';record('fictional-packet-submitted');}
    else if(a==='check-draft'&&allowed.checkDraft){
      const result=evaluateFictionalDraft(packet(),makeFictionalDraft(packet()));
      if(!result.valid)return reject('draft-rejected');
      draftChecked=true;record('fictional-source-contract-checked');
    }else if(a==='confirm-review'&&allowed.confirmReview){review='reviewed';record('fictional-human-review-confirmed');}
    else if(a==='return-review'&&allowed.returnReview){review='returned';draftChecked=false;submitted=false;record('fictional-review-returned');}
    else if(a==='prepare-referral'&&allowed.prepareReferral){referral='prepared';record('fictional-handoff-prepared');}
    else if(a==='grant-referral'&&allowed.consentReferral){referralConsent=true;record('fictional-handoff-consent-granted');}
    else if(a==='revoke-referral'&&allowed.cancelReferral){referralConsent=false;referral='not-prepared';followUp='not-scheduled';record('fictional-handoff-consent-revoked');}
    else if(a==='rehearse-handoff'&&allowed.rehearseHandoff){referral='fictional-handoff';record('fictional-handoff-rehearsed');}
    else if(a==='rehearse-follow-up'&&allowed.rehearseFollowUp){followUp='fictional-follow-up';record('fictional-follow-up-rehearsed');}
    else return reject('action-not-permitted');
    return freeze({ok:true,reason:'fictional-action-recorded',state:snapshot()});
  }
  return freeze({snapshot,apply});
}

// This laboratory never changes the independent production release decisions.
export const liveClinicalRelease=Object.freeze({assessment:clinicalReleaseDecision('assessment-summary','production'),referral:clinicalReleaseDecision('referral-coordination','production')});
