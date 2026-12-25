'use strict';
const $=id=>document.getElementById(id);
(function(){
if(location.protocol!=='http:'||location.hostname!=='127.0.0.1'){
 $('status').textContent='This fictional rehearsal is available only on the local development computer.';
 document.querySelectorAll('button,select').forEach(b=>b.disabled=true);return;
}
let busy=false,state;
const pretty=s=>s.replace(/^(fictional-|demo-)/,'').replaceAll('-',' ');
const statuses={ 'not-submitted':'Not submitted','awaiting-review':'Waiting for professional review',reviewed:'Fictional review complete',returned:'Returned for participant review','not-prepared':'No handoff prepared',prepared:'Handoff proposed; requires separate consent','fictional-handoff':'Fictional handoff rehearsed','not-scheduled':'No follow-up rehearsed','fictional-follow-up':'Fictional follow-up rehearsed'};
function button(parent,label,action,enabled,secondary=false){
 const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=!enabled||busy;if(secondary)b.className='secondary';b.addEventListener('click',()=>act({action}));parent.append(b);
}
function render(){
 if(!state)return;
 document.querySelectorAll('[data-role]').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.role===state.role));b.disabled=busy;});
 $('case-picker').hidden=state.role!=='participant';
 if(state.fixtureId)$('case').value=state.fixtureId;
 $('case').disabled=busy;$('select-case').disabled=busy;$('reset').disabled=busy;
 const packet=$('packet');packet.replaceChildren();
 if(state.packet){const dl=document.createElement('dl');for(const [label,value] of [['Case',pretty(state.packet.fixtureId)],['Fictional version',state.packet.instrumentVersion],['Completeness',state.packet.completeness],['Responses',state.packet.responsesRecorded+' / '+state.packet.expectedResponses],['Example total',state.packet.fictionalTotal??'Not available'],['Manual review required',state.packet.reviewRequired?'Yes':'No']]){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=label;dd.textContent=value;dl.append(dt,dd);}packet.append(dl);}else{packet.textContent='No assessment is visible without participant consent and submission.';}
 $('review-status').textContent=statuses[state.review]+' · Review consent '+(state.reviewConsent?'granted':'not granted');
 $('referral-status').textContent=statuses[state.referral]+' · '+statuses[state.followUp];
 const r=$('review-actions'),h=$('referral-actions'),a=state.availableActions;r.replaceChildren();h.replaceChildren();
 if(state.role==='participant'){
  button(r,'Grant review consent','grant-review',a.grantReview);button(r,'Send for review','submit-review',a.submit);button(r,'Withdraw review consent','revoke-review',a.revokeReview,true);
  button(h,'Grant handoff consent','grant-referral',a.consentReferral);button(h,'Withdraw handoff consent','revoke-referral',a.cancelReferral,true);
 }else{
  button(r,'Check draft against source','check-draft',a.checkDraft);button(r,'Confirm fictional review','confirm-review',a.confirmReview);button(r,'Return to participant','return-review',a.returnReview,true);
  button(h,'Prepare fictional handoff','prepare-referral',a.prepareReferral);button(h,'Rehearse handoff','rehearse-handoff',a.rehearseHandoff);button(h,'Rehearse follow-up','rehearse-follow-up',a.rehearseFollowUp);
 }
 $('count').textContent=state.fictionalResearch.caseCount;$('reviewed').textContent=state.fictionalResearch.reviewedCount;$('followup').textContent=state.fictionalResearch.followUpCount;
 $('history').replaceChildren(...state.events.map(e=>{const li=document.createElement('li');li.textContent=pretty(e.event);return li;}));
}
async function act(command){
 if(busy)return;busy=true;render();
 try{const response=await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command)});const result=await response.json();if(result.state)state=result.state;$('status').textContent=result.ok?'Fictional action recorded.':'Action not available in the current step.';}catch{$('status').textContent='Preview unavailable. Try again.';}finally{busy=false;render();}
}
document.querySelectorAll('[data-role]').forEach(b=>b.addEventListener('click',()=>act({action:'switch-role',role:b.dataset.role})));
$('select-case').addEventListener('click',()=>act({action:'select-case',fixtureId:$('case').value}));$('reset').addEventListener('click',()=>act({action:'reset'}));
(async()=>{try{const response=await fetch('/api/state');if(!response.ok)throw Error();state=await response.json();$('status').textContent='Ready to rehearse with fictional information.';render();}catch{$('status').textContent='Preview unavailable.';document.querySelectorAll('button,select').forEach(b=>b.disabled=true);}})();

})();
