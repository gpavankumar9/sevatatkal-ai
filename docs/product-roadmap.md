# SevaTatkal AI Product Roadmap

## Product direction

- **Category:** Social Good
- **Tagline:** Scan. Speak. Apply.
- **Mission:** Simplifying paperwork. Empowering every citizen.
- **Positioning:** Accessible public services through QR, voice and document intelligence.

This is a directional roadmap, not a delivery commitment. SevaTatkal AI is independent and unaffiliated with government. It does not determine eligibility, submit government applications, or promise faster approval.

## Delivered increment: 2A

The public flow remains a fictional sample, supported in English, Telugu and Hindi, with one shared configuration-driven session engine. The developer-only Document Intelligence Lab adds same-origin browser OCR for English, Hindi and Telugu using fictional fixtures. OCR text remains editable and isolated from public session fields. The three real form entries remain gated; their availability is not a claim that the associated forms are verified.

Increment 2A.1 corrected a fixture-order mismatch in the earlier smoke test and evaluated the real local OCR engine on fixture-paired synthetic documents. The recorded full-page configurations reached 6/6 exact fields on the English, Hindi, Telugu and held-out examples, 4/4 on the address proof and 5/5 on the low-quality English sample; character similarity ranged from 98.1% to 100%. These clean generated fixtures do not establish performance on photographed or real documents. OCR remains diagnostic-only, candidate values are not connected to public sessions, and uncertain results still require human review. QR is not implemented. No AWS resources or paid services were added.

## Planned increments

### 2B — OCR field extraction and session integration

- Convert extraction output into typed candidate values with provenance and confidence.
- Keep suggestions separate from user-confirmed drafts; surface ambiguity for human review.
- Expand held-out, photographic and manually reviewed Indic-script evaluation before considering candidate mapping; synthetic fixture scores alone are insufficient.
- Address duplicate candidate IDs, stale OCR operations, cancellation/reset, conflicting values, confidence policy and preservation of user-confirmed values.
- Define privacy, retention, error handling and validation before integrating a provider.

### 2C — QR entry and verified Telangana workflow

- Treat QR content as untrusted navigation input; never use it to authenticate an applicant or silently submit data.
- Complete source, field semantics, mapping, user review and Telugu rendering verification before enabling any Telangana application flow.
- A QR route is not evidence that a government workflow is verified or affiliated.

### 3 — Bihar and Massachusetts expansion

- Review current official sources and jurisdiction-specific requirements before enabling either form.
- Verify translations, mappings, output rendering and accessibility independently.
- Do not infer eligibility or claim expedited approval.

### 4 — Impact measurement and accessibility

- Define privacy-preserving, consent-based impact measures and an accessibility research plan.
- Avoid collecting applicant data for analytics; document data minimization and retention before any measurement.

### 5 — AWS Amplify deployment and project submission

- Evaluate AWS Amplify hosting only after a separate architecture, privacy, security and cost review.
- Prepare an application/project submission package if requested by the program; this does not mean submission to a government portal.
- No AWS resources are created by this roadmap.

## Release gates

- Do not store real applicant documents or sensitive identity records in source control, fixtures or diagnostics.
- Do not promote developer-test PDF coordinates to public/production mappings without independent verification.
- Do not advertise a feature as available until it is implemented, accessible and tested.
- Do not create AWS resources, introduce paid services, or connect to a government portal without explicit separate approval.
