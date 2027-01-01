# SevaTatkal AI

**Scan. Speak. Prepare.**  
Making paper-based applications accessible through multilingual voice and document intelligence.

Imagine an older woman at a service counter who knows every answer but struggles to fill a blank form. Language, literacy and accessibility barriers can make paperwork difficult anywhere. SevaTatkal AI turns that form into a guided conversation, with optional document scanning and a reviewable PDF.

**[Try the live app](https://preview-3yyb--sevatatkal-ai.amplify.app)** · **[Watch the demo (2 min 41 sec, English subtitles)](https://youtu.be/Niabl_6Zv4Q)** · **[AWS Builder Center article](https://builder.aws.com/project/3OFH5BETgj1ZwkX0uEFL94A3tbn/sevatatkal-ai-scan-speak-prepare)**

[Judge walkthrough](docs/hackathon-submission.md) · [All documentation](docs/README.md)

## Try it in a few minutes

No account or real identity document needed. **Use mock information only.** The first end-to-end example is the Telangana Income Certificate in India.

1. On the homepage, choose **Start an application → Telangana Income Certificate → Start Telangana demo**. Alternatively [open the Telugu demo](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN) or scan an [application QR code](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters) with your phone camera.
2. Select Telugu or English, acknowledge the demo notice and choose voice, text or document scan.
3. For OCR, select the parent document relationship and use **Open sample** to load the built-in practice card. Extract, correct or exclude candidates, and confirm the family-head relationship only if applicable. The front/back reference guide shows the supported layout.
4. Answer remaining questions by voice or typing. The microphone indicator shows when to speak; correction prompts and text fallback help if recognition fails.
5. Review and confirm your answers, then download the unsigned, watermarked draft using the approved original form layout. No blank-file upload is needed in the hosted preview.

This is an independent prototype, not an official service, eligibility decision or government submission. Do not enter sensitive personal information or submit the demonstration PDF.

## What is different?

- A QR code connects a physical service counter to a guided digital form without an app installation.
- Voice, text and optional document OCR feed one reusable form session. Accepted fields are reused instead of asking the same questions again.
- Deterministic validation and human confirmation prevent uncertain OCR or speech values from silently becoming confirmed answers; the system never invents missing digits.

## How it works

![SevaTatkal AI architecture: Amplify hosting, browser-local processing, voice or OCR input, review and PDF download](docs/assets/sevatatkal-architecture.svg)

AWS Amplify Gen 3 serves the React/TypeScript app, OCR language assets and approved blank form over HTTPS. In the browser, speech or typed answers and reviewed Tesseract OCR candidates converge in a configuration-driven form engine that asks only missing questions, validates values and renders a draft locally.

[Detailed architecture and workflow](docs/architecture.md) · [Failure handling](docs/architecture.md#reliability-and-failure-mode-design-submission-snapshot)

## Why a lightweight AI architecture?

The MVP tests the citizen experience first. Browser speech, local OCR and deterministic rules provide an AI-assisted workflow without an application backend, applicant database or metered managed AI API integrations. This reduces operational complexity and document exposure. Browser speech may still use an external provider. This is not a generative-AI or autonomous-agent product.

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

Future services are proposals, not deployed integrations. Optional account-based saving requires consent, per-user authorization, retention/deletion controls and security review. Evaluate language coverage, accuracy, latency, accessibility and cost before adoption; preserve anonymous access. See [architecture decisions](docs/architecture-decisions.md#mvp-architecture-versus-future-product) and [cost analysis](docs/cost-analysis.md).

## Scope and languages

The generic demonstration supports English, Hindi and Telugu conversation. The Telangana workflow supports Telugu and English, with a Telugu source form; the generic demo output is English. Bihar pension and Massachusetts SNAP registry entries are information-only, not completed guided workflows.

The same approach could extend to other public services, bank account opening, withdrawal slips and paper-based workflows across languages and countries. Each extension requires verified forms, mappings, localization and domain-specific review. See the [product roadmap](docs/product-roadmap.md).

## Evidence and known limits

- Recorded release checks: **221 unit tests, 89 browser E2E passes plus one hosted-only pass, three OCR evaluations, six local and six deployed smoke tests**, and HTTPS and original-PDF verification. Automated speech uses mocks.
- On 1 January 2027, the owner confirmed both voice and OCR-assisted flows on a physical phone. An earlier mobile trial generated the original-layout PDF. This is not representative device coverage or a measured time-saving study.
- Repeated spoken digits and OCR speed/accuracy remain limitations. Independent field mapping, accessibility and security review (including CSP hardening) remain necessary before real-world use.

[Test and device evidence](docs/pr-15-branding-validation.md) · [Four judging criteria and walkthrough](docs/hackathon-submission.md)

## Reliability and privacy

Supporting images are processed locally, not uploaded to an OCR service. Answers remain in browser memory and clear on reset/refresh; downloaded PDFs can remain on the device. Browser speech recognition may use an external provider. Users can reject OCR candidates, edit answers and regenerate drafts; missing or altered hosted PDF assets trigger retry rather than an unverified output. [Privacy and security](docs/privacy-and-security.md).

## Local setup

Requires Node.js 22.12+ and npm. Clone this repository and run:

```sh
npm ci
npm run dev
```

Open the Vite URL. No AWS credentials are needed for the ordinary local demo.

```sh
npx playwright install chromium
npm run lint
npm test
npm run build
npm run test:e2e
npm run evaluate:ocr
npm run test:e2e:production
```

The unit command includes both standard and source-located tests. OCR evaluation can take several minutes. The ordinary clean checkout excludes the permission-gated blank PDF; source-dependent tests skip and the strict PDF verifier fails if it is absent. The local demo can produce a distinct watermarked answer copy. Install Playwright system dependencies on Linux if needed. For the hosted original-template build and verified source requirements, follow the [deployment guide](docs/deployment.md). Do not commit government PDFs.

## Repository guide

### Code-reading guide

| Start here | Code |
| --- | --- |
| Entry, routes and screens | [main.tsx](src/main.tsx), [App.tsx](src/App.tsx), [components](src/components/) |
| Voice, scan and QR | [speech](src/speech/), [OCR](src/ocr/), [QR](src/qr/) |
| Form definitions and session | [templates](src/templates/), [application-session.ts](src/engine/application-session.ts) |
| Draft output and hosting | [PDF](src/pdf/), [Amplify configuration](amplify.jsonc) |
| Verification | [unit](tests/unit/), [E2E](tests/e2e/), [OCR evaluation](tests/ocr-evaluation/), [production smoke](tests/production-e2e/) |

[Documentation index](docs/README.md) · [Development archive](docs/archive/README.md)

## License and assets

Source code: [MIT](LICENSE). Noto fonts retain their [SIL Open Font License notices](public/fonts/). The blank form is permission-gated and not tracked in Git. The redacted ration-card guide and mock practice images are for demonstration only; the homepage photograph is attributed in the UI.
