# Increment 2C.2 validation

> Historical evidence for the initial Increment 2C.2 delivery. Increment 2C.2.2
> changed the confirmed fictional journey to generate a synthetic summary PDF
> instead of using calibration output. Use
> [the current 2C.2.2 validation report](increment-2c2-2-validation.md) for
> current workflow behavior and test results; the manual calibration steps
> below are no longer part of `/dev/telangana-demo`.

## Scope and safety boundary

`/dev/telangana-demo` is a consent-gated, developer-only fictional walk-through.
It exercises the existing browser-local OCR, explicit candidate review,
shared conversation/session engine, income reconciliation and final review.
It is not a public Telangana service, does not submit data, and cannot produce
a completed government application.

The local PDF diagnostic checks the configured SHA-256, page count, geometry,
rotation and expected zero AcroForm fields. It produces only a marked
calibration diagnostic. All 21 existing coordinate proposals remain unchanged
and pending independent review. The Telangana QR entry remains information
only. No real applicant data, government identity documents, remote OCR,
paid API or AWS resource is used.

## Automated validation

The end-to-end route tests use built-in fictional sample images and invoke the
real same-origin Tesseract worker. They are actual OCR-to-session runs, not
mock OCR. Browser speech tests elsewhere in the suite use mocked speech
events; they are not device microphone tests.

| Check | Result | Evidence |
|---|---|---|
| `npm run lint` | PASS; existing React effect warning remains in `ConversationalApplication.tsx` | Oxlint output |
| `npm run build` | PASS; Vite reports the existing large PDF-rendering chunk advisory | TypeScript and Vite output |
| `npm run test` | PASS; 78 tests in 13 files | Vitest output |
| `npm run test:e2e` | PASS; 50 browser tests, including the actual OCR-to-session runs | Playwright output and retained screenshots |
| `npm run evaluate:ocr` | PASS; 3 evaluation tests covering the fixture/configuration matrix, rotated Telugu holdout and cropped name regions | Real local Tesseract; not mocked |
| `npm run inspect-pdfs` | PASS; all three registered PDF sources parsed; text quality remains unverified | Local/fixture PDF inspection |
| `npm run test:telangana-local` | PASS; checksum, page count, geometry, rotation and zero AcroForm fields | Local source check |

No tests were skipped in this environment; the ignored local Telangana PDF was
available for source validation and calibration-output testing.

### Actual OCR-to-session measurements

The `Telangana walk-through maps actual … OCR into the shared session` browser
tests recorded `Accepted OCR fields` and `Questions avoided` from the
application’s in-memory session metrics separately for each run. These values
are not inferred from fixture ground truth.

| OCR fixture/language | Application language / OCR languages | Accepted OCR values after review | Accepted OCR fields | Questions avoided | Conflicts/invalid values detected |
|---|---|---|---:|---:|---:|
| English | English / `eng` | Gender `Woman`; DOB `1992-02-14`; district `Demo District`; PIN `000000`; house `17` | 5 | 5 | 0 |
| Telugu | English / `eng` + `tel` | Gender `Woman`; DOB `1992-02-14`; PIN `000000`; house `17` | 4 | 4 | 1 |
| Hindi | English / `eng` + `hin` | Gender `Woman`; DOB `1992-02-14`; PIN `000000`; house `17` | 4 | 4 | 1 |

The bilingual Telugu and Hindi fixtures contain differing English and Indic
district values. The mapper surfaced that disagreement rather than selecting
one; the district was not among the accepted OCR values and remained for
manual conversation. The template intentionally has no name mapping because
the roles of the source form's two opening name blanks have not been verified.

