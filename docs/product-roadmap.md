# SevaTatkal AI Product Roadmap

## Product direction

- **Category:** Social Good
- **Tagline:** Scan. Speak. Prepare.
- **Mission:** Simplifying paperwork. Empowering every citizen.
- **Positioning:** Accessible public services through QR, voice and document intelligence.

This is a directional roadmap, not a delivery commitment. SevaTatkal AI is independent and unaffiliated with government. It does not determine eligibility, submit government applications, or promise faster approval.

## Delivered increment: 2A

At 2A delivery, the public flow was a fictional sample, supported in English, Telugu and Hindi, with one shared configuration-driven session engine. The developer-only Document Intelligence Lab added same-origin browser OCR for English, Hindi and Telugu using fictional fixtures. Increment 2B extends this work with the review-gated public demo integration described below. The three real form entries remain gated; their availability is not a claim that the associated forms are verified.

Increment 2A.1 corrected a fixture-order mismatch in the earlier smoke test and evaluated the real local OCR engine on fixture-paired synthetic documents. The recorded full-page configurations reached 6/6 exact fields on the English, Hindi, Telugu and held-out examples, 4/4 on the address proof and 5/5 on the low-quality English sample; character similarity ranged from 98.1% to 100%. These clean generated fixtures do not establish performance on photographed or real documents. At 2A delivery, OCR was diagnostic-only; the next increment added explicit human review before session use. QR service access and posters were subsequently delivered in 2C.1. No AWS resources or paid services were added.

## Delivered increment: 2B

- Added optional document scan/upload to the fictional public demo alongside voice and text. OCR supports English, Hindi and Telugu and runs with same-origin Tesseract assets.
- Maps only explicitly configured supported fields, preserves source provenance, displays conflicts and invalid values, and requires one explicit bulk review before adding selected values to the session.
- Adds cancellation/stale-run protection, validation and image prechecks; preserves existing answers unless the user approves replacement. Accepted fields are skipped during the remaining conversation.
- Hardens read-only calculated income handling, overflow rejection, reconciliation-gated confirmation and bounded spoken-number handling.
- Real government application flows remain gated; this increment does not implement QR, portal submission, AWS resources or a production OCR service.

## Current preview and next checks

The Telangana demo now supports QR entry, reviewed document suggestions, spoken or typed questions, income reconciliation and a watermarked original-form draft. [Increment 5B](submission-5b.md) simplifies the conversation and mobile layout. Verify real-device playback, OCR, printed alignment and unresolved field ownership before any broader rollout.

## Milestones and planned work

### Delivered increment: 2C.1 QR service access

- Added allowlisted service entry URLs and local QR poster generation for the fictional demo and the three registered information-only government pages.
- Entry URLs accept only a registered service ID and supported language; posters include a visible destination and independent-prototype disclaimer.
- Added future date-of-birth rejection, optional date/age consistency, read-only age derivation in the fictional template, and unique OCR-field/question-avoidance metrics.
- Government guided workflows remain unavailable. QR routes are not evidence of verification or government affiliation.

### Remaining 2C readiness gates

- Treat QR content as untrusted navigation input; never use it to authenticate an applicant or silently submit data.
- Complete source, field semantics, mapping, user review and Telugu rendering verification before enabling any Telangana application flow.
- Do not begin a later increment or enable a government application based solely on QR entry being complete.

### Increment 2C.2 — gated Telangana development workflow

- Added `/dev/telangana-demo`, a consent-gated fictional evaluation route that reuses the shared OCR capture/review, application session engine, voice/text interaction, income reconciliation and consolidated final review.
- Added explicit English/Telugu conversation and income-in-words reconciliation. Unsupported wording or a mismatch blocks confirmation; the system does not translate or transliterate names or addresses.
- Added local original-source verification and calibration-only output in `/dev/readiness`. All 21 existing coordinate proposals remain unchanged and pending independent review; actual government-PDF filling and public QR activation remain disabled.
- Remaining human gates: exact Telugu transcription and interpretation, opening-name roles, multiline ward/village region, ration-card and other-income semantics, income-total location/formula, required/conditional fields, declaration/signature boundaries and Telugu PDF output review.
- This increment is not a public Telangana service, does not submit an application and does not authorize government workflow activation. See `docs/increment-2c2-validation.md` and the Telangana reviewer checklist.

### Increment 2C.2.2 — speech, input and fictional-output stabilization

- Preserve original voice transcripts while normalizing supported English, Hindi and Telugu amounts, DMY/MDY dates, and six-digit spoken PIN values. Ambiguous values remain editable clarification requests; invalid voice answers do not trigger automatic retry loops.
- Derive income-in-words suggestions only for explicitly supported values, keep suggestions editable, and preserve manual phrases when the numeric amount changes. Positive-income conditions avoid asking for business or wage descriptions when the amount is zero.
- Replace the post-confirmation Telangana calibration panel with a synthetic fictional summary PDF. It does not load or fill the government PDF; source validation and calibration remain developer-only in `/dev/readiness`.
- Improve PDF text fitting and aggregate mapping/validation preflight errors. Coordinates and availability gates are unchanged.
- Manual Edge and Chrome speech, assistive-technology, and PDF print checks remain owner tasks. Automated voice tests use mocks and do not establish device behavior.

### 3 — Bihar and Massachusetts expansion

- Review current official sources and jurisdiction-specific requirements before enabling either form.
- Verify translations, mappings, output rendering and accessibility independently.
- Do not infer eligibility or claim expedited approval.

### 4 — Impact measurement and accessibility

- Define privacy-preserving, consent-based impact measures and an accessibility research plan.
- Avoid collecting applicant data for analytics; document data minimization and retention before any measurement.

### 5 — AWS Amplify deployment and project submission

- The existing Amplify Gen 3 preview hosts the demo. Capture the tested commit, deployment ID, HTTPS results and actual Amplify skill use for the submission.
- Prepare an application/project submission package if requested by the program; this does not mean submission to a government portal.
- No AWS resources are created by this roadmap.

## Release gates

- Do not store real applicant documents or sensitive identity records in source control, fixtures or diagnostics.
- Do not promote developer-test PDF coordinates to public/production mappings without independent verification.
- Do not advertise a feature as available until it is implemented, accessible and tested.
- Do not create AWS resources, introduce paid services, or connect to a government portal without explicit separate approval.
