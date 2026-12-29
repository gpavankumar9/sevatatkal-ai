# Increment 4A.1 — Telangana Income Certificate Final Alignment Corrections

## Readiness decision

This is a local, developer-only review of the checksum-identified original form. The public government workflow remains disabled. No mapping, field meaning, requiredness, income rule, or coordinate is approved for real applications; all mapped fields remain `pending`. The generated PDFs contain fictional values and are not for submission.

## Source identity and evidence

| Check | Result |
|---|---|
| Local source | `local-forms\IncomeGeneralApplicationForm.pdf` |
| Source URL configured in the template | [Telangana CCLA Income General Application Form](https://ccla.telangana.gov.in/pdf/downloadForms/7.Income%20General%20Application%20Form.pdf) |
| SHA-256 | `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522` |
| Page geometry | 1 page, 612 × 792 PDF points, rotation 0° |
| Interactive form | No AcroForm fields |
| Text extraction | 158 source text items; legacy Telugu text extraction is not reliable for authoritative transcription |

The local source checksum and PDF structure were checked with `npm run test:telangana-local` and `npm run inspect-pdfs`. The opening-blank role correction comes from the owner's independent PDF review: blank one is the declaring parent's name; blank two is the named beneficiary. The following first-person address and income statements appear to refer to the declaring parent. This is a working interpretation, not a complete authoritative Telugu transcription. Gender and date-of-birth remain unresolved as to whose details they request. No OCR name is assigned to either opening blank.

## Field mapping matrix

Candidate coordinates are PDF points from the lower-left of page 1, written `(x, y, width, height)`. The printed meaning and question text are provisional until a fluent Telugu reviewer confirms them. OCR values are only suggestions and require explicit user review. Every listed coordinate remains `pending`.

| # | Printed field / candidate meaning | Internal ID | Telugu conversational question | Validation and requiredness | OCR eligibility | Candidate coordinate(s) | Status |
|---:|---|---|---|---|---|---|---|
| 01 | Opening sentence, declaring parent's name | `opening-blank-1` | ప్రకటన చేసే తండ్రి లేదా తల్లి పేరు ఏమిటి? | Fictional text only; demo permits skip; official requirement unknown | No; never map a document name automatically | `(115, 635, 170, 12)` | Pending |
| 02 | Opening sentence, named beneficiary | `opening-blank-2` | లబ్ధిదారుగా పేర్కొన్న వ్యక్తి పేరు ఏమిటి? | Fictional text only; demo permits skip; official requirement unknown | No; never map a document name automatically | `(310, 635, 125, 12)` | Pending |
| 03 | Candidate mandal | `mandal` | ప్రకటన చేసే తండ్రి లేదా తల్లి ఏ మండలంలో నివసిస్తున్నారు? | Text; official format/requiredness unknown | No current OCR mapping | `(225, 616, 145, 12)` | Pending |
| 04 | Candidate ward or village; dotted blank continues on next line | `ward-village` | ప్రకటన చేసే తండ్రి లేదా తల్లి నివసించే వార్డు లేదా గ్రామం ఏది? | Text may wrap across two segments; official requiredness unknown | No current OCR mapping | 04a `(445, 616, 55, 12)` and 04b `(111, 596, 60, 12)` | Pending |
| 05 | Candidate house number | `house-number` | ప్రకటన చేసే తండ్రి లేదా తల్లి ఇంటి నంబర్ ఏమిటి? | Text; official format/requiredness unknown | Candidate only; explicit review required | `(265, 596, 135, 12)` | Pending |
| 06 | Candidate ration-card number, distinct from color/type | `ration-card-number` | రేషన్ కార్డు నంబర్ ఏమిటి? ముద్రించిన గులాబీ/తెలుపు రకాన్ని నంబరులో చేర్చవద్దు. | Text; government requirement unknown | No current OCR mapping | `(215, 576, 115, 12)` | Pending |
| 07 | Candidate annual income in figures | `annual-income-figures` | ప్రకటన చేసే తండ్రి లేదా తల్లి మొత్తం వార్షిక ఆదాయం ఎన్ని రూపాయలు? | Demo accepts non-negative whole rupees with supported Indian grouping; official scope and rules unknown | No current OCR mapping | `(395, 555, 95, 12)` | Pending |
| 08 | Candidate annual income in words | `annual-income-words` | ఫారంలో ప్రకటన చేసే తండ్రి లేదా తల్లి మొత్తం వార్షిక ఆదాయాన్ని అక్షరాలలో ఎలా రాయాలి? | Telugu words are suggested from the amount, editable, and checked for numeric consistency; official wording unknown | No current OCR mapping | `(170, 536, 195, 12)` | Pending |
| 09 | Candidate certificate purpose | `certificate-purpose` | ఈ ధ్రువపత్రం ఏ ప్రయోజనం కోసం అవసరం? | Text; official format/requiredness unknown | No current OCR mapping | `(165, 516, 100, 12)` | Pending |
| 10 | Gender; subject is not established by the form review | `gender` | ఈ లింగ వివరము ఎవరిదో ఫారం స్పష్టం చేయదు. కల్పిత విలువ మాత్రమే నమోదు చేయండి లేదా దాటవేయండి. | Demo choices are localized; subject, official choices and requiredness unknown | Candidate only; explicit review required | `(150, 476, 65, 12)` | Pending |
| 11 | Date of birth; subject is not established by the form review | `date-of-birth` | ఈ పుట్టిన తేదీ ఎవరిదో ఫారం స్పష్టం చేయదు. కల్పిత DD-MM-YYYY విలువను నమోదు చేయండి లేదా దాటవేయండి. | DMY display/input, ISO internal value; demo rejects invalid/future/over-120-year dates; subject and official requirement unknown | Candidate only; explicit review required | `(275, 476, 45, 12)` | Pending |
| 12 | Candidate locality or landmark | `locality-landmark` | ప్రకటన చేసే తండ్రి లేదా తల్లి ప్రాంతం లేదా దగ్గరలోని గుర్తింపు స్థలం ఏమిటి? | Text; official meaning/requiredness unknown | No current OCR mapping | `(425, 476, 75, 12)` | Pending |
| 13 | Candidate district | `district` | ప్రకటన చేసే తండ్రి లేదా తల్లి జిల్లా ఏమిటి? | Text fit is checked; overflow is rejected; official maximum/requiredness unknown | Candidate only; explicit review required | `(140, 452, 75, 12)` | Pending |
| 14 | Candidate PIN code | `pin-code` | ప్రకటన చేసే తండ్రి లేదా తల్లి పిన్ కోడ్ ఏమిటి? | Requires a complete six-digit value; no padding; official requirement unknown | Candidate only; explicit review required | `(270, 452, 65, 12)` | Pending |
| 15 | Candidate income from land/buildings | `land-building-income` | ప్రకటన చేసే తండ్రి లేదా తల్లి భూమి లేదా భవనాల నుండి వార్షిక ఆదాయం ఎంత? | Demo non-negative whole rupees; category scope/period/official rule unknown | No current OCR mapping | `(375, 415, 100, 12)` | Pending |
| 16 | Candidate business description | `business-description` | ఆదాయం ఉంటే, ప్రకటన చేసే తండ్రి లేదా తల్లి ఏ వ్యాపారం చేస్తున్నారు? | Demo-only conditional prompt when business income is positive; official condition unknown | No current OCR mapping | `(120, 398, 120, 12)` | Pending |
| 17 | Candidate business income | `business-income` | ప్రకటన చేసే తండ్రి లేదా తల్లి వ్యాపారం ద్వారా వార్షిక ఆదాయం ఎంత? | Demo non-negative whole rupees when applicable; official scope/period unknown | No current OCR mapping | `(375, 395, 100, 12)` | Pending |
| 18 | Candidate combined salary income of spouses | `salary-income` | ముద్రించిన వర్గంలో కలిపిన వార్షిక జీతం ఆదాయం ఎంత? | Demo non-negative whole rupees when applicable; included persons and official scope unknown | No current OCR mapping | `(375, 375, 100, 12)` | Pending |
| 19 | Candidate daily-wage description | `daily-wage-description` | ఆదాయం ఉంటే, ప్రకటన చేసే తండ్రి లేదా తల్లి ఏ రోజు కూలి పని చేస్తున్నారు? | Demo-only conditional prompt when daily-wage income is positive; official condition unknown | No current OCR mapping | `(120, 358, 115, 12)` | Pending |
| 20 | Candidate daily-wage income | `daily-wage-income` | ప్రకటన చేసే తండ్రి లేదా తల్లి రోజువారీ కూలి పని ద్వారా వార్షిక ఆదాయం ఎంత? | Demo non-negative whole rupees when applicable; official scope/period unknown | No current OCR mapping | `(375, 355, 100, 12)` | Pending |
| 21 | Candidate other-source income | `other-income` | ప్రకటన చేసే తండ్రి లేదా తల్లి ఇతర వనరుల నుండి వార్షిక ఆదాయం ఎంత? | Demo non-negative whole rupees when applicable; official scope/period unknown | No current OCR mapping | `(375, 335, 100, 12)` | Pending |
| 22 | Printed `మొత్తము`; candidate calculated total | `income-total` | Conversationally derived; no question | Calculated from the five configured categories and reconciled with figures and words; printed meaning/formula are not officially verified | Not an OCR field | `(375, 298, 115, 12)` | Pending |

Count reconciliation: the historical baseline contained 21 coordinate-bearing field proposals. The current candidate inventory has 22 mapped field IDs and 23 numbered rectangles: the ward/village is one field with two segments (04a and 04b), and `income-total` is a newly added candidate field. The owner supplied the current 04a and 04b rectangles above; they replace the prior ward/village candidate rectangles. All current candidates remain pending owner verification. The pink/white ration-card choice is separate from the card number and intentionally has **no PDF mark** until a safe marking area is established. The other-income source description has no confirmed printed field or coordinate.

Protected/unmapped items: declaration text, applicant signature, and parent/guardian signature remain source-only and are never automated. No OCR, speech, or PDF overlay is assigned to these areas.

## Income and conditional behavior

The developer-only diagnostic sums land/building, business, combined salary, daily-wage, and other-source amounts. Yes/no applicability controls distinguish a confirmed zero category from an unreported one; descriptions for business and daily-wage work are asked only when their category amount is positive. Other-source description is asked only for positive other income and remains unmapped. These controls are test scaffolding, **not asserted government requirements**.

Annual income words are generated in Telugu from the numeric amount when possible. The user can correct the generated words during final review. PDF generation is blocked unless all five category values reconcile to the declared amount and the Telugu words parse to that same total. This checks internal consistency only. The printed total coordinate is a candidate, and the official income period, household/person scope, category inclusions, zero semantics, total formula, requiredness, and any official conditional questions all require owner and Telugu-reviewer verification.

The fictional calibration sample uses ₹20,000 + ₹15,000 + ₹30,000 + ₹15,000 + ₹5,000 = ₹85,000. Currency figures use Indian digit grouping in the PDF (for example `85,000`); the source-printed rupee notation is retained. The other-income description remains unmapped and is not rendered. This sample is not representative official data.

## PDF rendering and local outputs

Calibration and final PDF rendering share the same grapheme-safe line fitting. Telugu overlays use the bundled Noto fonts at higher raster resolution; DOB is rendered as DD-MM-YYYY and canonical `Woman` is rendered as `మహిళ`, while internal values remain canonical/ISO. Currency values are formatted with Indian digit grouping after numeric validation. The renderer rejects text that cannot fit the available region(s); it does not silently clip. Regression coverage exercises longer Telugu parent/beneficiary names, mandal, district, ward/village, business and daily-wage descriptions, plus overflow rejection for overly long village and district values.

Two separate outputs were regenerated from the local source after the proposed 04a/04b coordinate update and inspected at 2× raster resolution:

- Numbered engineering coordinate preview PDF: `local-forms\IncomeGeneralApplicationForm-numbered-coordinate-preview.pdf`
- Numbered preview image: `local-forms\IncomeGeneralApplicationForm-numbered-coordinate-preview-rendered.png`
- Mapping-lab screenshot: `local-forms\IncomeGeneralApplicationForm-numbered-coordinate-preview.png`
- Clean fictional demonstration PDF: `local-forms\IncomeGeneralApplicationForm-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf`
- Clean PDF raster inspection: `local-forms\IncomeGeneralApplicationForm-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION-rendered.png`

The clean PDF has no coordinate grid or numbered blue boxes and has a prominent `DEMONSTRATION DRAFT — NOT FOR SUBMISSION` watermark at the top and bottom. It retains the original declaration and signature areas without generated signatures. The engineering preview includes its numbered candidate boxes and grid.

Visual inspection confirms the Telugu overlays are visible, the clean PDF has no coordinate grid or numbered boxes, the watermark is prominent, and the original declaration/signature areas remain present and blank. The updated 04a segment is placed at the supplied right-side rectangle; 04b appears close to and may intersect the printed village label/dotted line. Other candidate overlays also remain close to printed text, especially in income rows. These are engineering proposals, not verified placements: no coordinate was promoted to verified, and the 04b/other overlaps require owner review before treating this as an aligned form. Both PDFs remain local diagnostic drafts, not submission-ready documents. The original source PDF is unchanged.

## OCR review-state correction

The document review now shows the active OCR languages beside extraction. Editing a displayed date or localized gender value keeps the original OCR source value intact; normalization occurs when the reviewed value is accepted into the conversation session. Regression tests cover the source text remaining unchanged during edits and the selected-language OCR language display. See the [Increment 3C.4 mobile OCR UX notes](./increment-3c4-mobile-ocr-ux.md).

## Increment 4A.1 validation before final alignment corrections

The following results document the earlier mapping-correction pass; they predate the final 04a/04b coordinate update and the `₹85,000` sample. They are not evidence for the current final alignment changes.

| Command/check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run build` | Passed; existing large-chunk advisory remains |
| `npm test` | Passed: 19 files, 159 tests |
| `npm run test:e2e -- --workers=1` | Passed: 73 tests, including multilingual OCR, conversation, income flow, PDF preview/overflow, QR and public-workflow gating |
| Final targeted Telangana conversation E2E | Passed: 8 tests after the declaring-parent question updates |
| `npm run test:e2e:production` | Passed production build and 5 smoke tests; 1 diagnostics-preview test skipped because its explicit preview flag is not enabled |
| `npm run evaluate:ocr` | Passed: 3 evaluation tests |
| `npm run test:telangana-local` | Passed source checksum, page count, geometry, rotation and no-AcroForm checks; mapping verification remains pending |
| `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm-numbered-coordinate-preview.pdf` | Passed parse/geometry inspection; 1 page, 612 × 792, rotation 0°, no AcroForm fields |
| `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf` | Passed parse/geometry inspection; 1 page, 612 × 792, rotation 0°, no AcroForm fields |
| Targeted unit suite | Passed: 6 files, 84 tests |
| Targeted local Telangana PDF E2E | Passed: 4 tests |
| `git diff --check` | Passed |

## Final alignment correction validation

| Command/check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run build` | Passed; existing large-chunk advisory remains |
| `npm test` | Passed after final changes: 19 files, 160 tests |
| `npm run test:e2e -- --workers=1` | Passed: 73 tests |
| `npm run test:e2e:source -- --workers=1` | Passed after final changes: 4 local Telangana tests |
| `npm run evaluate:ocr` | Passed: 3 evaluation tests |
| `npm run test:e2e:production` | Passed: 5 smoke tests; 1 diagnostics-preview test skipped because its explicit preview flag is not enabled |
| `npm run test:telangana-local` | Passed source checksum, page count, geometry, rotation and no-AcroForm checks; mapping verification remains pending |
| `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm-numbered-coordinate-preview.pdf` | Passed parse/geometry inspection; 1 page, 612 × 792, rotation 0°, no AcroForm fields |
| `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf` | Passed parse/geometry inspection; 1 page, 612 × 792, rotation 0°, no AcroForm fields |
| 2× raster inspection of both generated PDFs | Confirmed numbered boxes/grid only in engineering preview; clean watermark, localized text, grouped currency, and source declaration/signature areas preserved. Potential 04b proximity to printed text remains pending owner review. |
| Source SHA-256 after generation | Still `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522` |
| `git diff --check` | Passed |

## Owner verification required

1. Have a fluent Telugu reviewer verify the full form text, including the opening clause, all income labels, and declaration wording; confirm the English gloss.
2. Confirm that the following first-person address and income details refer to the declaring parent, and resolve the subject of gender and DOB. Do not assign OCR names to either opening blank.
3. Confirm the full ward/village dotted region across both lines and review 04a `(445, 616, 55, 12)` and 04b `(111, 596, 60, 12)`; specifically resolve whether 04b touches or crosses the printed village label/dotted line.
4. Confirm whether the ration-card number and pink/white type are both requested; identify a safe card-type mark area before mapping it.
5. Verify the total candidate field and income rule: period, scope, categories, total, amount-in-words wording, zero/no-income interpretation, and conditions.
6. Review every numbered candidate against the exact-checksum source. Resolve the visible overlap/alignment concerns before coordinate promotion. Keep all unverified coordinates pending.
7. Confirm requiredness, choices, validation formats, OCR eligibility, and the maximum text lengths for every field.
8. Review both outputs in at least two PDF viewers and in print preview at actual size. Verify Telugu shaping, field fit, declaration preservation, and blank signature areas.
9. Give separate explicit approval before any mapping is marked verified or any public government workflow is enabled.

No government workflow was enabled, no signatures were automated, and no government submission, AWS resource, backend, paid API, commit, push, or deployment was performed.
