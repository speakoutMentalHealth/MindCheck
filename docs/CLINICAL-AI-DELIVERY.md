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
