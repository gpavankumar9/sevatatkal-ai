# Architecture decisions

The reusable form/session design separates conversation language, document language and service-specific field definitions. The first service-specific implementation is the Telangana Income Certificate; the generic conversation demo supports English, Hindi and Telugu. Additional forms and languages require validated configuration and mappings.

## Current MVP decisions

- **Static hosting rather than unnecessary managed inference:** Amplify Gen 3 serves the SPA and same-origin OCR assets over HTTPS. No application backend or applicant database is required. Browser speech may use its own provider.
- **Verified source and local rendering:** the approved hosted build stages one checksum-verified blank source. Missing or wrong assets fail closed with retry; default mode can generate a distinct answer copy. User confirmation, watermark and protected signature boundaries remain mandatory.
- **QR as navigation only:** allowlisted routes and language parameters; no identity or submission integration.
- **Two-sided card OCR (first service-specific example):** separate front/back capture, bounded retries, explicit family-head relationship confirmation, untrusted candidate review and no inferred missing digits.

### Rationale and trade-offs

The MVP uses the simplest architecture that exercises the complete citizen journey while keeping the core form/session pattern reusable. Browser speech recognition/synthesis and Tesseract provide recognition capabilities; deterministic field rules and human confirmation handle correctness. Amplify Gen 3 provides HTTPS delivery of the SPA and its approved assets. This is AI-assisted, not generative AI. No Amazon Polly, Transcribe, Textract or Bedrock integration is deployed. Avoiding extra managed services reduces application infrastructure, metered API dependencies and the need to transfer supporting documents, but does not guarantee offline speech or perfectly accurate recognition.

For a future pilot, evaluate managed speech or OCR services against supported languages, accuracy benchmarks, consent/data-handling requirements, latency and operating costs. Consider optional phone/OTP authentication (for example, evaluate Amazon Cognito), per-user session metadata and draft storage (for example, DynamoDB and S3), subject to threat modeling and authorization, encryption, deletion/retention, accessibility, SMS abuse and cost controls. Keep anonymous/no-storage mode available. These are candidate designs, not deployed AWS resources or validated service choices.

### MVP architecture versus future product

| Capability | Current MVP | Potential future architecture |
| --- | --- | --- |
| Authentication | No login | Optional mobile OTP; evaluate Amazon Cognito |
| Application backend | No application API or backend | Authenticated API and AWS Lambda, if needed for saved drafts |
| Session storage | Temporary browser memory | Amazon DynamoDB for consent-based saved sessions |
| PDF storage | Local download | Private Amazon S3 with per-user access controls |
| Speech recognition | Browser speech recognition | Amazon Transcribe, where language support and accuracy justify it |
| Voice generation | Browser speech synthesis | Amazon Polly, where suitable |
| Document extraction | Browser-local Tesseract OCR | Amazon Textract for supported documents and languages |
| Conversational intelligence | Deterministic, rule-based guidance | Amazon Bedrock where additional reasoning adds measurable value |
| Hosting | AWS Amplify Gen 3 | AWS Amplify Gen 3 |

These are proposed service choices, not deployed integrations. Any saved-session option would require explicit consent, per-user authorization, retention/deletion controls and security review. Evaluate language coverage, accuracy, accessibility, latency, privacy and cost before adding managed AI. The anonymous, no-storage journey remains a product design goal.

Our objective is not to use as many AWS services as possible, but to use the right services at the right stage of product development.

<details>
<summary>Historical design decisions (increments 1C and 2A)</summary>

These decisions record the design at those earlier stages, not present-day feature availability. Later delivery is described in [architecture](architecture.md) and [latest validation](pr-15-branding-validation.md).

## Accepted for Increment 1C

- **One configuration-driven session engine:** language and form differences belong in configuration and localized copy, not duplicated workflows.
- **Separate interface and document languages:** a user's conversation choice never changes the source/output document language.
- **Draft values with provenance:** voice, manual text, OCR suggestion and calculated values have explicit source types. At Increment 1C, OCR was not implemented.
- **Candidate proposals do not overwrite:** trusted components may propose typed candidates; conflicts remain visible until explicitly resolved.
- **Question selection follows applicability:** prepopulated valid fields are skipped; protected/calculated fields are not asked; conditional questions require configured conditions.
- **Single final review and confirmation:** public demo confirmation is not a legal signature or government submission. Any later edit invalidates confirmation and the generated-PDF snapshot.
- **Separate speech adapters:** recognition and synthesis capabilities are checked independently; final-only recognition, stale-event guards, cancellation and text fallback are required.
- **Transient session lifecycle:** applicant values stay in memory and clear on refresh/reset; there is no persistence, upload or applicant analytics.
- **Real-form routes are gated:** source/meaning/mapping/output review must be complete before public guided completion. Telangana coordinates are preserved but remain developer-test-only.
- **No infrastructure or paid services:** no AWS resources, OCR/QR integrations or paid dependencies are introduced in this increment.

## Accepted for Increment 2A

- **Browser-local OCR diagnostics:** Tesseract.js runs in a Web Worker with same-origin worker, WASM and language data. At 2A delivery, output remained in the lab; Increment 2B adds review-gated proposals to the fictional demo only.
- **Optional synthetic-only document input:** JPEG/PNG are accepted up to 10 MB, with encoded-dimension preflight when available, a 24-million decoded-pixel default ceiling, user-controlled crop and rotation, and no PDF/arbitrary-file support.
- **No persistence or upload:** Tesseract caching is disabled, OCR language assets are loaded only for selected languages, and files/results remain transient. Clear/navigation revokes object URLs and disposes workers.
- **OCR output is advisory:** engine confidence is not a probability; text remains editable and requires human verification. Increment 2B preserves explicit bulk review and does not enable real-form mappings.

</details>
