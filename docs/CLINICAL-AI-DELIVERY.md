# MindCheck Clinical AI — staged release contract

Target: engineering demonstration by 31 December 2026; real-patient clinical release only after independent approvals and evidence. This draft is not a clinical device, live clinical service, AI clinical integration or release authorization.

## Reuse the existing foundation

Maintain the current assessment centre, public guide and training companion. Reuse the existing Gemini Worker only for its existing education scope after verifying the deployed version and trusted adult entitlement integration. Never pass questionnaire responses, clinical notes, mood values or identifiers to that endpoint. The existing hybrid verified-adult guide contract remains controlling; do not bypass or set browser DOB/adult flags as proof of age. Existing referral preparation guidance is not a live referral service.

## Implementation sequence and acceptance evidence

| Workstream | Build | Evidence required before real use |
|---|---|---|
| Identity and privacy | Adult eligibility/consent workflow, trusted issuer, server-side role authorization, retention/deletion, audit | Verified provider contract, data-flow map, DPIA/privacy review, authorization and isolation tests |
| Screening | Instrument registry with permitted wording/licence/version, deterministic scorer, completion rules; AI only navigation and explanations | Clinician-approved exact instrument and scoring, golden fixtures, native-language review, accessibility |
| AI guide | Approved content, narrow endpoint schemas, redaction, no-store, rate limits, model pin, fallback | Approved provider terms and disclosure, access and failure tests; no arbitrary symptom chat |
| Clinical summary | Structured review packet, source provenance, review and correction controls | Synthetic accuracy tests then authorized representative evaluation; explicit clinician sign-off |
| Professional portal | Verified provider roles, case assignment, consent-limited access, review/override audit | Role isolation, consent revocation, incident response, qualified professional authorization |
| Safety and referrals | Clinician-authored safety resources; verified provider availability, consent-based handoff and fallback | Signed response protocols, responsible contacts, verified routing and response; no AI-only risk decision |
| Multilingual | Reviewed content, separately tested explanations, low-bandwidth fallback | Native language and clinical reviewer acceptance for each enabled language |
| Monitoring and research | Consent-based follow-up; approved aggregate reporting | Ethics/privacy review, clinical utility and subgroup evaluation, re-identification risk checks |
| Rollout | Separate staging, versioned release, rollback and kill switch | All gates signed, regulator pathway confirmed as applicable, no critical unresolved defects |

## Operator and clinical responsibilities

- Owner: confirm authorised Cloudflare/Gemini access, privacy terms, and appropriate adult identity-verification option; approval before acquiring paid services.
- Named clinical lead: approve intended use, instrument licences/scoring, clinical content, safety/escalation protocols, appropriate performance thresholds, review and override procedure; no software engineer substitutes for clinical review.
- Partner facilities: verify accepted workflows, contact methods and response hours; no unconfirmed referrals.
- Privacy/legal reviewers: determine lawful basis, sensitive-data processing, cross-border provider terms, retention/deletion, security and regulatory classification. Confirm ethics approvals for research/pilot where applicable.
- Engineering: source audit, modules, automated evaluation, controlled staging, deployment readiness and evidence ledger; never claim clinical validation on the strength of unit tests.

## First implemented engineering boundary

`server/clinical-lab/pilot.mjs` is an isolated, offline-only server module with a closed set of fictional fixture IDs. It produces deterministic test packets and explicitly denies all production/staging clinical capabilities. No real questionnaire, clinical scoring, interpretation, referral, model call, data storage, public route or deployment is included. `node --test server/clinical-lab/pilot.test.mjs` exercises denial, fixture whitelist, provenance, missing-result handling, and offline behavior. The dedicated CI is test-only. Future clinical features must be independently gated; never modify this laboratory into a public route.

## Clinical activation decision

BLOCKED: no real personal/health data, generated clinical summaries, appointments, clinical recommendations, automatic triage, youth data, public clinical functionality or connected model calls under this draft. A demonstration can use fictional data only. No changes to live deployment or provider settings.

## Second implemented engineering boundary: local workflow rehearsal

Run `node server/clinical-lab/preview.mjs` from the repository root, then open the printed loopback URL on the same development computer. Stop the server when finished. Do not deploy or expose this preview to a network. The fictional participant/professional role switch deliberately does not implement real authentication. All state is in process memory, with no free text, files, model calls, real clinical data, outbound requests, or database. This is a workflow rehearsal, not clinical functionality, an authorization mechanism, or a production portal.

