# MindCheck — adult supervised clinical pilot review pack

**Draft for multidisciplinary review — no clinical release authorization.**

The purpose of this pack is to turn the owner-approved development scope into documented, reviewable acceptance criteria. The proposed pilot starts with adults aged 18 and above under professional supervision. A nominated clinical lead and a multidisciplinary team are required; actual credentials, identities, provider agreements and individual participant records belong in an appropriately protected organizational process, not in this repository. The referral partner is a candidate until it formally confirms the scope, contact arrangements and acceptance process.

## A. Intended use and boundaries (clinical lead to review)

Proposed use: support the workflow for an independently verified adult to access an appropriately reviewed screening process, consent to a qualified professional reviewing a structured summary, and request a separately consented handoff or follow-up where an approved professional determines appropriate care.

Proposed clinician-facing work: check source completeness and version fidelity, correct or reject summaries, document and retain the approved review through an appropriately secured service, and coordinate with an approved referral network.

Excluded from this pilot: autonomous diagnosis, prescribing or treatment changes, unsupervised clinical risk decisions, automatic referral based on a score, emergency dispatch promises, youth clinical assessment, open-ended clinical chat, and predictive or longitudinal clinical AI. The software is not an emergency service. The existing public educational guide remains separate and must not receive clinical answers, notes or identifiable information.

Before activation, approve or revise the intended use, excluded use, target population, inclusion and exclusion criteria, defined pilot setting, enrollment limits, supervision and participant-facing description. Record a signed version in an approved private evidence register.

## B. Assign an accountable review team

These are **proposed responsibilities**, not assigned clinical authority. The clinical lead confirms each professional's actual scope, independent verification, availability and authorization in the participating organization.

| Review role | Proposed contribution | Required evidence before pilot |
|---|---|---|
| Clinical lead | Own intended use, participant pathway, instrument approvals, signing decisions and incident ownership | Verified professional role, documented responsibility, signed scope and named alternate |
| Psychologists | Review candidate assessment instruments, language/local validity, completion and interpretation limitations | Version-specific signed review, reference materials, independent verification fixtures |
| Psychiatrists | Review medical/psychiatric boundaries, clinical decision-support limits and escalation procedures | Signed review and escalation boundaries; human decision retained |
| Counsellors | Review user-facing support, accessibility, consent explanations and referral handoff experience | Reviewed user wording and workflow; clearly documented role limits |
| Mental health nurses | Review operational supervision, follow-up, intake handoffs, escalation and coverage | Approved handoff, staffing and escalation procedures with named contacts |
| Candidate referral partner(s) | Confirm whether each service accepts referrals, scope, availability, contact and fallback | Signed confirmation; verified accepted contact channel, coverage and acceptance process |
| Privacy/legal reviewer | Review data map, consent, retention, provider terms, regulatory and ethics requirements | Approved privacy, security and applicable regulatory/ethics evidence |
| Independent technical reviewer | Test identity, isolation, consent, access reviews, fail-closed behavior and recovery | Reproducible test evidence and documented findings |
| Release lead | Coordinate the gated release, stop controls, incident response and rollback | All independent gate decisions and documented return-to-safe-state test |

Do not grant clinical access based only on a declared title, job role, self-asserted age, or owner nomination.

## C. Instrument-selection worksheet (complete one per candidate)

The clinical team must identify suitable, permitted instruments and verify their intended population and interpretation. Engineering must not infer thresholds, change licensed wording, translate independently, or replace instrument scoring with model judgment.

- Instrument name and publisher/owner:
- Exact edition/version and source, permitted wording and usage rights:
- Intended population and setting; relevant validation evidence:
- Approved language(s), reviewed translation, accessibility:
- Exact item definitions and permitted response representation:
- Version-specific scoring algorithm, missing-response rules, interpretation and limitations:
- Conditions requiring human review independent of any score:
- Independently calculated reference cases (including incomplete and invalid inputs):
- Approved user-facing explanation and professional review requirements:
- Clinical reviewer and independent second reviewer (private evidence register):
- Decision: **HOLD / APPROVED FOR ENGINEERING VALIDATION ONLY / other documented decision**.
- Date, version and evidence reference:

An approval for engineering validation is not permission to enroll patients or release a clinical tool.

## D. Referral and safety worksheet (per partner/service)

- Confirm whether the organization agrees to participate and designate an accountable contact.
- Confirm service scope, eligibility, actual availability, accepted handoff channel and response expectations.
- Define human triage/review responsibilities, explicit consent for disclosure, minimum information necessary and what happens after acceptance.
- Define procedures for refused, unanswered or withdrawn referrals, after-hours coverage, and escalation outside the referral service.
- Review participant-facing wording so no booking, acceptance or emergency response is promised before confirmation.
- Rehearse fictional cases across the pathway and independently confirm signed approval, staffing and fallback arrangements.

No automatic contact, patient transfer, or referral is authorized by this worksheet.

## E. Required acceptance record

Use the ten gates in `server/clinical-lab/readiness.mjs`. For each gate the responsible reviewers record the exact scope, version, evidence references, decision (HOLD or verified within the defined scope), dates, unresolved issues, required mitigations and an independent approval. Keep private documents in an approved secure system; do not commit healthcare records, identities, credentials, access tokens, patient information or signed private agreements to GitHub.

| Gate | Acceptance deliverable |
|---|---|
| Intended use | Signed adult-only supervised pilot scope with exclusions, staffing, lead and named alternate |
| Instrument validation | Exact reviewed instruments, rights, wording, scoring/version rules and independent reference cases |
| Identity and consent | Verified adult and professional identity, scoped consent and revocation, durable record-level authorization |
| Data protection | Approved data flow, minimization, lawful processing, provider/privacy terms, retention/deletion and incident handling |
| Clinical safety | Review, escalation, fallback and stop criteria; clinician-defined performance/utility measures |
| Provider evaluation | Restricted model use, approved data paths, independent accuracy/safety assessment and performance monitoring |
| Referral network | Independently confirmed partner scope and acceptance pathway, consent and failure handling |
| Security assurance | Role and record isolation, security tests, least privileges, protected audit/recovery and independent review |
| Pilot oversight | Approved supervised protocol, monitoring and applicable independent regulatory/ethics/legal decisions |
| Release control | Documented sign-offs, evidence/version alignment, operational stop controls and rollback rehearsal |

All release gates currently remain unverified. A software test result is not clinical validation.

## F. Engineering evidence available for team review

- Offline fixture-only version registry and deterministic arithmetic rehearsal; no clinical instrument selected.
- Version-matched structured packet, refusal of incomplete/invalid totals and manual-review states, strict provenance and rejection of forged baselines.
- Fictional participant and reviewer isolation; consent, revocation, stale command rejection, source matching, separate fictional handoff consent.
- Loopback preview and automated browser checks use fictional data only.
- Live clinical routes, actual providers, clinical records, verified authentication and durable clinical storage remain absent.

The next implementation increment after instrument/protocol review is a restricted service design with trusted role identity, secure data and transaction boundaries, reviewed instrument packages and an approved provider adapter. Validate offline and independently before considering an authorized, monitored pilot. Advanced intelligence is outside this release.
