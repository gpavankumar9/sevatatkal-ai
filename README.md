# SevaTatkal AI

**Scan. Speak. Prepare.**  
Simplifying paperwork. Empowering every citizen.

An independent Social Good prototype for accessible, multilingual form preparation. Imagine an older woman at a service centre who knows the answers but finds a blank application form difficult to complete. Language, literacy and accessibility barriers can make paperwork challenging anywhere. With SevaTatkal AI, she scans an application QR code, answers guided questions in a familiar language, optionally scans a supporting document, reviews the answers and downloads a draft.

The approach is not tied to one region, language or form. Our first end-to-end service example is the Telangana Income Certificate in India, with Telugu or English conversation, optional ration-card OCR and an original-layout draft. The generic conversation demo supports English, Hindi and Telugu.

**[Try the live Amplify preview](https://preview-3yyb--sevatatkal-ai.amplify.app)** · **[Try the first implementation (Telugu)](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN)** · **[Application QR Codes](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters)**

**[Published AWS Builder Center project and article](https://builder.aws.com/project/3OFH5BETgj1ZwkX0uEFL94A3tbn/sevatatkal-ai-scan-speak-prepare)** · **[Watch the public hackathon demo (2 min 41 sec, English subtitles)](https://youtu.be/Niabl_6Zv4Q)**

[Judge walkthrough and submission documentation](docs/hackathon-submission.md) · [Architecture and failure modes](docs/architecture.md) · [Latest validation and deployment](docs/pr-15-branding-validation.md) · [Documentation](docs/README.md)

## Try it in a few minutes

1. From the homepage choose **Start an application → Telangana Income Certificate → Start Telangana demo**. Alternatively open the Telugu demo link above, or choose **Application QR Codes** and scan the QR with your phone (or start directly). **How it works** and **Help** explain the same journey and recovery options.
2. Choose the language and accept the demo-data notice. Use invented information only.
3. Choose voice or text, or scan a supporting document. For OCR, open the built-in sample ration card (both sides), identify it as the parent-associated document, extract and review candidates. No real identity document is needed.
4. Accept only correct values, confirm the family-head relationship if applicable, then answer the remaining questions. Typing works if microphone access or the browser's speech service is unavailable.
5. Review and confirm. Generate and download the unsigned, watermarked draft. The deployed preview uses the approved original blank Telangana application template; no blank-file upload is required.

The live journey is a demonstration, not a government submission, eligibility decision or government-endorsed service. The built-in samples use mock values. The system does not detect real identity documents automatically. Do not enter sensitive personal information or submit the watermarked output.

## What is different?

- QR entry at the point of service, not a separate app installation or an account.
- One shared form session for voice, text and optional document OCR. Reviewed document values skip answered questions; missing or conflicting values remain for the citizen to answer.
- Browser-local OCR, explicit document-owner and value confirmation, deterministic validation, and local PDF rendering. The first service-specific implementation also demonstrates income reconciliation and a checksum-verified template.
- Resilient speech recovery: visual microphone state, bounded retries, spoken corrective guidance, manual correction without abandoning voice, and no guessed missing digits.
- AWS Amplify Gen 3 serves the SPA, same-origin OCR assets and approved blank template over HTTPS. No application backend, applicant database or cloud OCR/inference service is required. Browser speech may use an external provider.

## Why a lightweight AI architecture?

SevaTatkal AI is an AI-assisted workflow, not a generative-AI or autonomous-agent product. Browser speech recognition and synthesis, Tesseract OCR and deterministic form rules are sufficient to test the core accessibility idea. Amplify Gen 3 hosts the static application and verified assets; Amazon Polly, Transcribe, Textract and Bedrock are not integrated. This deliberately limits infrastructure, metered API dependencies and applicant-data exposure, while retaining manual fallback. Browser speech may still use an external provider, and OCR/speech accuracy depends on the device and language.

An optional mobile-number/OTP account, saved sessions and secure access to generated drafts are future product possibilities, not MVP features. The anonymous path should remain available. Managed speech, document AI and backend services would be evaluated against language accuracy, privacy, accessibility and cost before adoption. See [architecture decisions](docs/architecture-decisions.md) and [roadmap](docs/product-roadmap.md).

### Current MVP versus future AWS architecture

The MVP deliberately validates the citizen journey before adding infrastructure: no account or application backend is required, supporting images are processed locally, and the draft is downloaded to the device. This minimizes onboarding friction, application API costs and applicant-data exposure. Browser speech may still use an external provider.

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

[Detailed architecture decisions](docs/architecture-decisions.md#mvp-architecture-versus-future-product). Our objective is not to use as many AWS services as possible, but to use the right services at the right stage of product development.

## Scope and languages

The generic demonstration supports English, Hindi and Telugu conversation. The Telangana Income Certificate (Telugu/English conversation) is the first implemented service-specific preview; the Bihar Social Security Pension and Massachusetts SNAP for Seniors registry entries are information-only/coming soon. Do not interpret these as three complete government-form workflows. Conversation language and document language are distinct; the Telangana source is Telugu, and the generic demo output is English.

The goal is to extend the configuration-driven approach to other public services, bank account opening, withdrawal forms and other paper-based workflows across languages and countries. Each extension needs verified templates, field mappings, localized questions, speech support and domain-specific reviews. Those are future possibilities, not delivered integrations.

## Local setup

Prerequisites: Node.js 22.12+ and npm. From a clone of this repository:

```sh
npm ci
npm run dev
```

Open the URL printed by Vite. No AWS credentials are needed to run the ordinary local demo. For browser test setup and validation:

```sh
npx playwright install chromium
npm run lint
npm test
npm run build
npm run test:e2e
npm run evaluate:ocr
npm run test:e2e:production
```

On Linux, install Playwright system dependencies if needed. OCR evaluation is opt-in and can take several minutes. Original-source-dependent E2E cases are skipped in a clean checkout without the ignored blank form; the hosted-only case requires an approved hosted build. The strict local PDF verifier is not part of the ordinary clean-clone suite: it fails with `ENOENT` if `local-forms/IncomeGeneralApplicationForm.pdf` is absent. Run the optional PDF inspection and verification only after obtaining the source as described in the [deployment guide](docs/deployment.md). Skipped or unavailable source checks do not establish PDF verification. The standard unit command discovers both `tests/unit/**/*.test.ts` and `src/**/*.test.ts`.

The ordinary local build excludes the approved blank government PDF. Without a verified source it can generate a clearly distinct, watermarked answer copy. To reproduce the hosted original-template mode, follow [approved-template release instructions](docs/deployment.md); explicit reuse approval and the matching local source are required. Hosted mode fails closed with a retry rather than silently switching formats. Do not commit government PDFs.

## Repository guide

| Area | Purpose |
| --- | --- |
| `src/engine/` | Configured session, value normalization, question selection and validation |
| `src/ocr/` | Browser OCR, image preparation, ration-card extraction and candidate mapping |
| `src/pdf/` | Verified source and local draft rendering |
| `tests/` | Unit, browser, production smoke and OCR evaluation |
| `docs/` | Current implementation guides and release evidence; historical records indexed separately |
| `amplify.jsonc` | Gen 3 static build/output and SPA fallback |

`/apply/demo` is the general demo; `/telangana-income-certificate-demo` the dedicated preview; `/service-posters` the Application QR Codes page; `/forms` the service registry and working Telangana demo entry; `/help` the localized help and troubleshooting guide. Developer diagnostics are separate and disabled in hosted builds.

### Code-reading guide

Follow one citizen journey through the code:

| Order | Code | What to look for |
| --- | --- | --- |
| 1 | [src/main.tsx](src/main.tsx) · [src/App.tsx](src/App.tsx) | Browser entry point, app composition and routes |
| 2 | [src/components/](src/components/) | Shared UI and service-specific screens |
| 3 | [src/speech/](src/speech/) | Browser speech input, playback and recovery |
| 4 | [src/ocr/](src/ocr/) | Browser OCR, image preparation, extraction and reviewed candidates |
| 5 | [src/qr/](src/qr/) | Service registry, QR posters and entry links |
| 6 | [src/templates/](src/templates/) | Form templates and demo registry |
| 7 | [src/engine/application-session.ts](src/engine/application-session.ts) | Session state, question selection, review and validation |
| 8 | [src/pdf/](src/pdf/) | Verified template handling and local draft generation |
| 9 | [tests/unit/](tests/unit/), [tests/e2e/](tests/e2e/), [tests/ocr-evaluation/](tests/ocr-evaluation/) and [tests/production-e2e/](tests/production-e2e/) | Unit, browser journey, OCR and production smoke coverage; `npm test` also discovers `src/**/*.test.ts` |

## Reliability and privacy

Answers and OCR candidates stay in the transient application session. Images are processed using a same-origin browser worker, not uploaded to an OCR service. Browser speech recognition can use an external provider. Reset/refresh clears session state; a downloaded PDF can remain on the device. QR links contain only allowlisted service/language parameters. The application does not store applicant data in a backend or analytics service.

A rejected or unread OCR value is not a confirmed answer. A late callback cannot replace the current session. Edits invalidate the generated draft. Missing or altered hosted PDF assets are rejected. See the [failure-mode matrix](docs/architecture.md#reliability-and-failure-mode-design-submission-snapshot).

## Evidence and known limits

The latest documented application release is PR #15 / `bd9fc72`, preview deployment `c2dlgih6af` (1 January 2027). [Validation and deployment evidence](docs/pr-15-branding-validation.md): 221 unit tests (including 58 source-located tests), 89 ordinary E2E passes plus one separately passed hosted test, 3 OCR evaluations, 6 local and 6 deployed smoke tests, a deployed Telugu QR-to-PDF check, and HTTPS and original-PDF SHA verification. [Earlier voice/OCR release evidence](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-5h-place-ocr-final-acceptance.md) records 163 standard and 58 source-located unit tests separately. Automated speech uses mocks; these counts are not physical-device success rates. On 1 January 2027, the owner confirmed that both voice and OCR-assisted flows work on a physical mobile device. This owner-reported confirmation covers those MVP flows only, not representative device coverage or production readiness. Repeated spoken digits can still be dropped by device recognition; explicit repeat-count phrasing or typing is available. OCR latency and accuracy vary by device. CSP was absent, and template placements, accessibility and field semantics still require review before any real-world launch. No government submission or production deployment.

[Architecture decisions](docs/architecture-decisions.md) · [Cost analysis](docs/cost-analysis.md) · [Roadmap](docs/product-roadmap.md) · [Privacy and security](docs/privacy-and-security.md) · [Development archive](docs/archive/README.md)

## License and assets

Source code is licensed under [MIT](LICENSE). Bundled Noto fonts retain their SIL Open Font License notices in [public/fonts/](public/fonts/). The form source is separately permission-gated; its blank PDF is not tracked in Git. The mock ration-card guide and built-in practice images are for demonstration, not identity verification. The homepage photograph is attributed in the UI. See [privacy and security](docs/privacy-and-security.md) for the data-handling boundary.
