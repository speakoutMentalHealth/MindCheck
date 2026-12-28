// Offline, closed-set authorization rehearsal. The actor labels below are fictional
// fixtures, NOT authentication or authoritative identity claims. Never expose this
// module through a network route or replace a trusted session with these labels.
import { buildSyntheticReviewPacket, clinicalReleaseDecision } from './pilot.mjs';
import { evaluateFictionalDraft, makeFictionalDraft } from './workflow.mjs';

const records = Object.freeze([
  Object.freeze({ id: 'case-alpha', owner: 'participant-alpha', reviewer: 'reviewer-alpha', fixture: 'demo-complete' }),
  Object.freeze({ id: 'case-beta', owner: 'participant-beta', reviewer: 'reviewer-beta', fixture: 'demo-incomplete' }),
  Object.freeze({ id: 'case-gamma', owner: 'participant-gamma', reviewer: 'reviewer-alpha', fixture: 'demo-review' }),
]);
const freeze = Object.freeze;
const denial = () => freeze({ ok: false, reason: 'not-permitted' });
const stale = () => freeze({ ok: false, reason: 'refresh-required' });
const exact = (value, keys) => value !== null && typeof value === 'object' &&
  Object.getPrototypeOf(value) === Object.prototype &&
  Object.keys(value).sort().join(',') === [...keys].sort().join(',');

const ownerActions = new Set(['grant-review', 'withdraw-review', 'submit-review', 'grant-handoff', 'withdraw-handoff']);
const reviewerActions = new Set(['check-source', 'confirm-review', 'return-review', 'prepare-handoff', 'rehearse-handoff', 'rehearse-follow-up']);
const variants = new Set(['exact', 'wrong-value', 'extra-field', 'missing-field']);

function initialState(record) {
  return { record, revision: 0, reviewConsent: false, submitted: false,
    sourceChecked: false, reviewed: false, handoffConsent: false,
    handoff: 'not-prepared', followUp: false, events: [] };
}
function clearReview(s) {
  s.submitted = false; s.sourceChecked = false; s.reviewed = false;
  s.handoffConsent = false; s.handoff = 'not-prepared'; s.followUp = false;
}
function roleFor(s, actor) {
  if (actor === s.record.owner) return 'owner';
  if (actor === s.record.reviewer && s.reviewConsent && s.submitted) return 'reviewer';
  return null;
}
function view(s, role) {
  const packet = buildSyntheticReviewPacket(s.record.fixture);
  return freeze({
    mode: 'fictional-record-rehearsal', caseId: s.record.id, revision: s.revision,
    role, packet, reviewConsent: s.reviewConsent, submitted: s.submitted,
    sourceChecked: s.sourceChecked, reviewed: s.reviewed, handoffConsent: s.handoffConsent,
    handoff: s.handoff, followUpRehearsed: s.followUp, modelInvoked: false,
    // Only the fictional participant receives the event history. No identities,
    // notes, denied commands, prompt strings or model outputs are recorded.
    ...(role === 'owner' ? { events: freeze(s.events.map(e => freeze({ ...e }))) } : {}),
  });
}
function candidate(packet, variant) {
  const d = { ...makeFictionalDraft(packet) };
  if (variant === 'wrong-value') d.responsesRecorded += 1;
  if (variant === 'extra-field') d.unsupportedField = true;
  if (variant === 'missing-field') delete d.fictionalTotal;
  return d;
}

// Intentionally in-memory, synchronous, fixed inputs only. No credentials, data
// store, real audit log, patient data, provider adapter, real scoring or endpoint.
// A production system must separately authenticate actors and enforce equivalent
// rules transactionally in a reviewed durable service.
export function createFictionalRecordLab() {
  const states = new Map(records.map(r => [r.id, initialState(r)]));
  function locate(actor, caseId) {
    if (typeof actor !== 'string' || typeof caseId !== 'string') return null;
    const s = states.get(caseId);
    if (!s) return null;
    const role = roleFor(s, actor);
    return role ? { s, role } : null;
  }
  function read(actor, caseId) {
    const grant = locate(actor, caseId);
    return grant ? freeze({ ok: true, record: view(grant.s, grant.role) }) : denial();
  }
  function apply(actor, command) {
    if (typeof command?.action !== 'string') return denial();
    const a = command.action;
    if (!exact(command, a === 'check-source'
      ? ['action', 'caseId', 'expectedRevision', 'variant']
      : ['action', 'caseId', 'expectedRevision'])) return denial();
    const grant = locate(actor, command.caseId);
    if (!grant) return denial();
    const { s, role } = grant;
    if (!(role === 'owner' ? ownerActions : reviewerActions).has(a)) return denial();
    if (!Number.isSafeInteger(command.expectedRevision) || command.expectedRevision < 0) return denial();
    if (s.revision !== command.expectedRevision) return stale();
    if (a === 'grant-review' && !s.reviewConsent) s.reviewConsent = true;
    else if (a === 'withdraw-review' && s.reviewConsent) { s.reviewConsent = false; clearReview(s); }
    else if (a === 'submit-review' && s.reviewConsent && !s.submitted) { clearReview(s); s.submitted = true; }
    else if (a === 'check-source' && !s.reviewed && variants.has(command.variant)) {
      const packet = buildSyntheticReviewPacket(s.record.fixture);
      const result = evaluateFictionalDraft(packet, candidate(packet, command.variant));
      // A mismatch invalidates any previous source check rather than allowing
      // a formerly valid check to authorize a changed candidate.
      s.sourceChecked = result.valid;
    }
    else if (a === 'confirm-review' && s.sourceChecked && !s.reviewed) s.reviewed = true;
    else if (a === 'return-review' && !s.reviewed) clearReview(s);
    else if (a === 'prepare-handoff' && s.reviewed && s.handoff === 'not-prepared' &&
      buildSyntheticReviewPacket(s.record.fixture).completeness === 'complete') s.handoff = 'prepared';
    else if (a === 'grant-handoff' && s.reviewConsent && s.reviewed && s.handoff === 'prepared' && !s.handoffConsent)
      s.handoffConsent = true;
    else if (a === 'withdraw-handoff' && s.handoffConsent) {
      s.handoffConsent = false; s.handoff = 'not-prepared'; s.followUp = false;
    }
    else if (a === 'rehearse-handoff' && s.reviewed && s.handoff === 'prepared' && s.handoffConsent)
      s.handoff = 'rehearsed';
    else if (a === 'rehearse-follow-up' && s.handoff === 'rehearsed' && s.handoffConsent && !s.followUp)
      s.followUp = true;
    else return denial();
    s.events.push(freeze({ revision: ++s.revision, event: a === 'check-source'
      ? (s.sourceChecked ? 'fictional-source-matched' : 'fictional-source-rejected')
      : a }));
    // Returning a review removes the reviewer's access immediately, including
    // the action response. A fresh authorized read is always necessary.
    const after = locate(actor, command.caseId);
    return after ? freeze({ ok: true, record: view(s, after.role) }) : freeze({ ok: true, record: null });
  }
  return freeze({ read, apply });
}

export const liveRecordAccess = freeze({
  clinicalReview: clinicalReleaseDecision('clinical-decision-support', 'production'),
  recordSummary: clinicalReleaseDecision('assessment-summary', 'production'),
  referral: clinicalReleaseDecision('referral-coordination', 'production'),
  longitudinal: clinicalReleaseDecision('longitudinal-summary', 'production'),
});
