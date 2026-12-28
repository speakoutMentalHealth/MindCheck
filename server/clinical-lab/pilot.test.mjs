import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clinicalCapabilities, clinicalReleaseDecision, buildSyntheticReviewPacket, runClinicalLab } from './pilot.mjs';

test('every clinical capability is denied in production, staging and unconfigured environments', () => {
  for (const capability of clinicalCapabilities) {
    for (const env of ['production', 'staging', '', undefined, true, 'development']) {
      assert.deepEqual(clinicalReleaseDecision(capability, env), { allowed: false, reason: 'clinical-release-blocked' });
    }
  }
});
test('only fictional assessment-summary lab is allowed', () => {
  for (const capability of clinicalCapabilities) {
    assert.equal(clinicalReleaseDecision(capability, 'synthetic-lab').allowed, capability === 'assessment-summary');
  }
});
test('unknown capability is denied even in lab', () => {
  for (const capability of ['diagnosis', 'prescribe', 'triage', null, 'constructor']) {
    assert.equal(clinicalReleaseDecision(capability, 'synthetic-lab').allowed, false);
  }
});
test('live-like requests cannot generate packets even if fixture ID is valid', () => {
  assert.equal(runClinicalLab({ environment: 'production', capability: 'assessment-summary', fixtureId: 'demo-complete' }).packet, null);
});
test('closed set rejects arbitrary text, objects, prototype keys and blank IDs', () => {
  for (const value of ['arbitrary example text', '', 'constructor', '__proto__', {}, null, undefined, 1]) {
    assert.throws(() => buildSyntheticReviewPacket(value), TypeError);
  }
});
test('complete fixture preserves deterministic provenance and values', () => {
  const packet = runClinicalLab({ environment: 'synthetic-lab', capability: 'assessment-summary', fixtureId: 'demo-complete' }).packet;
  assert.equal(packet.fictionalTotal, 4);
  assert.equal(packet.provenance, 'synthetic-fixture');
  assert.equal(packet.instrument, 'DEMO-INSTRUMENT');
  assert.equal(packet.instrumentVersion, 'fixture-v1');
  assert.equal(packet.schemaVersion, 2);
  assert.equal(packet.responsesRecorded, packet.expectedResponses);
  assert.equal(packet.reviewRequired, true);
  assert.equal(packet.clinicalInterpretation, null);
  assert.equal(packet.referralDecision, null);
  assert.equal(packet.modelInvoked, false);
  assert.ok(Object.isFrozen(packet));
});
test('incomplete and review-required fixtures never invent a score', () => {
  for (const id of ['demo-incomplete', 'demo-review']) {
    const packet = buildSyntheticReviewPacket(id);
    assert.equal(packet.fictionalTotal, null);
    assert.equal(packet.reviewRequired, true);
    assert.equal(packet.clinicalInterpretation, null);
    assert.equal(packet.modelInvoked, false);
  }
});
test('packet has no names, identifiers beyond fixture ID, free text or clinical recommendations', () => {
  const keys = ['schemaVersion','provenance','fixtureId','intendedUse','instrument','instrumentVersion','completeness','responsesRecorded','expectedResponses','fictionalTotal','reviewRequired','clinicalInterpretation','referralDecision','modelInvoked','notice'].sort();
  for (const id of ['demo-complete','demo-incomplete','demo-review']) {
    assert.deepEqual(Object.keys(buildSyntheticReviewPacket(id)).sort(), keys);
  }
});
test('extra fields and malformed requests are rejected without echoing input', () => {
  for (const input of [null,undefined,{},[],{environment: 'synthetic-lab', capability: 'assessment-summary', fixtureId: 'demo-complete', extra: 'not a permitted field', modelInvoked: true}]) {
    assert.deepEqual(runClinicalLab(input), {decision:{allowed:false,reason:'invalid-input'},packet:null});
  }
});
test('lab works with network disabled', () => {
  const previousFetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('Network forbidden'); };
  try {
    assert.equal(runClinicalLab({environment: 'synthetic-lab', capability: 'assessment-summary', fixtureId: 'demo-complete'}).packet.modelInvoked, false);
  } finally {
    globalThis.fetch = previousFetch;
  }
});
