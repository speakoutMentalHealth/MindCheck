# MindCheck | Mixed-service clinical pilot — implementation handoff

**Development scope:** professionally supervised adults aged 18 and above; four selected candidate instruments; both no-charge/sponsored and fee-bearing care pathways. The owner reports completion of the clinical team's instrument/protocol review and confirmation of a first referral partner and liaison. The detailed signed specifications, rights documentation, verified operational arrangements and independent release evidence have not been examined by engineering. Do not mark the ten release gates as verified on that basis alone. No private staff names, contact details or agreements are included here.

## Service model and boundaries

| Domain | No-charge / sponsored pathway | Fee-bearing pathway |
|---|---|---|
| Public educational guide | Existing public access; unchanged | Existing public access; unchanged |
| Clinical pilot | Subject to applicable approvals, capacity and verified participant and professional access | Subject to the same clinical, privacy, capacity and access controls |
| Clinical review, consent and escalation | Human-led; no differences in safety or scoring because of funding | Same controls; payment must not authorize access, diagnosis, priority or a referral |
| Charges and payments | No participant charge where the organization confirms sponsorship or no-charge entitlement | Real services, prices, fee disclosure, collection, refunds and payment provider await separately approved operational design |
| Referrals | Eligibility, explicit consent and verified partner acceptance; fallback for nonacceptance | Same; fee-bearing status cannot guarantee partner acceptance or response |

Actual scope, included services, funding eligibility, fees and refund rules must be agreed by the owner before production billing. No payment integration, pricing, charge, booking, provider or external communication is authorized here. Keep clinical records and finance access separate. Finance access should be limited to the minimum operational payment information, not questionnaire answers, notes, interpretations or referral details. A real service requires separately verified role authorization.

## Licensing implications of mixed use

- WHO-5: the [2024 instrument](https://www.who.int/publications/m/item/who-ucn-msd-mhe-2024.01) is issued under a noncommercial Creative Commons licence. WHO's [licensing policy](https://www.who.int/about/policies/publishing/copyright) and [permissions procedure](https://www.who.int/about/policies/publishing/permissions) distinguish noncommercial use from commercial environments. A free tier within a partly fee-bearing environment is not presumed to qualify. The rights reviewer must assess the entire intended deployment context and obtain written permission for any commercial use if required. No endorsement, logo or questionnaire content is added.
- PHQ-9 and GAD-7: obtain and retain the exact authorized editions/languages and applicable [publisher terms](https://www.phqscreeners.com/) for the mixed-service digital use. Source access does not establish MindCheck's compliance or clinical validity.
- PSS-10: the [scale maintainer](https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/index.html) directs permission applications to [ePROVIDE](https://eprovide.mapi-trust.org/). Describe both service tracks, geography, digital medium, intended population, edition and language, and request written authorization covering the actual context. Request submission is not a purchase commitment. Do not accept fees or terms on the owner's behalf without separate authority.

## Handoff from the clinical team to engineering

Use the organization-approved private evidence register. Share only authorized, non-patient technical specifications; do not place private staff information, health records, credentials or signed private agreements on a public repository.

| Deliverable | Minimum contents |
|---|---|
| Instrument specification set | One approved document per candidate: exact official edition/source, language, item definitions, permitted response values, exact deterministic scoring/completion and interpretation limitations, independently calculated synthetic reference cases, human-review/escalation rules |
| Rights file | Written rights decision/permission reference for each exact instrument in both tracks; applicable scope and conditions |
| Clinical pilot SOP | Signed intended use, participant eligibility/exclusion, supervision and working-hours coverage, consent, response to concerning or incomplete assessments, clinician correction/review, escalation, stop/incident criteria and approved user-facing wording |
| Referral operations record | Partner's confirmed scope, hours, agreed receipt/acceptance path, responsible liaison/alternate and fallback/after-hours process; confirm communication security and separate consent |
| Data-protection and security review | Clinical data map, data controller/processor assessment, lawful processing and consent where applicable, minimized roles, retention/deletion and audit, provider terms, incident response, and privacy/impact assessment as applicable. Obtain qualified review under the [Nigeria Data Protection Act 2023](https://ndpc.gov.ng/wp-content/uploads/2024/03/Nigeria_Data_Protection_Act_2023.pdf). |
| Release authorization | Independent clinical, privacy, security and applicable regulatory/ethics decisions with actual evidence and dates; no software test or owner report alone is an authorization |

Confirm the initial fee/no-charge service inclusions and charging responsibility (MindCheck, partner or another provider) before designing any real payment collection. No real payment processing is needed for instrument validation and referral rehearsal.

## Engineering increment implemented (fictional only)

The `referral-access-rehearsal.mjs` module composes the existing record boundary with an explicit fictional partner acceptance workflow. It has two independently rehearsed funding classifications and the same clinical consent and review transitions for both. The reviewer cannot rehearse a handoff until the fictional partner accepts. Unavailable, declined and unanswered requests remain unaccepted and expose a professional-fallback requirement. Revocation invalidates pending access, old revisions cannot be replayed, the liaison sees minimal workflow state, and a separate fictional billing role has no clinical state or actions. No true authentication, external messages, real partner identifiers, appointments, fees, payments or patient records exist.

A real backend must implement trusted authentication, verified adult and professional roles, record-level transactional authorization, scoped and revocable consent, durable referral acceptance and timeout state, protected audit, data minimization and independent security review. Never expose this fixture module as a live clinical endpoint. Do not activate or merge the clinical draft.

**Next practical engineering gate:** obtain the exact instrument and SOP specifications and usage permissions, then implement instrument-specific deterministic validators against independently approved fictional references in a restricted environment. Independently validate clinical, privacy, security and partner operations before a monitored pilot. Advanced intelligence remains outside this stage.
