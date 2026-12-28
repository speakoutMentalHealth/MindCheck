// Offline planning evidence register. Not an authorization mechanism.
// No patient data, credentials, real evidence uploads, model calls or deployment.
import {clinicalCapabilities,clinicalReleaseDecision} from './pilot.mjs';
import {candidateReviewRegister} from './candidate-review.mjs';
import {mixedServiceRehearsal} from './referral-access-rehearsal.mjs';
const gate=(id,owner,evidence)=>Object.freeze({id,owner,evidence,status:'not-verified'});
export const clinicalGates=Object.freeze([
 gate('intended-use','qualified clinical lead','Signed intended use and limitations, responsible clinician and target adult population'),
 gate('instrument-validation','qualified clinical lead','Approved instrument versions, permissions, language validation, scoring fixtures and missing-response policy'),
 gate('identity-consent','security and privacy reviewers','Trusted adult eligibility, verified professionals, scoped consent and revocation enforcement'),
 gate('data-protection','privacy and legal reviewers','Data-flow and impact assessment, lawful processing, retention, deletion, incident response and provider terms'),
 gate('clinical-safety','clinical safety lead','Approved escalation protocol, human review, failure handling and relevant clinical performance thresholds'),
 gate('provider-evaluation','clinical and engineering reviewers','Approved model and intended-use scope, synthetic and representative evaluation, independent clinical acceptance'),
 gate('referral-network','partner facilities','Verified service contacts, availability, acceptance, consent handoff and failure path'),
 gate('security-assurance','independent security reviewer','Record-level authorization, role separation, isolation, audit and recovery testing'),
 gate('pilot-oversight','clinical, ethics and legal reviewers','Required applicable approvals, pilot protocol, monitoring and stop rules'),
 gate('release-control','accountable clinical and release leads','Versioned release, rollback, kill switch, sign-off on every applicable gate and incident ownership'),
]);
export function clinicalReadinessReport(){
 return Object.freeze({
  mode:'fictional-engineering-only',
  gates:clinicalGates,
  candidateReview:candidateReviewRegister(),
  mixedService:mixedServiceRehearsal,
  clinicalRelease:Object.freeze(clinicalCapabilities.map(capability=>Object.freeze({capability,decision:clinicalReleaseDecision(capability,'production')}))),
  realClinicalPilot:'blocked',
  advancedIntelligence:'planned-not-authorized',
  notice:'No clinical acceptance, regulatory approval or patient-data permission is implied by software tests.'
 });
}