The companion `npm run evaluate:ocr` baseline used the local best-integer model,
original color, 1x scale and automatic full-page segmentation. On clean
fictional fixtures, English measured 100% character similarity, 100% field
exact match and 100% extraction coverage (311 ms model load, 801 ms
recognition); Telugu measured 99.3%, 100%, and 100% (247 ms, 1,527 ms); Hindi
measured 100%, 100%, and 100% (256 ms, 1,807 ms). No incorrect high-confidence
field was reported for these baselines. These run-specific local timings are
not latency guarantees. The held-out rotated Telugu fixture reached 98.1%
character similarity with 100% field exact match and coverage after its
recommended rotation. Language-only diagnostics performed materially worse
than bilingual recognition, supporting the explicit document-language
selection rather than inferring it from the conversation language. In the
same evaluation, Hindi-only recognition measured 39.3% character similarity,
0% field exact match and 0% coverage (English-only on that fixture: 70.6%,
16.7%, 6.7%). Telugu-only measured 42.3%, 0%, 0% (English-only: 66.2%,
16.7%, 6.7%). These results apply to the included bilingual synthetic cards,
not all documents or languages.
The [OCR evaluation report](ocr-evaluation.md) includes raw fixture OCR text,
field-level comparisons and the broader preprocessing/configuration matrix.

The full browser regression run separately measured the public-flow OCR smoke
tests: English 100% character similarity (1,315 ms model load, 1,943 ms
recognition), Hindi 100% (880 ms, 7,603 ms), and Telugu 99.3% (1,052 ms,
5,629 ms). These timings came from a different run than the evaluation
baseline above and are not directly comparable.

OCR results are generated by the browser engine. Sample fixture content is
synthetic and bilingual fixtures can intentionally expose conflicting
translations. The user must resolve or exclude those candidates; no confidence
threshold bulk-accepts OCR output.

## Screenshot evidence

Playwright saves screenshots under its per-test `test-results` output
directory (`preserveOutput: always`). The route evidence includes:

- Entry options after fictional consent on desktop
- Consolidated OCR review after actual sample recognition
- Conversation after reviewed OCR values enter the session
- Mobile entry layout
- Calibration-only PDF output controls and source verification, when the local PDF is available

These are local diagnostic artifacts, not evidence that a government form is
verified or ready for submission.

## Manual review procedure

1. Keep the original PDF only at ignored
   `local-forms/IncomeGeneralApplicationForm.pdf`; never commit or redistribute
   it.
2. Run `npm run dev`, then open `/dev/telangana-demo`.
3. Read the independent-prototype, privacy, and speech-provider warnings.
   Continue only after explicitly accepting the fictional-only consent.
4. Choose the English or Telugu conversation language. In the document flow,
   select the language(s) actually present in the sample; do not infer OCR
   language from the conversation language.
5. Test the built-in fictional English, Telugu and Hindi sample cards. Review
   each proposed field, preserve original text, resolve conflicts, edit or
   exclude as appropriate, then use the single bulk acceptance action.
6. Answer remaining questions with text. Start voice only by explicitly
   pressing its control; browser recognition may use an external provider.
7. Review grouped personal, address, purpose and income values. Confirm only
   the fictional test record and verify that an edit invalidates confirmation.
8. Select the local source PDF, verify its source checks, then create the
   calibration-only output. Open or download the PDF and inspect it visually
   against the original. Do not submit or represent it as a government
   application.
9. Try an unrelated or modified PDF and confirm the source check rejects it.
   Reset the route and confirm selected document, values and generated object
   URLs are cleared.
10. Complete the independent-review checklist in
    `docs/forms/telangana-income-certificate.md` before proposing any real
    workflow or changing a pending coordinate.

## Known limitations and readiness decision

- Every Telangana field requirement, translation, meaning and coordinate is
  still unverified. The current Telugu checklist is preliminary.
- The two opening-name roles, income declarations, household scope, amount
  periods, conditional-field requirements, total formula and output-language
  requirements need authoritative owner/reviewer decisions.
- The calibration PDF intentionally does not populate any mapping marked
  pending. Indic overlay text can be image-based, non-searchable and
  inaccessible to screen readers; visual review in supported PDF viewers is
  required.
- Automated speech tests are mocked. Real browser/device speech privacy,
  permissions, language quality and accessibility need separate manual
  testing.
- The application has no backend, persistence or portal integration. It does
  not claim that speech recognition or the entire application is offline.
- `npm run inspect-pdfs` emits non-blocking font-parser warnings for the
  Massachusetts PDF; all three sources parse, but extracted text quality and
  field mappings remain unverified.

**Recommendation:** do not begin public Telangana activation or any later
increment that depends on a verified government form. Keep `/dev/telangana-demo`
as a fictional developer evaluation route until all source, field semantics,
requiredness, mapping, privacy, accessibility and Telugu PDF output gates are
independently closed.
