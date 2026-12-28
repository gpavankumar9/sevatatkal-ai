# Increment 2B Validation

## Scope and safeguards

Validation uses only generated fictional samples. OCR runs in the browser with the local Tesseract worker and assets; automated request observation found no applicant payloads. The tests do not use mocked OCR for the three OCR-to-session paths. Speech adapter tests use mocked browser speech events and do not represent device microphone testing.

The public experience is available only at `/apply/demo`. It supports optional English, Hindi and Telugu document OCR, consolidated review and bulk acceptance, followed by voice or text for unanswered fields. Real government forms remain gated; this increment does not implement QR, a backend, AWS resources, portal submission or paid OCR services.

## Actual OCR-to-session results

Playwright ran the real local OCR engine against each built-in multilingual fixture, showed the detected candidates for review, selected valid values, and accepted them into the shared session. For all three cases, the six supported fields matched the fictional reference exactly, and the next question was the separate city/town question.

| Fictional document | OCR languages | Exact accepted fields | Questions avoided | End-to-end test duration* |
|---|---|---:|---:|---:|
| English card | `eng` | 6/6 | 6 | 6.8 s |
| Telugu bilingual card | `eng + tel` | 6/6 | 6 | 7.4 s |
| Hindi bilingual card | `eng + hin` | 6/6 | 6 | 7.2 s |

Accepted values were full name `Meera Example`, date of birth `1992-02-14`, gender `Woman`, house number `17`, district `Demo District`, and PIN code `000000`. The district and city/town remain distinct. The multilingual documents contain differing English and Indic name/district spellings; tests explicitly resolve those conflicts rather than transliterating or silently choosing the first value.

The full browser run also measured real OCR on the same fixtures. These timings are engine initialization and recognition durations from the OCR result, separate from the test durations above:

| OCR language | Character similarity | Model/worker initialization | Recognition |
|---|---:|---:|---:|
| English | 100% | 636 ms | 1,562 ms |
| Hindi | 100% | 385 ms | 2,940 ms |
| Telugu | 99.3% | 414 ms | 2,423 ms |

*End-to-end duration includes browser setup, document selection, review and session assertions; it is not pure OCR latency. Character similarity and timing are synthetic-fixture observations, not accuracy guarantees for photographed or real documents. For fixture methodology and broader configuration results, see [OCR evaluation](ocr-evaluation.md).

## Automated validation

| Command | Result |
|---|---|
| `npm run lint` | PASS; one React set-state-in-effect warning remains in the speech synchronization effect |
| `npm run build` | PASS; existing PDF-rendering chunk warning (>500 kB) remains |
| `npm run test` | PASS; 67 unit tests |
| `npm run test:e2e` | PASS; 41 browser tests |
| `npm run evaluate:ocr` | PASS; 3 real-browser tests, 5.1 minutes |
| `npm run inspect-pdfs` | PASS; 3 PDFs parsed; the SNAP PDF emitted TT font warnings and mapping verification remains pending |
| `npm run test:telangana-local` | PASS; checksum/page geometry/rotation/no-AcroForm verified; mapping remains pending |

The browser suite includes actual OCR-to-session tests for all three languages, a generated-image upload path, unsupported-file rejection, cancellation followed by retry, cancellation followed by selecting another document, reset during OCR, local-only request assertions, accessibility checks on the review UI, responsive screenshots, existing speech/PDF regressions, and gated government routes.

## Manual browser checks

1. Run `npm run dev`, then open `/apply/demo`.
2. Select **Scan or upload a sample document**. Confirm the fictional-only and browser-processing warning is visible before file/camera controls.
3. Load each built-in sample or use **Upload image** with a generated fictional JPEG/PNG. Change document OCR language independently from the interface language.
4. Extract and review. Confirm model-loading and recognition progress are distinct, then inspect the source preview, editable values, document-level uncalibrated score, provenance, conflicts and warnings.
5. Resolve conflicts explicitly, exclude any uncertain values, and use the single bulk acceptance action. Verify accepted fields are skipped and the city/town, age and income questions remain.
6. Try cancellation followed by retry, selecting another sample, and **Reset sample** during OCR. Confirm old results do not appear and the reset returns to a blank in-memory session.
7. Test a mobile browser's camera capture; availability and behavior vary by device. Upload remains available as an alternative.
8. Use **Type answers** and **Start voice conversation** separately. Device speech behavior and external-provider privacy require manual testing; automated voice checks use mocked speech events.
9. Confirm real Telangana, Bihar and Massachusetts application routes remain unavailable.

## Limitations and readiness

- OCR engine confidence is document-scoped and uncalibrated; it must not be interpreted as a field-level probability.
- Latin/Indic names and district spellings are not transliterated. Conflicts require a human selection or edit.
- Synthetic, screen-rendered fixtures do not establish camera, lighting, handwriting, real-world layout or cross-browser accuracy. Safari, Firefox and physical-device camera behavior have not been independently validated.
- A selected document and OCR output exist only in transient browser memory. Browser speech has separate privacy behavior and may use an external service.
- The fictional demo is not a legal application, eligibility decision, signature, approval or portal submission.
- Real form mappings, sources, Telugu PDF rendering and all government workflows remain behind their independent verification gates.

**Recommendation:** Increment 2B's review-gated fictional integration is validated in Chromium. Do not enable a real government workflow or QR entry until the relevant application source, field semantics, mapping, language rendering, privacy and accessibility are independently verified. Increment 2C is not authorized by this validation.
