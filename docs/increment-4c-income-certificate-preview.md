# Increment 4C — Service-Specific Income Certificate Preview

## Scope and safeguards

This increment adds the public fictional-only route `/telangana-income-certificate-demo` and a matching English/Telugu service-specific QR poster. It reuses the Increment 4B browser-local OCR, multilingual conversation, review, and watermarked PDF journey. It is not a government application, cannot submit anything, and keeps the original declaration and signature areas untouched.

The original PDF is **not bundled**. At generation, the browser attempts to retrieve and verify it; if retrieval or verification fails, users download the original from the official source and select the local file (typically from Downloads). The browser verifies the checksum and PDF structure locally; it does not upload the selected PDF. Use fictional applicant values only. The generated output remains watermarked `DEMONSTRATION DRAFT — NOT FOR SUBMISSION`, and unverified or unmapped fields are disclosed before generation.

Hosted `/dev/*` routes are unavailable regardless of build-time environment variables. Only the dedicated fictional preview is exposed as a service-specific public route. The three actual government service QR entries remain information-only. No AWS resources, backend, paid service, dependency, portal integration, government submission, or deployment was added.

## Route and QR behavior

- Public preview: `/telangana-income-certificate-demo?lang=en-US` or `?lang=te-IN`.
- Poster: choose **Telangana Income Certificate — fictional preview** on `/service-posters`, select English or Telugu, then print the A4 poster or download its PNG.
- The QR contains only the registered route and language preference. The QR builder uses the current HTTPS application origin in a hosted deployment, or `VITE_POSTER_PUBLIC_ORIGIN` when an approved origin is configured. Localhost posters are marked as local and must not be distributed.
- No live deployed URL was verified for this increment because deployment is intentionally out of scope. A locally generated poster is not evidence that the route is reachable over public HTTPS.
- Hindi is not offered for this route; its conversation is limited to English and Telugu. Other services retain their existing languages and information-only status.

## Mapping count reconciliation

The historical baseline counted 21 coordinate-bearing field proposals. The current candidate inventory is 22 mapped field IDs and 23 rectangles: `ward-village` is one field with segments 04a and 04b, and `income-total` is a new candidate. Every mapping remains pending independent owner/Telugu review. See the [Increment 4A field matrix](increment-4a-telangana-income-form.md) and [review checklist](forms/telangana-income-certificate.md).

## Owner acceptance — Motorola Edge 70 / Android Chrome

Use the deployed HTTPS preview only after a separate deployment approval. Do not enter real names, IDs, addresses, phone numbers, or documents.

1. Scan the service-specific poster with the phone's native camera. Confirm the URL is HTTPS, the route opens directly, and the selected English or Telugu language is shown.
2. Verify the fictional prototype notice and that no camera or microphone permission is requested merely by opening the QR.
3. Choose a language and accept the fictional-only notice. Confirm no source PDF is requested at entry.
4. Test both skipping OCR and selecting one of the fictional supporting samples from the collapsed demonstration section. Select its type and owner explicitly. Confirm extraction stays in the browser, source-language information is visible, and extracted suggestions are reviewed before use.
5. Complete one run with text only and one with native Telugu/English voice where available. Confirm that only unanswered questions are asked, the active question stays visible, text remains a fallback, and language switching does not start speech or the microphone unexpectedly.
6. Review and correct answers. Confirm that unmapped fields and all pending PDF candidate positions are disclosed before generation.
7. Generate the watermarked PDF. If automatic source retrieval is unavailable, download the original from the displayed official link and select it locally; confirm verification. Check the preview and download, watermark, absence of engineering boxes and signatures, and absence of submission. Try an overflowing fictional value and confirm generation is blocked; correct it and retry.
8. Use **Reset sample**. Confirm the source file, consent, answers, preview, and generated object URL are cleared, then repeat the journey.
9. Repeat in portrait and landscape. Check keyboard navigation, visible focus, readable source instructions, no horizontal overflow, and Android back-navigation/reload behavior.

### Acceptance evidence to capture

- Device model, Android version, Chrome version, display orientation, and whether the tested URL is the approved HTTPS deployment.
- Redacted screenshots of: the language-selected entry and safety notice; local PDF verified status; OCR review (fictional sample only); an active question/listening state; final included/omitted field disclosure; watermarked PDF preview; overflow rejection and corrected retry; reset state.
- Short screen recording of QR scan through PDF download and reset, if owner consent and device policy permit. Keep test values visibly fictional.
- Do not capture or share real personal information, browser speech-recognition transcripts containing personal data, unredacted QR destinations with private query data, AWS console pages, credentials, or device notification contents. The route should not put applicant data in the URL.
- Record any language, PDF viewer, file-picker, download, microphone, or rendering failure with the step number and sanitized error text. Do not mark coordinates verified from screenshots alone.

## Validation results

| Check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run build` | Passed; the pre-existing large rendering-chunk advisory remains |
| `npm test` | Passed: 19 files, 163 tests |
| `npm run test:e2e -- --workers=1` | Passed: 81 tests, including QR decoding/selected-language routing, public mobile preview/download/retry/reset, OCR privacy, existing multilingual speech, OCR and PDF regressions |
| `npm run evaluate:ocr` | Passed: 3 browser-local OCR evaluation tests |
| `npm run test:e2e:production` | Passed: 5 production-preview smoke tests; public preview/QR route works and all tested `/dev/*` routes are unavailable |
| `npm run test:telangana-local` | Passed: expected source checksum, one page, 612 × 792 pt, rotation 0°, and no AcroForm fields |
| `npm run inspect-pdfs` | Passed parsing of local source and demonstration PDFs; mapping verification remains pending |
| Build output source-PDF check | Confirmed `IncomeGeneralApplicationForm.pdf` is not present in `dist` |
| `git diff --check` | Passed |

These are local build/browser results. No public HTTPS deployment, remote smoke test, or physical Motorola Edge 70 retest was performed. The physical-device acceptance above remains owner testing and is not represented as passed by automated browser tests.
