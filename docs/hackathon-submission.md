# Hackathon submission — SevaTatkal AI

## Scan. Speak. Apply.

**Category:** Social Good  
**Live preview:** [SevaTatkal AI](https://preview-3yyb--sevatatkal-ai.amplify.app)  
**Source:** [GitHub](https://github.com/gpavankumar9/sevatatkal-ai)  
**Fastest entry:** [Telugu income certificate preview](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN)

### Judge quick start

- **No account or actual identity document required.** Use mock data only. On a phone, open [service posters](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters), choose the active Telangana preview and scan the QR, or use the direct entry above.
- Choose Telugu (or English), continue through the demo notice, then select voice, text or document scan. Text is a first-class alternative if speech is unavailable.
- For the OCR path, use **Open sample** on the scan screen: it loads the built-in practice document for OCR. The front/back reference guide shows the supported layout but is not itself an OCR input. Select the parent document relationship to enable the appropriate mappings. Extract, edit/exclude incorrect readings, confirm the family-head relationship only if appropriate, then confirm and continue.
- The remaining questions use the selected language. Confirm answers and generate the original-layout, watermarked, unsigned PDF. Compare the review values to the generated draft. There is no manual upload of a blank form in the deployed hosted mode. The output is not for government submission.
- Try denying microphone access or entering an incomplete identifier; recovery should retain the question and allow typing. Try editing after review; the old generated draft becomes invalid.

### Four criteria: claim, proof, and boundary

| Criterion (25% each) | Evidence to inspect | Honest boundary |
| --- | --- | --- |
| Technical innovation and originality | QR-to-form entry; multimodal session with local OCR, speech, field provenance, skip logic, deterministic validation, and original-template PDF. Amplify Gen 3 delivers the SPA, models and approved blank form. [Architecture](architecture.md), [decisions](architecture-decisions.md), [Gen 3 config](../amplify.jsonc). | Integration is the innovation, not a claim to have invented OCR, speech or QR. No Bedrock, remote OCR or cloud inference in MVP. |
| Craft and execution | [Live preview](https://preview-3yyb--sevatatkal-ai.amplify.app), [README setup](../README.md#local-setup), [failure modes](architecture.md#reliability-and-failure-mode-design-submission-snapshot), [latest regression and deployment](increment-5h-place-ocr-final-acceptance.md), [privacy](privacy-and-security.md). | Speech mocks and browser emulation are automated evidence; actual physical-device acceptance is separate. CSP absent; not production certified. |
| Usefulness and impact | A citizen who speaks Telugu but struggles with a paper income form can use voice, optionally reuse reviewed card data, and obtain a draft. The owner physically exercised this journey and reported a successful original-layout PDF. | No measured population-level time savings, adoption, or official approvals. The user still verifies, completes omissions and signs/submits separately outside this demonstration. |
| Creativity and storytelling | The approved demo opens with the blank-paper problem, presents a staff-assisted QR entry, then shows real mobile voice and OCR footage and the original-template PDF. English subtitles/narration make the Telugu journey understandable. | Context scenes are illustrative; the app recordings are real demonstrations with mock data. The app is independent, not a government initiative. |

### Article draft

**What if filling a form started with a conversation instead of a blank piece of paper?**

At a public service centre, the person who needs a benefit is often the person least comfortable navigating the paperwork. An elderly Telugu-speaking citizen may know every answer yet struggle to understand where to write it. Staff can help, but time in a queue is limited. The obstacle is not knowledge; it is the interface.

SevaTatkal AI combines *seva* — service — with *tatkal* — promptness. The idea is simple: scan a QR code displayed at the point of service, speak in a familiar language, and receive a reviewable draft. If a citizen has a supporting ration card, why ask them to repeat every detail already printed on it?

We built a React/TypeScript application with reusable form definitions. Browser speech asks short questions. A local Tesseract worker reads supporting images; proposed values remain untrusted until the citizen reviews them. The same session combines accepted OCR values and voice or keyboard answers, asks only the remaining questions, validates and reconciles fields, then overlays reviewed values on a verified blank PDF. AWS Amplify Gen 3 hosts the static app, language assets and approved Telangana blank form behind HTTPS, without introducing an applicant database or a document-upload backend. Browser speech privacy depends on the provider.

Our aha moment came from real mobile testing. A successful lab test did not mean a smooth conversation on a phone. Browser recognition sometimes dropped a third repeated digit; scanning both sides of a card revealed noisy locality labels; and fetching an official document directly could fail due to cross-origin restrictions. Rather than inventing values or blocking a citizen, we added explicit correction, spoken guidance, microphone status, two-sided extraction and a same-origin verified blank-template release path. User review remains essential. Some repeated-digit recognition and OCR latency remain open; this is a working prototype, not a production service.

The dedicated Telugu income-certificate journey demonstrates the concept end to end using mock information. The generic conversation demonstration also supports Hindi and English. We envision adapting the same form/session pattern to other government services, bank account opening, withdrawal slips, and any setting where people must transfer known information onto paper, across languages and countries. Each new domain needs verified source forms, mappings, privacy checks and accessibility testing.

**Scan. Speak. Apply.** Paperwork should never become a barrier to receiving a service.

### Evidence for submission

- [Increment 5H](increment-5h-place-ocr-final-acceptance.md) records the exact tested application commit, deployment, unit/E2E/OCR/PDF/HTTPS checks, and owner acceptance checklist. [Hosted-template instructions](increment-5c-hosted-template.md) explain explicit approval, hashing and fail-closed behavior.
- [Amplify skill evidence](amplify-skill-evidence.md) describes the original skill-guided Gen 3 design; the 5H record documents the actual later hosted deployment.
- The approved demo video is supplied separately through the hackathon submission. Preserve it unchanged; use mock-data footage only. Do not imply automatic WhatsApp delivery, government approval, or submission integration.
- Current boundary: post-5H owner physical acceptance is outstanding in the committed record; repeated-digit recognition and OCR speed are deferred, and CSP was absent. No new performance or impact claims are made.

### Suggested final owner check (before submitting)

1. In a fresh mobile browser, open the public stable URL; use the supported sample rather than any real document.
2. Confirm the village and mandal independently on the latest scan build; review district, house number and PIN. Continue to remaining voice questions; use text if recognition misses a digit.
3. Download and visibly inspect the original-layout watermarked PDF. Save only redacted/mock-data evidence, and record the exact deployment and result. This is not evidence of an approved government application.
4. Open the approved video separately and verify sample identifiers, captions and audio are suitable for public sharing; submit the live URL, public GitHub URL, article and unchanged video.
5. Do not deploy production or introduce new services just before the submission.

### Submission documentation review (31 December 2026)

The standard Vitest configuration previously discovered 163 tests and omitted 58 source-located tests. It now includes both directories. A local test snapshot was checked against the repository's source/test blob hashes and the unified `npm test` run passed **221/221 tests across 22 files**. Installed dependencies were reused; this was not a fresh-clone installation test. The three unused/missing image/SVG source assets were not needed by the unit suite. The current preview's Telugu entry, consent gating, start-mode selection and scan controls were inspected in a live browser. This documentation/test-discovery update does not change the deployed app, and the prior E2E/OCR/PDF/HTTPS evidence is not represented as a fresh test run.