- The participant chooses a closed-set fictional case, controls review consent, and submits its fixed packet.
- The professional rehearses checking a strict structured draft against the fixture, then confirms or returns the manual review. The draft contract checks field equality only, not clinical accuracy.
- The complete fictional example rehearses preparing a handoff, obtaining separate consent, recording a fictional handoff and follow-up; no actual referral, recommendation or booking is sent. Incomplete/manual-review cases cannot make that transition.
- Withdrawing consent clears related professional access and fictional coordination state. The history is an illustrative in-memory event list, not a clinical audit record.
- The research section uses fixed fictional counts independent of the case. It is not analysis of patients.
- Local HTTP tests check exact Host/Origin, request format and size limits, denied data inputs, no persistence, and security headers. Browser checks exercise consent, review, coordination, withdrawal, responsive widths and zero outside requests. All live release decisions remain blocked.

### Actual next gates

The local preview cannot substitute for verified provider roles, record-level backend authorization, auditable consent and retention, independent licensed clinical validation, representative safety evaluation, translation review, or verified partner service availability. The production public guide is a separately scoped education/navigation service. Before any deployment, confirm the public artifact excludes all clinical-lab files and the trusted adult access integration is operational; independently review any future real clinical endpoint and data flow.

## Third engineering boundary: clinical acceptance evidence register

The offline `readiness.mjs` register identifies ten independent evidence gates and the responsible reviewer roles. All are deliberately **not verified**. It cannot accept an approval flag, grant authorization or activate a provider. `readiness.test.mjs` tests all live capability denials, strict source fidelity, rejection of invented fields and missing results, and human-review/consent boundaries. These synthetic assertions do not establish clinical performance or validate an instrument. No real trial or external provider is connected.

Phase 2 pilot order: (1) sign intended use and clinical leadership; (2) review instruments and consent/authorization architecture; (3) implement a separate encrypted, record-scoped service and approved provider adapter, with privacy review and no public access; (4) independent safety/security evaluation and verified referral workflows; (5) authorized, monitored adult pilot with stop criteria. Do not proceed to phase 3 longitudinal or predictive features until the pilot's clinical utility, safety, equity and governance acceptance is independently documented. 

## Fourth engineering boundary: scoped fictional records and consent enforcement

`server/clinical-lab/record-boundary.mjs` adds a separate, synchronous, offline authorization rehearsal with three fixed fictional records and two fictional reviewers. It is deliberately not connected to the existing preview HTTP server, public assets, AI provider, database or identity services. Roles are derived exclusively from fixed fixture relationships; caller-provided roles, arbitrary record IDs, free text and production activation arguments are not accepted. The labels are not credentials, sessions or proof of identity.

The rehearsal verifies the following behavior:
- Only a fictional record owner can grant/withdraw review consent, submit a packet or separately approve a handoff.
- An assigned fictional reviewer may read a packet only after consent AND submission. Other records and unactioned records are denied without disclosing their existence or revision.
- Changed or malformed structured output invalidates an earlier source check; human review must follow a valid check. Incomplete and manual-review fixtures cannot enter handoff rehearsal.
- Withdrawal/return removes access immediately. Consent withdrawal clears review, handoff and follow-up state; re-granting consent does not restore old authorizations. Stale or replayed commands cannot overwrite a newer transition.
- Per-record revision checks, immutable views, separate rehearsal instances and owner-only fictional event history demonstrate boundaries. No patient inputs, scores from clinical instruments, external calls or real referrals are generated.

Run `node --test server/clinical-lab/*.test.mjs`. These are synthetic behavior tests, not evidence of real identity verification, persistent security, concurrent transactional storage, clinical accuracy, privacy approval or readiness for a clinical pilot. Previously defined live clinical and advanced intelligence gates remain blocked. In a separately approved service, trusted authentication and role assignment, durable record-level authorization, atomic consent/version checks, tamper-evident audit, retention and deletion controls must be independently implemented and reviewed before using any real information.

### Next operational handoff

**Applied guide:** Retain the existing fixed-topic Gemini guide and its independently verified-adult portal handoff. The production eligible-adult verification must be performed by an authorized operator and consenting independently verified adult test account (see `docs/MINDCHECK-LAUNCH-SIGNOFF-2026-11-03.md`). Record only a successful generated-source label or bounded fallback reason, timestamp and non-sensitive test evidence. Do not send journal text, screening data, identity documents or patient information; do not change settings or bypass verified access to obtain a response.

