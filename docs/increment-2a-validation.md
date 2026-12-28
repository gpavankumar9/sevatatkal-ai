# Increment 2A Validation

## Automated results

Run the following from the repository root after installing dependencies:

```powershell
npm run lint
npm run build
npm run test
npm run test:e2e
npm run inspect-pdfs
npm run test:telangana-local
```

| Check | Result | Notes |
|---|---|---|
| `npm run lint` | PASS with existing warning | Oxlint reports the existing `react(set-state-in-effect)` warning in `src/components/ConversationalApplication.tsx`; this task did not modify that behavior. |
| `npm run build` | PASS | Copies local OCR assets and runs TypeScript/Vite. Vite reports the existing 1.13 MB PDF rendering chunk warning; the threshold was not raised. |
| `npm run test` | PASS | 49 tests passed, including image preparation, OCR result contracts, evaluation parsing, provider errors, cancellation and stale-result handling. |
| `npm run evaluate:ocr` | PASS | Real local Tesseract.js, not mocked. The corrected fixture-paired matrix and field-level results are documented in [the OCR evaluation report](ocr-evaluation.md). |
| `npm run test:e2e` | PASS | 34 passed, including real OCR, fixtures, privacy/network, cancellation/reset, accessibility, responsive layout and screenshots. The real OCR smoke in this full run measured English 100%, Hindi 100% and Telugu 99.3% character similarity. |
| `npm run inspect-pdfs` | PASS | All three existing PDFs parsed; text quality and manual mapping remain explicitly unverified. |
| `npm run test:telangana-local` | PASS | Checksum, page count, geometry, rotation and absence of AcroForm fields passed; mapping verification remains pending. |

The lint/build warnings are recorded above and were not hidden or suppressed. The accuracy score compares normalized fictional reference and extracted characters across each whole fixture. It is not a calibrated probability or a guarantee on real documents. The earlier Increment 2A smoke scores were affected by fixture-order mismatch; the corrected Increment 2A.1 benchmark supersedes them.

## Screenshots

The e2e screenshot test writes desktop and 390-pixel mobile screenshots under Playwright's `test-results` output directory:

- `document-intelligence-desktop.png`
- `document-intelligence-mobile.png`

These show the developer lab with the fictional English sample selected. They are browser screenshots, not physical-device camera evidence:

- [Desktop screenshot](../test-results/document-intelligence-docu-73ba4-ktop-and-mobile-screenshots/document-intelligence-desktop.png)
- [Mobile screenshot](../test-results/document-intelligence-docu-73ba4-ktop-and-mobile-screenshots/document-intelligence-mobile.png)

## Manual browser verification

1. Run `npm run dev`, then open `/dev/document-intelligence`.
2. Confirm the fictional-only privacy notice appears before using upload/camera controls. Confirm the lab does not request microphone permission.
3. Load and download each fictional fixture. Check that the warning banner says **FICTIONAL SAMPLE — NOT A GOVERNMENT ID** and that samples contain no government marks or real personal images.
4. Try JPEG and PNG uploads, the mobile camera picker (if available), and a PDF/unsupported file. Verify unsupported, corrupted, over-10-MB and oversized-dimension images fail with an explanation.
5. Test crop and each rotation; compare the overlay with the prepared-image dimensions and run OCR. Check blurry/small-image warnings and manually compare OCR against the image.
6. Select English, Hindi, Telugu and mixed English+Indic languages. Record model load and recognition durations separately. Treat confidence as an engine score only.
7. Cancel during model loading and during recognition; clear the document; navigate away; then return. Confirm no prior text or image remains and workers/object URLs are released.
8. Use a keyboard and screen reader to operate file controls, language controls, crop/rotation, progress and editable text. Check no horizontal overflow at desktop and mobile widths.
9. In browser developer tools, verify worker/core/language requests stay on the application origin, have no applicant text/image request body, and that there are no external OCR calls. Do not use real identity documents.
10. Repeat Hindi and Telugu review on physical devices and with print/photograph capture. Automated synthetic OCR tests do not represent real camera verification.

## Increment 2B readiness

The isolated local OCR lab, provider contracts and privacy lifecycle are in place. The corrected synthetic fixtures achieved strong exact-field results, but this does not establish real-world OCR reliability, and confidence is not calibrated. **Recommendation: proceed with Increment 2B design/prototyping only behind human review; do not automatically populate or accept OCR candidates.** Expand held-out photographed-document and manually reviewed Indic-language evaluation before relaxing that gate. Public government workflows remain gated.
