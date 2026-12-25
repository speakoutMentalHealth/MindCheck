// Offline metadata only. Scope approved for professional review, not use.
// No actual questionnaire content, assessment answers, scoring or provider calls.
const freeze=Object.freeze;
const source=(label,url)=>freeze({label,url});
const requirements=freeze([
 'exact-edition-and-language','usage-rights','target-population-evidence',
 'clinical-scoring-and-completion-rules','human-review-and-safety-protocol',
 'independent-reference-fixtures','privacy-and-security-evidence','pilot-authorization'
]);
const candidate=(id,label,focus,rightsCheck,sources)=>freeze({
 id,label,focus,status:'candidate-review-only',exactEditionApproved:false,
 rightsVerified:false,clinicalValidated:false,pilotAuthorized:false,
 rightsCheck,sources:freeze(sources),requirements,
});
const records=freeze({
 'who-5':candidate('who-5','WHO-5','wellbeing','review-noncommercial-license-and-use-scope',[
  source('WHO 2024 publication','https://www.who.int/publications/m/item/who-ucn-msd-mhe-2024.01'),
  source('WHO copyright and licensing','https://www.who.int/about/policies/publishing/copyright'),
 ]),
 'phq-9':candidate('phq-9','PHQ-9','depressive-symptoms','review-publisher-terms-and-exact-edition',[
  source('PHQ Screeners','https://www.phqscreeners.com/'),
  source('Pfizer FAQ','https://www.pfizer.com/contact/faqs'),
 ]),
 'gad-7':candidate('gad-7','GAD-7','anxiety-symptoms','review-publisher-terms-and-exact-edition',[
  source('PHQ Screeners','https://www.phqscreeners.com/'),
  source('Pfizer announcement','https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care'),
 ]),
 'pss-10':candidate('pss-10','PSS-10','perceived-stress','request-and-document-permission',[
  source('Carnegie Mellon scales and permission guidance','https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/index.html'),
  source('Permission request route','https://eprovide.mapi-trust.org/'),
 ]),
});
const allowed=id=>typeof id==='string'&&Object.hasOwn(records,id);
export function candidateReviewRegister(){
 return freeze(Object.values(records));
}
// Never accept assertions supplied by a browser or caller as proof of approval.
export function candidateExecutionDecision(id){
 return freeze({allowed:false,reason:allowed(id)?'candidate-not-validated':'unknown-candidate'});
}
// Strict closed-set metadata lookup, not an endpoint or authorization mechanism.
export function readCandidateReview(input){
 if(!input||typeof input!=='object'||Object.getPrototypeOf(input)!==Object.prototype||
   Object.keys(input).sort().join(',')!=='candidateId,environment,operation'||
   input.environment!=='synthetic-lab'||input.operation!=='review-metadata'||!allowed(input.candidateId)){
  return freeze({ok:false,reason:'not-permitted',candidate:null});
 }
 return freeze({ok:true,candidate:records[input.candidateId]});
}
