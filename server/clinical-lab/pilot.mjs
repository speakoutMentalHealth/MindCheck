// Server-only, offline clinical engineering lab. Never import into public/browser routes.
// This module accepts only closed-set fictional fixture IDs; no patient data or network access.
import { evaluateFictionalInstrument } from './instrument-rehearsal.mjs';
// The public-to-local-preview fixture catalogue stays the original three cases.
// Additional arithmetic fault fixtures are accessible only to offline unit tests.
const fixtures=Object.freeze({
 'demo-complete':'fixture-v1',
 'demo-incomplete':'fixture-v1',
 'demo-review':'fixture-v1',
});

export const clinicalCapabilities = Object.freeze([
  'screening-navigation', 'assessment-summary', 'clinical-notes', 'longitudinal-summary',
  'referral-coordination', 'multilingual-clinical-support', 'clinical-decision-support', 'aggregate-research',
]);

// Evidence is deliberately not supplied by an HTTP request or browser.
// Production enablement must be implemented in a separately reviewed, authenticated service.
export function clinicalReleaseDecision(capability, environment) {
  if (!clinicalCapabilities.includes(capability)) return Object.freeze({ allowed: false, reason: 'unknown-capability' });
  if (environment !== 'synthetic-lab') return Object.freeze({ allowed: false, reason: 'clinical-release-blocked' });
  if (capability !== 'assessment-summary') return Object.freeze({ allowed: false, reason: 'not-implemented-in-lab' });
  return Object.freeze({ allowed: true, reason: 'fictional-fixtures-only' });
}

export function buildSyntheticReviewPacket(fixtureId) {
  if (typeof fixtureId !== 'string' || !Object.hasOwn(fixtures, fixtureId)) {
    throw new TypeError('Select a known fictional fixture ID');
  }
  const f = evaluateFictionalInstrument(fixtureId,fixtures[fixtureId]);
  if(!f.ok)throw new Error('Fictional fixture failed validation');
  return Object.freeze({
    schemaVersion: 2,
    provenance: 'synthetic-fixture',
    fixtureId,
    intendedUse: 'engineering-test-only',
    instrument: f.instrument,
    instrumentVersion: f.instrumentVersion,
    completeness: f.status,
    responsesRecorded: f.responsesRecorded,
    expectedResponses: f.expectedResponses,
    fictionalTotal: f.fictionalTotal,
    reviewRequired: true,
    clinicalInterpretation: null,
    referralDecision: null,
    modelInvoked: false,
    notice: 'Fictional test packet. Not a clinical instrument, diagnosis, recommendation, or patient record.',
  });
}

// Model access is intentionally absent. This produces an offline structured handoff only.
// Any future provider call must use a separate approved, audited and consent-aware adapter.
export function runClinicalLab(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).sort().join(',') !== 'capability,environment,fixtureId') {
    return Object.freeze({ decision: Object.freeze({allowed: false, reason: 'invalid-input'}), packet: null });
  }
  const { environment, capability, fixtureId } = input;
  const decision = clinicalReleaseDecision(capability, environment);
  if (!decision.allowed) return Object.freeze({ decision, packet: null });
  return Object.freeze({ decision, packet: buildSyntheticReviewPacket(fixtureId) });
}
