# Hackathon submission — SevaTatkal AI

## Scan. Speak. Prepare.

**Category:** Social Good  
**Live preview:** [SevaTatkal AI](https://preview-3yyb--sevatatkal-ai.amplify.app)  
**Published Builder Center project and article:** [SevaTatkal AI — Scan. Speak. Prepare.](https://builder.aws.com/project/3OFH5BETgj1ZwkX0uEFL94A3tbn/sevatatkal-ai-scan-speak-prepare)  
**Source:** [GitHub](https://github.com/gpavankumar9/sevatatkal-ai)  
**Demo video:** [Watch the public demo (2 min 41 sec, English subtitles)](https://youtu.be/Niabl_6Zv4Q)  
**Fastest entry (first implementation):** [Telugu income certificate preview](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN)

SevaTatkal AI addresses the broader challenge of accessible form preparation across languages and regions. The walkthrough below uses the first end-to-end service implementation in Telangana, India, as a concrete example rather than a limit on the product vision.

### Judge quick start

- **No account or actual identity document required.** Use mock data only. On a phone, open [Application QR Codes](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters), choose the active Telangana preview and scan the QR, or use the direct entry above.
- Choose Telugu (or English), continue through the demo notice, then select voice, text or document scan. Text is a first-class alternative if speech is unavailable.
- For the OCR path, use **Open sample** on the scan screen: it loads the built-in practice document for OCR. The front/back reference guide shows the supported layout but is not itself an OCR input. Select the parent document relationship to enable the appropriate mappings. Extract, edit/exclude incorrect readings, confirm the family-head relationship only if appropriate, then confirm and continue.
- The remaining questions use the selected language. Confirm answers and generate the original-layout, watermarked, unsigned PDF. Compare the review values to the generated draft. There is no manual upload of a blank form in the deployed hosted mode. The output is not for government submission.
- Try denying microphone access or entering an incomplete identifier; recovery should retain the question and allow typing. Try editing after review; the old generated draft becomes invalid.

### Four criteria: claim, proof, and boundary

| Criterion (25% each) | Evidence to inspect | Honest boundary |
| --- | --- | --- |
| Technical innovation and originality | QR-to-form entry; reusable form definitions; multimodal session with local OCR, speech, field provenance, skip logic, deterministic validation, and original-template PDF. Amplify Gen 3 delivers the SPA, OCR language assets and approved blank form. [Architecture](architecture.md), [decisions](architecture-decisions.md), [Gen 3 config](../amplify.jsonc). | Integration is the innovation, not a claim to have invented OCR, speech or QR. No Bedrock, remote OCR or cloud inference in MVP. |
| Craft and execution | [Live preview](https://preview-3yyb--sevatatkal-ai.amplify.app), [README setup](../README.md#local-setup), [failure modes](architecture.md#reliability-and-failure-mode-design-submission-snapshot), [latest regression and deployment](pr-15-branding-validation.md), [privacy](privacy-and-security.md). | Speech mocks and browser emulation are automated evidence, not physical-device results. CSP absent; independent field-mapping, accessibility and security reviews remain incomplete; not production certified. |
| Usefulness and impact | People who face language, literacy or accessibility barriers can use guided voice or text, optionally reuse reviewed document data, and obtain a draft. The first end-to-end example uses the Telangana income-certificate form. On 1 January 2027, the owner confirmed that both voice and OCR-assisted flows work on a physical mobile device; earlier owner testing produced a successful original-layout PDF. | No measured population-level time savings, adoption, or official approvals. The user still verifies, completes omissions and signs/submits separately outside this demonstration. |
| Creativity and storytelling | The approved demo opens with the blank-paper problem, presents a staff-assisted QR entry, then shows real mobile voice and OCR footage and the original-template PDF. English subtitles/narration make the Telugu journey understandable. | Context scenes are illustrative; the app recordings are real demonstrations with mock data. The app is independent, not a government initiative. |

### Article and architecture rationale (repository companion)

The published Builder Center project contains the competition article. This repository companion also documents the rationale and roadmap in more detail.

**What if filling a form started with a conversation instead of a blank piece of paper?**

Imagine an older woman at a public service centre who knows every answer but struggles to understand where to write it on a blank form. Staff can help, but time in a queue is limited. Language, literacy and accessibility barriers make this challenge relevant across regions and services. The obstacle is not a lack of knowledge; it is the interface.

SevaTatkal AI combines *seva* — service — with *tatkal* — promptness. The idea is simple: scan a QR code displayed at the point of service, speak in a familiar language, and receive a reviewable draft. If a person has a supporting document, why ask them to repeat information already printed on it?

We built a React/TypeScript application with reusable form definitions. Browser speech asks short questions. A local Tesseract worker reads supporting images; proposed values remain untrusted until the citizen reviews them. The same session combines accepted OCR values and voice or keyboard answers, asks only the remaining questions, validates and reconciles fields, then overlays reviewed values on a verified blank PDF. AWS Amplify Gen 3 hosts the static app, OCR language assets and approved Telangana blank form behind HTTPS, without introducing an applicant database or a document-upload backend. Browser speech privacy depends on the provider.

Our aha moment came from real mobile testing. A successful lab test did not mean a smooth conversation on a phone. Browser recognition sometimes dropped a third repeated digit; scanning both sides of a card revealed noisy locality labels; and fetching an official document directly could fail due to cross-origin restrictions. Rather than inventing values or blocking a citizen, we added explicit correction, spoken guidance, microphone status, two-sided extraction and a same-origin verified blank-template release path. User review remains essential. Some repeated-digit recognition and OCR latency remain open; this is a working prototype, not a production service.

The first end-to-end example is the Telangana Income Certificate in India, using mock information. Telugu is the regional-language example in the video; English is also supported in this service-specific conversation. The generic conversation demo supports English, Hindi and Telugu. We envision adapting the same form/session pattern to other government services, bank account opening, withdrawal slips, and any setting where people must transfer known information onto paper, across languages and countries. Each new domain needs verified source forms, mappings, privacy checks and accessibility testing.

### Designing for confidence, not just convenience

For a citizen, the practical benefit of this design is fewer repeated questions, an opportunity to correct a misheard answer, and a draft they can inspect before approaching the service counter. We use mock information in the demonstration and do not claim measured time savings, government endorsement, or automatic submission. The actual service-specific implementation is the Telangana income-certificate preview. Other forms and broader multilingual coverage are opportunities for future verified integrations rather than promises of completed workflows.

### A builder tip and what I would do differently

The most useful lesson was to test the entire journey from a real QR scan on a physical phone before declaring the feature complete. Unit tests and browser emulation are important but cannot reproduce every microphone behavior, camera image or user interruption. Separate speech capture from field validation, keep original OCR evidence, and ask the user to resolve conflicts rather than silently guessing. For static web applications, I would start by considering whether processing can remain in the browser before adding a managed inference service or database. The [AWS Agent Toolkit skill evidence](https://github.com/gpavankumar9/sevatatkal-ai/blob/main/docs/amplify-skill-evidence.md) and [architecture decisions](https://github.com/gpavankumar9/sevatatkal-ai/blob/main/docs/architecture-decisions.md) explain the choices made while building this project. Next time I would begin mobile acceptance earlier, test more varied card layouts and measure completion time and correction effort with consenting users before making impact claims.

### Why not use managed cloud AI for the MVP?

This is an AI-assisted form-preparation workflow, not an LLM or autonomous agent. Browser speech recognition and synthesis and local Tesseract OCR handle the recognition tasks; deterministic validation and explicit user review prevent untrusted candidates from silently becoming confirmed answers. Amplify Gen 3 provides reliable static hosting and same-origin assets. We deliberately did not integrate Amazon Polly, Transcribe, Textract or Bedrock, or an applicant database, to test the central idea with minimal operational complexity, metered API dependencies and data exposure. Browser speech may use an external provider, and device recognition is imperfect.

If real-world pilots justify it, an optional phone-number/OTP account could enable consent-based saved sessions and access to generated drafts. The anonymous flow should remain available. Managed speech/OCR, authentication, storage and database services would be evaluated for supported languages, privacy, security, reliability and cost. These are future possibilities, not delivered integrations. See [architecture decisions](architecture-decisions.md) and [product roadmap](product-roadmap.md).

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

Our objective is not to use as many AWS services as possible, but to use the right services at the right stage of product development. See the [detailed architecture decisions](architecture-decisions.md#mvp-architecture-versus-future-product).

### Running cost and deployment

The prototype was designed for the Amplify free tier with a target hosting cost of USD 0 within eligible allowances. There are no metered application OCR or speech API integrations, no applicant database, and no application backend; browser OCR uses local device resources and downloads language assets from the hosting origin. Actual hosting charges depend on traffic, applicable allowances and account usage. **Observed running cost:** As of December 30, 2026, SevaTatkal AI incurred no reported AWS Amplify charges (USD 0.00 estimated unblended cost for December month-to-date, as reviewed by the owner on December 31). The application uses browser-based OCR and speech capabilities, avoiding additional metered application API costs. Future hosting costs depend on usage and Free Tier eligibility. The reported amount is provisional, not a final invoice. The [cost analysis](https://github.com/gpavankumar9/sevatatkal-ai/blob/main/docs/cost-analysis.md) records the design assumptions; it is not an invoice.

### Try the project

Category: Social Good (`#social-good`). Built for the AWS Amplify your Ideas Competition.

- [Live application](https://preview-3yyb--sevatatkal-ai.amplify.app)
- [Public source code and README (MIT)](https://github.com/gpavankumar9/sevatatkal-ai)
- [Architecture and failure handling](https://github.com/gpavankumar9/sevatatkal-ai/blob/main/docs/architecture.md)
- [Public demo video (2 min 41 sec, English subtitles)](https://youtu.be/Niabl_6Zv4Q)

**Scan. Speak. Prepare.** Paperwork should never become a barrier to receiving a service.

### Evidence for submission

- [Latest release evidence](pr-15-branding-validation.md) records PR #15, the successful preview build, 221 unit tests, 89 standard E2E passes plus the separately passed hosted case, three OCR evaluations and local/remote smoke checks. The owner confirmed on 1 January 2027 that both voice and OCR-assisted flows work on a physical mobile device; this does not establish production readiness.

- [Increment 5I](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-5i-navigation-hotfix.md) records homepage-to-Telangana navigation, Application QR Codes, Help, three-language navigation regression and the successful hosted preview release. The 221 unit tests include the 58 source-located tests; do not add these counts again.
- [Increment 5H](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-5h-place-ocr-final-acceptance.md) records the exact tested application commit, deployment, unit/E2E/OCR/PDF/HTTPS checks, and owner acceptance checklist. [Hosted-template instructions](deployment.md) explain explicit approval, hashing and fail-closed behavior.
- [Amplify skill evidence](amplify-skill-evidence.md) describes the original skill-guided Gen 3 design; the 5H record documents the actual later hosted deployment.
- The [approved public demo](https://youtu.be/Niabl_6Zv4Q) was published on 31 December 2026. YouTube Studio confirmed Public visibility and published English captions; the description begins with `#AWSAmplifyCompetition`. The video is 2:41, and its closing card and narration script name the competition. Illustrative scenes and AI narration are disclosed; the phone journey uses mock data. YouTube's automated checks do not independently establish all material reuse rights. No government affiliation or automatic submission/WhatsApp integration is claimed.
- Current boundary: owner-reported physical-device confirmation covers the voice and OCR-assisted MVP flows only. Repeated-digit recognition and OCR speed remain limitations, CSP was absent, and field semantics/placements and broader device support still require review. No new performance or impact claims are made.

### Remaining production-readiness checks

The owner-confirmed physical-device flows above satisfy MVP journey acceptance. The following independent or broader checks remain before any real-world pilot:

1. Recheck the public stable URL across representative supported mobile browsers; use the supported sample rather than any real document.
2. Confirm the village and mandal independently on the latest scan build; review district, house number and PIN. Continue to remaining voice questions; use text if recognition misses a digit.
3. Download and visibly inspect the original-layout watermarked PDF. Save only redacted/mock-data evidence, and record the exact deployment and result. This is not evidence of an approved government application.
4. Open the approved video separately and verify sample identifiers, captions and audio are suitable for public sharing; confirm the already-published project links to the live URL, public GitHub repository and compliant final video.
5. Do not deploy production or introduce new services during MVP freeze and judging.

### Submission documentation review (31 December 2026)

The standard Vitest configuration previously discovered 163 tests and omitted 58 source-located tests. It now includes both directories. A local test snapshot was checked against the repository's source/test blob hashes and the unified `npm test` run passed **221/221 tests across 22 files**. Installed dependencies were reused; this was not a fresh-clone installation test. The three unused/missing image/SVG source assets were not needed by the unit suite. The current preview's Telugu entry, consent gating, start-mode selection and scan controls were inspected in a live browser. This documentation/test-discovery update does not change the deployed app, and the prior E2E/OCR/PDF/HTTPS evidence is not represented as a fresh test run.

### Published submission and judging checklist

The [AWS Builder Center project and article](https://builder.aws.com/project/3OFH5BETgj1ZwkX0uEFL94A3tbn/sevatatkal-ai-scan-speak-prepare) was published on 31 December 2026; the project page was observed published on 1 January 2027 in the owner's browser. The project includes the repository, app, video and Social Good category links. Signed-out accessibility should also be checked independently.

See the [competition rules](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules) and [Builder Center project publishing guide](https://builder.aws.com/content/3JVlS5EVmqlZEcNMWMNeJhln9Sp/introducing-hackathons-on-aws-builder-center).

- Verify the published project, live preview, public source, video and skill evidence are reachable for judges without login.
- Retain the video under three minutes, verbal competition mention, English subtitles and public description beginning with `#AWSAmplifyCompetition`. Verify reuse rights.
- Keep the URLs stable throughout judging and the project scope consistent across the article, README and demo.
- No real identity cards, unapproved government PDFs, raw voice recordings, AWS credentials or billing account identifiers belong in the public repository.