**Clinical lead:** Confirm the intended adult population and use; nominate the accountable clinical lead and review team; approve the exact screening instrument inventory, permitted wording, scoring and interpretation limitations; approve human review, referral and safety procedures. Reviewers should document approval or hold against each of the existing ten evidence gates. No actual clinical instrument, provider integration or clinical protocol is selected by this lab.

**Engineering:** Following the independent approvals, build a separately reviewed restricted service with a trusted authentication boundary, durable authorization and consent enforcement, versioned instrument registry, restricted provider adapter, independent evaluation, and rollback/stop controls. Do not expose the fictional lab or treat its passing tests as clinical approval.

## Fifth engineering boundary: instrument version and review pack

The adult-only supervised pilot is the development scope, not an authorized launch. The multidisciplinary review requirements, partner-acceptance worksheet, instrument selection worksheet and evidence responsibilities are in [CLINICAL-PILOT-REVIEW-PACK.md](CLINICAL-PILOT-REVIEW-PACK.md). No named provider, private credentials or records are committed here; no partner availability or clinical approvals are assumed.

`instrument-rehearsal.mjs` performs deterministic arithmetic over fixed, non-medical token fixtures in two fictional versions. Wrong version, duplicate/unknown token, wrong type and out-of-range response fixtures are rejected; incomplete/held fixtures yield no total. No arbitrary questionnaire input, clinical scoring, thresholds, instrument licensing claim or deployment capability is introduced. The original three fictional preview cases now use that registry, and the packet includes its fictional version (schema v2). Draft checking reconstructs the canonical fixture packet, so a forged baseline or altered instrument version cannot approve a matching candidate. Review remains mandatory, and real clinical capabilities remain blocked.

Run `node --test server/clinical-lab/*.test.mjs` for local evidence; review the dedicated push/PR tests including the local-only browser rehearsal. Neither passing arithmetic fixtures nor a completed review pack substitutes for clinical validation, identity/consent controls, independent security/privacy review or pilot authorization.

## Sixth engineering boundary: candidate review register

Four instruments have been selected for professional review only. See [CLINICAL-INSTRUMENT-CANDIDATES.md](CLINICAL-INSTRUMENT-CANDIDATES.md) for source-linked candidate evidence and rights differences, review responsibilities and next steps. `candidate-review.mjs` records offline review metadata, rejects administration, scoring, interpretation, activation or supplied approval flags, and cannot introduce real inputs to the fixture kernel. `clinicalReadinessReport()` now lists the four candidates without changing any of the ten unverified release gates. No clinical tool, licensed questionnaire content, real scoring algorithm, patient data, permission request, model integration or deployment has been authorized by selection for review.

## Seventh engineering boundary: mixed-service access and referral acceptance

See [CLINICAL-MIXED-SERVICE-HANDOFF.md](CLINICAL-MIXED-SERVICE-HANDOFF.md). The owner reports the clinical team's review and first partner/liaison confirmation and selects a mixed no-charge/sponsored plus fee-bearing model. Detailed clinical documents, licensing, specific partner operations, pricing and independent approvals have not been verified. No names or private contact information are committed. `referral-access-rehearsal.mjs` composes the closed fictional record boundary with liaison acceptance, no-response/decline/unavailability outcomes, immediate revocation and separate billing metadata. Funding cannot change the clinical transition rules or permit a booking; no amounts, charges, external messages, provider calls or personal data are present. The release register reflects the mixed scope but continues to deny live clinical use. All clinical, regulatory/privacy and security evidence gates remain independently unverified.

## Eighth engineering boundary: durable fictional service and transport

See [CLINICAL-SERVICE-ENGINEERING.md](CLINICAL-SERVICE-ENGINEERING.md). The standalone synthetic service rehearses atomic revision/consent checks, signed event replay, local persistence and role/room-bound expiring sessions. A separate loopback-only HTTP test harness exercises these restrictions through a narrow transport contract. No production identity, patient storage, provider calls, assessment content or clinical activation is introduced. The existing preview and public app are unchanged. The fixture ledger is unencrypted and its integrity seals do not detect restoration of an entire older valid database; real encrypted persistence, verified identity, independent audit and security/clinical review are still required. All live release gates remain blocked.
