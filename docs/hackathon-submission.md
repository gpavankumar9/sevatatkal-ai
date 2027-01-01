# Hackathon submission — SevaTatkal AI

## Scan. Speak. Prepare.

**Category:** Social Good — AWS Amplify your Ideas Competition

**[Watch the public demo (2 min 41 sec, English subtitles)](https://youtu.be/Niabl_6Zv4Q)** · **[Live application](https://preview-3yyb--sevatatkal-ai.amplify.app)** · **[Published Builder Center article](https://builder.aws.com/project/3OFH5BETgj1ZwkX0uEFL94A3tbn/sevatatkal-ai-scan-speak-prepare)** · [README and setup](../README.md#local-setup)

Paperwork should not become a barrier to receiving a service. SevaTatkal AI turns a paper form into a guided conversation with optional document scanning, review and draft generation. The first end-to-end example is the Telangana Income Certificate in India (Telugu or English); the generic conversation demo supports English, Hindi and Telugu. Further forms and regions are future verified integrations.

### Judge quick start

- Use [the Telugu entry](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN) or scan an [application QR code](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters) with your phone. No account required. Use mock data only.
- Select language and consent, then try voice or text. For OCR, select the parent document relationship and **Open sample**; the reference guide is not itself OCR input. Review or correct candidates and confirm the family-head relationship only if applicable.
- Complete remaining questions, review, confirm and download the original-layout unsigned watermarked PDF. Compare review values with the generated draft. The output is not for submission.
- For resilience, deny microphone access or enter an incomplete identifier and try typing. An edit after confirmation invalidates the generated draft.

### Four criteria: claim, proof, and boundary

| Criterion (25% each) | Evidence to inspect | Honest boundary |
| --- | --- | --- |
| Technical innovation and originality | QR-to-form entry; reusable form definitions; multimodal session with local OCR, speech, field provenance, skip logic, deterministic validation, and original-template PDF. Amplify Gen 3 delivers the SPA, OCR language assets and approved blank form. [Architecture](architecture.md), [decisions](architecture-decisions.md), [Gen 3 config](../amplify.jsonc). | Integration is the innovation, not a claim to have invented OCR, speech or QR. No Bedrock, remote OCR or managed application inference in MVP; browser speech may use an external provider. |
| Craft and execution | [Live preview](https://preview-3yyb--sevatatkal-ai.amplify.app), [README setup](../README.md#local-setup), [failure modes](architecture.md#reliability-and-failure-mode-design-submission-snapshot), [release checks and deployment](pr-15-branding-validation.md), [privacy](privacy-and-security.md). | Speech mocks and browser emulation are automated evidence, not physical-device results. CSP absent; independent field-mapping, accessibility and security reviews remain incomplete; not production certified. |
| Usefulness and impact | People who face language, literacy or accessibility barriers can use guided voice or text, optionally reuse reviewed document data, and obtain a draft. The first end-to-end example uses the Telangana income-certificate form. On 1 January 2027, the owner confirmed that both voice and OCR-assisted flows work on a physical mobile device; earlier owner testing produced a successful original-layout PDF. | No measured population-level time savings, adoption, or official approvals. The user still verifies, completes omissions and signs/submits separately outside this demonstration. |
| Creativity and storytelling | The approved demo opens with the blank-paper problem, presents a staff-assisted QR entry, then shows real mobile voice and OCR footage and the original-template PDF. English subtitles/narration make the Telugu journey understandable. | Context scenes are illustrative; the app recordings are real demonstrations with mock data. The app is independent, not a government initiative. |

### Architecture and design rationale

![SevaTatkal AI architecture and citizen journey](assets/sevatatkal-architecture.svg)

Amplify Gen 3 delivers the app, browser OCR language assets and approved blank form from the same HTTPS origin. This solves the cross-origin template download issue without an application server. The reusable session engine combines reviewed OCR candidates, voice and typed input; it validates and asks for missing values rather than guessing.

The MVP deliberately avoids a backend, managed AI API integrations and applicant storage to minimize friction, cost dependencies and document exposure. It is AI-assisted, not generative AI. Browser speech may use an external provider.

### Current MVP versus future AWS architecture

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

These are proposals, not deployed services. Review language accuracy, accessibility, latency, cost, consent, authorization and retention/deletion policies before adoption. Preserve the anonymous/no-storage journey. [Full design rationale](architecture-decisions.md#mvp-architecture-versus-future-product) · [Product roadmap](product-roadmap.md).

### Aha moment and impact

A phone test missed a repeated PIN digit and OCR returned noisy locality text. We learned that confidence matters more than automation: show the microphone state, speak corrective guidance, let users edit OCR suggestions and retain a text fallback. The next step is to measure completion time and correction effort with consenting users rather than assume a saving. Potential extensions include bank account opening, withdrawal slips, other government forms and regional languages across countries.

### Evidence for submission

- [Release and device evidence](pr-15-branding-validation.md): 221 unit tests (including 58 source-located tests), 89 E2E passes plus a separately passed hosted case, three OCR evaluations, six local and six remote smoke checks, HTTPS, PDF checksum and deployed QR-to-PDF verification. Mocked speech and emulation are distinct from physical testing. On 1 January 2027 the owner confirmed both mobile voice and OCR-assisted MVP flows; an earlier mobile test generated an original-layout PDF.
- [Amplify skill evidence](amplify-skill-evidence.md) · [Failure handling](architecture.md#reliability-and-failure-mode-design-submission-snapshot) · [Local setup](../README.md#local-setup) · [Deployment guide](deployment.md).
- [Cost analysis](cost-analysis.md): the owner's billing review showed USD 0.00 reported Amplify charges through 30 December 2026 (estimated, not a final invoice or total AWS account cost); future charges depend on usage and allowances.
- The approved video was published 31 December 2026 with public visibility and English captions observed in YouTube Studio. Its description begins with `#AWSAmplifyCompetition`, its duration is 2:41, and its closing card and narration script name the competition. Real app recordings use mock data; illustrative scenes and AI narration are disclosed. Automated checks do not independently establish reuse rights.

### Remaining production-readiness checks

This is a working independent prototype, not a government-endorsed service. Repeated-digit speech and OCR latency remain limitations; field mapping and placement, representative mobile/browser coverage, security (including CSP), and accessibility need broader independent review. No government submission or automatic WhatsApp integration is implemented. Do not add production services during the MVP freeze.

### Published submission and judging checklist

Keep the published article, video, source and live preview publicly discoverable and consistent. Retain the [competition rules](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules) and [publishing guide](https://builder.aws.com/content/3JVlS5EVmqlZEcNMWMNeJhln9Sp/introducing-hackathons-on-aws-builder-center). Do not publish actual applicant details, unapproved PDFs, raw voice recordings, credentials or billing identifiers.

For historical checks, detailed acceptance steps and test-discovery chronology, see the [pre-streamlining submission evidence snapshot](https://github.com/gpavankumar9/sevatatkal-ai/blob/abc95ff0a342ba38d4350ddf6ffc3b75a97007f5/docs/hackathon-submission.md) and [development archive](archive/README.md).
