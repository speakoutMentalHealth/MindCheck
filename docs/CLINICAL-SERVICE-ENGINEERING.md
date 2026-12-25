# MindCheck — transactional fictional service rehearsal

**Development-only, synthetic test evidence; not a clinical pilot.** This branch remains a draft, outside the deployed application. Do not expose these modules to the internet, use them for real participants, or treat this as an approved clinical database or identity system.

## What the engineering boundary now verifies

- A trusted local automated harness creates a fresh fixture-only SQLite file and ephemeral integrity key. Existing fixture files can be reopened only with the corresponding key and expected format. All three rooms have fixed fictional identities, funding categories and partner-availability states.
- A short-lived opaque token is bound to one fictional actor and room. Tokens are random, stored as hashes in process memory, and invalidated by logout, expiry, clock failure or service restart. The harness is not an identity provider and has no HTTP issuance route.
- Each accepted command is appended within a write transaction after checking the current revision and replaying the room's signed event chain. The same transaction updates its signed head; stale concurrent writes fail. Denied commands do not change state. The existing review, separate handoff consent, liaison acceptance, withdrawal and funding isolation rules remain controlling.
- Reopening or reading a room checks sequence, event content and the authenticated head. Altered/deleted ledger events or a wrong key fail closed. This is a rehearsal of tamper detection, **not** immutable audit storage or protection against restoration of an entire older valid database, compromised signing keys or a compromised host.
- An automated HTTP rehearsal listens only on IPv4 loopback with an ephemeral port; exact local Host and Origin, bounded strict JSON, bearer session and closed action schemas are required. There is no public route, login endpoint, external request, file serving or clinical provider adapter. The local listener is explicitly stopped and temporary files are removed by the tests.

Run all synthetic tests with Node 22.13+ (built-in SQLite) or an installed compatible Node version:

```sh
node --test server/clinical-lab/*.test.mjs
```

Review the dedicated clinical laboratory push and PR checks. These tests verify fictional state transitions and transport contracts; they do not establish clinical accuracy, suitability for patients, security accreditation, regulatory compliance, or validity of any assessment. SQLite fixture data is not encrypted; the module is not a production storage or authentication solution. No patient information, professional credentials, hospital contact information, licensed assessment content, actual clinical scoring, bookings, charges or model requests are present.

## Transfer to a real supervised adult service

The owner has reported completion of the clinical team's instrument/protocol review and nominated the partner liaison. Free/sponsored and fee-bearing service paths are in scope. The following concrete, independently reviewable evidence is still needed before connecting real clinical services:

1. Record the approved instrument inventory and exact editions/languages, permitted usage and distribution rights for both funding paths, approved administration instructions, item/scoring specifications, missing-response rules, result boundaries and clinician-approved fictional reference cases. Do not commit restricted questionnaire text to a public repository.
2. Record the agreed partner workflow: authorized recipient roles, acceptance and response hours, secure contact channel, fallback/no-response and escalation protocol, consent and withdrawal, and confirmation by the clinical lead and liaison. A nomination or connection is not proof of service availability.
3. Approve the written intended use, professional credentials and enrollment/assignment process, clinical operating procedures, explicit AI limits, and supervised evaluation protocol and stop criteria.
4. Conduct independent privacy/security and regulatory review, including data-controller responsibilities, lawful data handling, retention/deletion, access and incident handling, approved processing/hosting, instrument rights, payment terms and approvals as applicable.
5. After these design inputs are available, implement the separately restricted service with verified adult entitlement, verified professional/liaison identities, record-scoped authorization, encrypted persistence, resilient audit/retention, and independently tested operational controls. No connection to the existing educational provider endpoint for clinical data.
6. Validate scoring and any approved clinical AI functions against the approved reference cases and independently reviewed failure cases. Use human review and escalation; do not activate real clinical or paid services until all applicable independent gates and deployment authorization are documented.

The funding pathway may govern fee/sponsorship administration, but not scoring, safety response, clinical review or referral priority. Phase 3 remains a later independent clinical, privacy and governance decision. The original public MindCheck introduction, existing home/navigation and provider/age settings are unchanged.
