# Increment 3C.3 — Mobile Document Capture and PIN Recovery

## Owner-reported findings

- On Motorola Edge 70 Chrome, the system camera returned a captured image to the application without a reliable visible preview.
- Users could not tell which document to photograph. Built-in samples worked, while uploaded fictional Telangana images did not consistently produce fields.
- Spoken PIN recognition dropped repeated zeros.

## Changes and safeguards

- Added an explicitly user-triggered browser camera preview/capture path, with camera-track cleanup on capture, close and unmount. Native camera file input and gallery upload remain available as fallbacks. Capture, cancellation, file validation, OCR progress and OCR outcomes now have visible, actionable feedback.
- Added fictional identity information card and address information sheet examples, with explanations of the fields each can suggest and downloadable/printable sample actions. Samples are marked fictional and not government documents.
- OCR language defaults follow the interface language (`eng`, `eng + tel`, or `eng + hin`); users can still change OCR languages. Unsupported/empty files, OCR errors, no detected text, and detected text with no mapped supported fields have distinct outcomes. Collapsed diagnostics report processing metadata and counts, not recognized text or applicant values.
- Improved bounded OCR label normalization. OCR continues to run in the browser against same-origin worker/model assets and only proposes supported fictional-demo fields for user review.
- PIN entry accepts complete mixed-script digits and retains the spoken input path, with optional English recognition for PINs and an accessible six-digit numeric text fallback. Incomplete values are not padded or guessed; the user receives retry guidance.
- Real government workflows remain disabled. No AWS resources, backend services, paid APIs, or rejected prerecorded audio were added.

## Validation results

| Command | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run build` | Passed; prepared 13 same-origin OCR assets. Vite reports the existing large-chunk advisory. |
| `npm run test` | 149 tests passed |
| `npm run test:e2e` | 72 tests passed |
| `npm run test:e2e:source` | 4 tests passed |
| `npm run test:e2e:production` | 4 passed; 1 diagnostics-only test skipped because production diagnostics are disabled by default |
| `npm run evaluate:ocr` | 3 tests passed |
| `npm run inspect-pdfs` | Passed; manual PDF mapping verification remains pending |
| `npm run test:telangana-local` | Passed checksum, page count, geometry, rotation and no-AcroForm checks; mapping verification remains pending |
| `git diff --check` | Passed |

E2E coverage includes simulated camera streams and file-return events, cancellation, unsupported files, rotation, language defaults and manual selection, OCR against uploaded fictional English/Telugu/Hindi/address images, and incomplete spoken-PIN recovery. The OCR evaluation recovered all fields from its rotated Telugu holdout after its recommended correction (98.1% character similarity). A separate tightly cropped Indic-name OCR case produced unreadable text and no mapped name; this is correctly not presented as a successful extraction. Full-document OCR results remain subject to user review.

The changed-path review found no PDF assets or coordinate proposal files modified. The local Telangana verification confirms the existing document checksum and geometry; it does not certify the still-pending manual mapping review.

## Limitations

- Playwright camera validation uses simulated media and file handoff. It does not confirm the physical Android camera chooser, permission prompts, device rotation, or return-to-browser behavior on the Motorola Edge 70.
- OCR is fallible; engine confidence is not calibrated. Low-quality, tightly cropped, or Indic-only images may not yield supported fields. Users must compare suggestions with the original sample and manually correct them.
- This is a fictional demo. Do not upload real identity documents or use the flow for government applications.

## Owner physical-device retest

On Motorola Edge 70 with current Chrome, open the deployed preview only after a separately approved deployment, or use a local HTTPS-accessible build:

1. Open the public fictional demo and choose the camera-preview action. Grant camera permission only after the browser prompt; verify live preview, capture, visible captured-image preview, and camera indicator shutdown after capture.
2. Close the camera before capture and deny permission in a separate attempt. Confirm a clear cancellation/permission message, no stuck camera indicator, and that native camera-file input and gallery upload still work.
3. Capture a rotated fictional identity information card and fictional address information sheet. Confirm rotation controls, visible OCR status, correct interface-language OCR defaults (`eng`; `eng + tel`; `eng + hin`), manual language selection, and user-reviewable suggestions. Try a blurry/unsupported file and a readable image with no supported labels; verify each gets a distinct actionable message and no hardcoded sample values appear.
4. Start and cancel OCR, select another image while processing, then leave and return to the route. Confirm stale results do not replace the current image's results and camera/OCR resources are released.
5. Enter a PIN with repeated and leading zeros using speech in Telugu and English, then use the six-digit numeric keyboard fallback. Confirm complete digits are preserved, while partial input is never padded and prompts a retry.
6. Confirm OCR diagnostics remain collapsed until opened and contain no recognized text or applicant values. Confirm the fictional-only warning remains visible and no real government workflow is offered.

No commit, push, deployment, or AWS resource creation was performed for this increment.
