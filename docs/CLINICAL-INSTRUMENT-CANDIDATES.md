# MindCheck | Initial instrument review dossiers

**Review status (25 December 2026):** WHO-5, PHQ-9, GAD-7 and PSS-10 selected for clinical review in the proposed adult-only supervised pilot. This decision is not documented approval of an instrument edition, right to reproduce, scoring rules, local validation, data sharing, clinical use, or pilot release.

These are reference dossiers for qualified reviewers, not a clinical protocol, complete evidence review or patient-facing assessment. No questionnaire items, actual clinical scoring code, protected forms, individualized interpretation, patient information or provider requests are included.

## 1. WHO-5 — wellbeing

- Candidate source: [WHO publication, October 2024, WHO/UCN/MSD/MHE/2024.1](https://www.who.int/publications/m/item/who-ucn-msd-mhe-2024.01).
- Rights: the 2024 publication specifies the CC BY-NC-SA 3.0 IGO framework. The [WHO licensing policy](https://www.who.int/about/policies/publishing/copyright) distinguishes noncommercial reuse from commercial use. The organization must determine the actual service-use context, required attribution/adaptation conditions and whether separate permission is needed. Do not imply WHO endorsement.
- Candidate local evidence: [WHO-5 study of Nigerian doctors and nurses, 2022](https://pubmed.ncbi.nlm.nih.gov/35924987/). This is a specific professional sample and predates the 2024 publication. Review applicability to the proposed population and exact version.
- Review tasks: pin the official language/edition and exact completion/scoring specification; evaluate local appropriateness and the distinction between self-reported wellbeing and clinical diagnosis. Approve the precise safe explanation and follow-up boundary.
- Decision: **HOLD for administration and scoring** pending rights, clinical and technical review.

## 2. PHQ-9 — depressive symptom screening

- Candidate source: [PHQ Screeners](https://www.phqscreeners.com/), plus [Pfizer's access FAQ](https://www.pfizer.com/contact/faqs) and [publisher's PHQ/GAD announcement](https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care).
- Rights: publisher materials describe no-charge access and the FAQ requires complying with applicable terms of use. Confirm the exact edition, language, app use context and current terms; no terms accepted or publisher material imported by this review.
- Candidate local evidence: [Nigerian university student validation, 2006](https://pubmed.ncbi.nlm.nih.gov/16857265/) and [Lagos primary care study, 2021](https://pubmed.ncbi.nlm.nih.gov/33573444/). A [separate study of conflict-affected displaced people in Abuja](https://pubmed.ncbi.nlm.nih.gov/42967956/) reported important limits on accuracy and the need for clinical case confirmation. Results across distinct populations are not interchangeable.
- Review tasks: approve the exact source, scoring and missing-response specification; qualified review of each item-specific safety response, independent of aggregate total; define clinician response, supervision, coverage and fallback. Never use a total as a standalone diagnosis or a substitute for human safety assessment.
- Decision: **HOLD for administration and scoring** pending rights, clinical and technical review.

## 3. GAD-7 — anxiety symptom screening

- Candidate source: [PHQ Screeners](https://www.phqscreeners.com/) and [publisher's 2010 PHQ/GAD announcement](https://www.pfizer.com/news/press-release/press-release-detail/pfizer_to_offer_free_public_access_to_mental_health_assessment_tools_to_improve_diagnosis_and_patient_care).
- Rights: the publisher describes free access to the assessment aids. Review current terms and approved edition/language for the specific app use. No publisher material imported.
- Candidate local evidence: [Abuja conflict-affected sample study](https://pubmed.ncbi.nlm.nih.gov/42967956/) reported limited GAD-7 criterion validity for that population. A [2023 congress abstract in Nigerian antenatal primary care](https://www.cambridge.org/core/journals/bjpsych-open/article/psychometric-properties-of-the-7item-generalized-anxiety-disorder-gad7-in-nigerian-pregnant-women-attending-primary-health-care/572D5B99F7DCC33EF7295D3DC0EEF30B) reported mixed measurement performance in a different, specific population. The latter is a conference abstract, not a standard peer-reviewed journal article. Review applicability and limitations instead of importing a single universal accuracy estimate.
- Review tasks: approve exact edition, target population, missing-data handling, scoring and recommended human follow-up; consider language accessibility and relevant differential assessment. No automated clinical decisions.
- Decision: **HOLD for administration and scoring** pending rights, clinical and technical review.

## 4. PSS-10 — perceived stress

- Candidate source: [Carnegie Mellon University scale information](https://www.cmu.edu/dietrich/psychology/stress-immunity-disease-lab/scales/index.html).
- Rights: the source currently directs permission applications to [Mapi Research Trust ePROVIDE](https://eprovide.mapi-trust.org/). Request and document applicable rights for intended digital use and language before embedding any items. The source describes submitting a permission request as free and nonbinding; this does not establish that a resulting licence is free, granted, or covers the proposed application. No request submitted or cost authorized.
- Candidate local literature: [Nigerian occupational stress research using PSS-10](https://pmc.ncbi.nlm.nih.gov/articles/PMC10817104/). Use in an occupational study is not general-adult clinical validation. Review the local evidence and version applicability.
- Review tasks: confirm the authorized edition, response representation, scoring including any reverse-coded items, missing-data handling and appropriate use. The source expressly distinguishes PSS from a diagnostic instrument and does not define diagnostic cut-offs; do not create clinical thresholds or automated referral rules.
- Decision: **HOLD for administration and scoring**, including the distinct permission-request requirement.

## Common professional review sequence

For each candidate:

1. Clinical lead assigns qualified reviewers and retrieves the authoritative edition and usage terms privately. Document exact source/version/language and rights. Confirm whether the organization is authorized to use it in this specific context.
2. Psychologists and psychiatrists review intended population, clinical limitations, local evidence, missing response rules and human review requirements. Counsellors and mental health nurses review participant instructions, workflow, staffing and escalation. The clinical lead approves or holds the documented instrument-specific specification.
3. Reviewers independently calculate non-patient, version-pinned reference cases covering completion, missing or invalid input, minimum/maximum and boundaries, any required item-specific human review, and rejection of a mismatched version. Do not invent clinical thresholds or treatment guidance.
4. Engineering implements and validates only the exact approved specification in a restricted environment. Do not feed clinical responses or personal information into the public educational AI guide. Models must not calculate questionnaire totals or make unsupervised clinical decisions.
5. Independent clinical, privacy, security and applicable regulatory/ethics reviewers decide whether the proposed supervised pilot may proceed. Confirm consent, authorized participant/professional access, secure retention/deletion, partner acceptance, coverage and stop criteria before any real clinical use.

### Existing app boundary

The public Assessment Centre references these four candidates through an existing external questionnaire pathway. Its actual controller, exact form versions, reproduction rights, data handling and any existing answers were not inspected in this review. The clinical launch must separately assess that pathway and must not copy existing responses or repurpose an external form as the clinical data service without review and authorization.

### Permission request preparation (PSS-10)

An authorized organization representative can use the official request portal to identify the exact PSS-10 edition, country, language, adult supervised health-service context, expected number of participants, delivery medium, reproduction/adaptation needs, and whether the service is fee-bearing or commercial. Ask for written confirmation of applicable digital-use terms and any costs. Do not agree to paid terms without separate owner approval.

## Review register implementation

`server/clinical-lab/candidate-review.mjs` contains metadata only for these four selections. All rights, editions, clinical validation and pilot authorization flags remain false. Offline metadata access can never authorize clinical administration, scoring or model calls. The actual scoring kernel still operates on closed fictional fixtures only. The candidate names are deliberately not accepted by the fixture interface. No public UI, clinical provider settings or deployment have changed.
