# Increment 3C.4 — Mobile OCR UX Simplification

## Owner-confirmed device result

The owner reported successful native Android camera capture and OCR on a Motorola Edge 70 using Chrome. The reported OCR result was an engine score of 94/100, 8 valid candidates, 2 conflicting bilingual fields, and 0 invalid or unsupported values. These figures are owner-reported device results; they were not independently measured by this implementation.

## Changes

- Removed browser live-camera capture from the public document flow. The primary mobile action opens the native camera through a file input with `capture="environment"`.
- Kept gallery upload, desktop file selection, file validation, preview, rotation, retake, and preview replacement.
- Shows the fictional information card matching the interface language by default. Other language samples and OCR language choices are available in a collapsed advanced section.
- Localized the sample titles and concise photo instructions. The guidance asks users to use good lighting, focus the image, fill the frame with the document, and keep it correctly oriented.
- Simplified review while retaining the original OCR source text for each candidate. Conflicting candidates remain unselected until the user chooses one.
- Displays canonical gender labels in the selected interface language and dates as DD-MM-YYYY in review. Accepted values continue through the existing mapping flow, which retains the internal ISO date value.
- Moved the engine score and other OCR details into collapsed, browser-local diagnostics.
- Follow-up Increment 4A.1 review controls retain the original OCR source text while date/gender values are edited, display the active OCR languages beside extraction, and normalize values when the user confirms them.

OCR remains browser-local and uses the existing same-origin assets. The public demo remains fictional; it does not process real government identity documents or submit applications. No AWS resources, backend services, paid APIs, or dependencies were added. No government PDF coordinate proposals were changed.

## Validation

- `npm run lint` — passed.
- `npm test` — passed (149 tests).
- `npm run build` — passed; Vite reported the existing large-chunk advisory.
- Focused browser regressions for English, Telugu, and Hindi OCR, native-camera/gallery handoff, localized date and gender review, and uploaded Telugu/Hindi/address samples — passed (6 tests).
- `npm run test:e2e -- --workers=1` — passed (73 tests), including actual browser OCR against fictional English, Telugu, Hindi, and address images.
- `npm run test:e2e:production` — passed (5 tests); one PDF-preview test was skipped because the explicit production diagnostics-preview flag was not enabled. The first run exposed a test expectation using Telugu/Hindi script titles while the English interface correctly displayed localized English titles; the expectation was corrected and the rerun passed.
- `npm run evaluate:ocr` — passed (3 tests); the recommended rotated Telugu holdout reached 98.1% character similarity and exact extraction of all 6 expected fields.
- `npm run test:telangana-local` — passed checksum, page count, geometry, rotation, and no-AcroForm checks; mapping verification remains pending.
- `git diff --check` — passed. No Telangana PDF coordinate proposal or dependency/configuration files were changed.

Automated browser tests use the repository's fictional samples; they do not replace a physical-camera retest on the target Android device.

## Owner retest checklist

On Motorola Edge 70 Chrome:

1. Open the fictional demo and choose the interface language. Confirm that the matching fictional card is the default sample.
2. Use the primary camera action, capture a fictional sample, and confirm the application returns to a visible preview. Rotate it if needed; retake or cancel and verify the corresponding status.
3. Use the gallery action as a separate fallback. Confirm that desktop file selection remains available when tested from a desktop browser.
4. Run OCR and verify the extracted fields against the actual image. For bilingual conflicts, confirm neither conflicting value is preselected and that the source text remains visible while making an explicit choice.
5. Check canonical gender labels and DD-MM-YYYY date display. Continue to the multilingual conversation, test skipping/correction as needed, and confirm the final review before generating a fictional PDF.
6. Expand advanced options only when needed; verify the alternate fictional samples and OCR language controls are available. Confirm OCR diagnostics remain collapsed by default.
