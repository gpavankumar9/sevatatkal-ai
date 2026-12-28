# Increment 2C.2.2 validation

## Scope and safety

This increment improves bounded multilingual input handling and the fictional
Telangana development journey. The confirmed journey produces a synthetic
fictional summary PDF from reviewed values; it never loads or fills the source
government PDF. The separate `/dev/readiness` route remains calibration-only.
All 21 pending Telangana coordinate proposals and their numeric coordinates
are unchanged. No public government workflow, portal submission, AWS resource,
paid service, real applicant document, or backend storage was added.

The browser OCR runs below use the real same-origin Tesseract worker and
built-in fictional fixtures. Speech tests use mocked browser speech events;
they are not real microphone, speaker, privacy-provider, or device tests.

## Automated validation

| Command | Result | Evidence / notes |
|---|---|---|
| `npm run lint` | PASS | Oxlint exit code 0. |
| `npm run build` | PASS | TypeScript and Vite completed. Vite reports a large PDF-rendering chunk advisory (about 1.13 MB uncompressed); this is non-blocking. |
| `npm run test` | PASS | 96 tests across 15 files. |
| `npm run test:e2e` | PASS | 55 Playwright tests. Includes OCR-to-session by language, speech recovery, confirmation invalidation, PDF output, accessibility/responsiveness and regression coverage. |
| `npm run evaluate:ocr` | PASS | 3 real-OCR evaluation tests; the configuration matrix, rotated Telugu holdout and cropped-name evaluation completed. Some font-parser warnings are not applicable here. |
| `npm run inspect-pdfs` | PASS | All three registered PDF sources parsed. Text quality and field mappings remain unverified; non-blocking font-parser warnings were emitted. |
| `npm run test:telangana-local` | PASS | Source checksum, page count, geometry, rotation and absence of AcroForm fields match. Mapping verification remains pending. |

No tests were skipped in the full browser suite. The 21 coordinate proposal
numbers were not edited.

## Actual OCR measurements

The evaluation used synthetic samples with the best-integer model, original
color, 1x scale and automatic full-page segmentation. Values are from this run
only, not latency guarantees or a claim about photographed/real documents.

| Fixture | OCR languages | Character similarity | Field exact match | Field coverage | Incorrect high-confidence fields | Model load | Recognition |
|---|---|---:|---:|---:|---:|---:|---:|
| English card | `eng` | 100% | 100% | 100% | 0 | 972 ms | 3,495 ms |
| Telugu card | `eng` + `tel` | 99.3% | 100% | 100% | 0 | 483 ms | 4,563 ms |
| Hindi card | `eng` + `hin` | 100% | 100% | 100% | 0 | 784 ms | 5,285 ms |

The rotated Telugu holdout measured 98.1% character similarity after its
recommended 90-degree rotation, with 6/6 exact fields, complete coverage and
no incorrect high-confidence field. Cropped name-only comparisons were 1/1
for the English samples and 0/1 for the Hindi and Telugu samples; cropped
Indic names are therefore a known limitation.

## OCR-to-session results

These are actual browser OCR runs followed by explicit review and acceptance
into the shared session. “Questions avoided” counts unique applicable
questions, not replacement operations.

| Document sample | Accepted OCR values | Accepted fields | Questions avoided | Conflicts or invalid values detected |
|---|---|---:|---:|---:|
| English | Gender `Woman`; DOB `14-02-1992`; district `Demo District`; PIN `000000`; house `17` | 5 | 5 | 0 |
| Telugu | Gender `Woman`; DOB `14-02-1992`; PIN `000000`; house `17` | 4 | 4 | 1 |
| Hindi | Gender `Woman`; DOB `14-02-1992`; PIN `000000`; house `17` | 4 | 4 | 1 |

The Telugu and Hindi bilingual samples contain disagreeing district text. The
mapper reports the conflict instead of choosing one value; district remains
for the conversation. These figures are session metrics observed in the test
runs, not estimates.

## Screenshots

Playwright retained screenshots in its generated `test-results` directories.
The full suite captured desktop and mobile public/demo views, OCR review,
conversation and final review, plus the synthetic PDF preview. The screenshot
files include:

- `telangana-2c2-entry.png`
- `telangana-2c2-document-review.png`
- `telangana-2c2-conversation.png`
- `telangana-2c2-final-review.png`
- `telangana-2c2-mobile-entry.png`
- `telangana-2c2-fictional-pdf-preview.png`
- `sevatatkal-desktop.png`, `sevatatkal-mobile.png`

These are local test artifacts and do not establish government form readiness.

## Manual Edge and Chrome retest

Use fictional values only and test on actual supported devices:

1. In Edge, select Telugu, activate voice explicitly, confirm the selected
   Telugu voice is used, hear a question, answer it, and verify the next
   question is spoken automatically. Test recognition as well as playback.
2. Repeat a question after an initial playback failure. Confirm one bounded
   retry, no overlapping audio, and no retry after intentional cancellation.
3. Simulate or use a browser without a matching Telugu voice. Confirm no
   English voice reads Telugu text; question text, tap-to-speak and text input
   remain available, and earlier answers are retained.
4. Repeat speech checks in Chrome for English and Telugu. Telugu synthesis
   reliability in Chrome is not established by automated tests.
5. Test cancellation/reset/language change while audio or recognition is
   active. Confirm stale callbacks do not alter the new state.
6. Enter supported Telugu income phrases (`ఎనభై వేల రూపాయలు`, `పది వేల
   రూపాయలు`, `ఒక లక్ష రూపాయలు`, `సున్నా`) and verify the displayed
   understood amount. Try an unsupported or ambiguous phrase and confirm it
   asks for correction instead of guessing.
7. Confirm a fictional record, edit a value, change language, and reset.
   Verify each accepted change invalidates confirmation and removes stale
   PDF controls. Check the synthetic PDF preview/download and browser print.
8. Use keyboard and a screen reader on the capture, conversation, review and
   PDF controls. Verify mobile layout and no accidental microphone activation.

## Limitations and readiness

- Speech behavior still needs the real Edge/Chrome device retest above.
  Automated browser speech uses mocks. Browser recognition may use an
  external provider; the application is not claimed to be entirely offline.
- The supported spoken amount vocabulary is deliberately bounded. Unsupported
  amounts need manual clarification, and Indic script OCR crops need further
  evaluation.
- The Telangana form's wording, requirements, field roles, semantics, mappings
  and Telugu PDF rendering remain independently unverified. The source PDF's
  successful checksum/geometry checks do not close those gates.
- Government PDF mapping and submission remain unavailable. `/dev/readiness`
  is still calibration-only; the journey's PDF is synthetic and fictional.

**Recommendation:** retain the current fictional/developer-only boundary.
Do not enable a public Telangana workflow or treat the synthetic PDF as a
government application. Continue only after owner review and independent
closure of the source, semantics, mapping, privacy, accessibility and Telugu
rendering gates.
