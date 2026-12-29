# Increment 4A — Telangana Income Certificate Form Review

## Readiness decision

This increment verifies the local source identity and prepares a **developer-only numbered coordinate preview** and a fictional demonstration copy of the original PDF. It does **not** verify the Telugu field meanings, required/optional status, official income rules, or the 21 proposed coordinate boxes. All 21 mappings remain `pending`; the government form remains unavailable to the public. Do not treat either generated PDF as an application or submit it.

The original PDF is in the ignored `local-forms/` directory. The source and derived artifacts are not included in Git. Confirm permission to redistribute the official PDF or its rendered page before sharing these local files.

## Source verification

| Check | Result |
|---|---|
| Local source | `local-forms/IncomeGeneralApplicationForm.pdf` |
| Configured source URL | [Telangana CCLA Income General Application Form](https://ccla.telangana.gov.in/pdf/downloadForms/7.Income%20General%20Application%20Form.pdf) |
| Local SHA-256 | `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522` |
| Current URL SHA-256 | Matches the local file |
| Size | 54,251 bytes |
| Page structure | 1 page; 612 × 792 PDF points; rotation 0° |
| Interactive form | No AcroForm fields |
| Text extraction | 158 text items found, but legacy Telugu characters are not reliable for transcription |

`npm run test:telangana-local` passed checksum, page count, geometry, rotation and AcroForm checks. `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm.pdf` confirmed the values above. These checks do not certify label meaning or field placement.

## Local visual evidence and generated files

The source page was rendered locally for visual inspection. The numbered preview uses the existing 21 candidate boxes in top-to-bottom, left-to-right order, red coordinate grid lines, and fictional values. The marked PDF is a diagnostic copy of the original, not an accepted or completed government application.

The source-page render, numbered preview image, original source PDF, and fictional demonstration PDF remain under the ignored local `local-forms/` directory. They were reviewed locally and are intentionally excluded from Git; the screenshots and generated PDFs are not distributed with this report.

- The sample values are synthetic. The two opening blanks contain unassigned fictional placeholders; no name or relationship is inferred.
- The source page is retained as-is beneath the diagnostic overlays. The preview does not fill the unmapped total, declaration, or signature areas.

## Field mapping matrix

Coordinates are existing **proposals**, in PDF points from the lower-left of page 1 (`x, y, width, height`). The order below matches the numbers in the preview. English meanings and Telugu questions are the current developer-template wording, not an authoritative translation. Requiredness and official semantics remain unverified.

| # | Original PDF label / candidate English meaning | Internal field ID | Current Telugu question / prompt | Current validation and requiredness | OCR eligibility | Candidate PDF box | Verification |
|---:|---|---|---|---|---|---|---|
| 01 | Opening sentence, first blank; exact phrase and role unresolved | `opening-blank-1` | పేరు/సంబంధ పాత్ర నిర్ధారించబడలేదు; కల్పిత స్థానపదం లేదా దాటవేత | Single-line text; demo permits skip; official requiredness unknown | No; do not map a document name to this blank | p1 `(115, 635, 170, 12)` | Pending |
| 02 | Opening sentence, second blank; exact phrase and role unresolved | `opening-blank-2` | పేరు/సంబంధ పాత్ర నిర్ధారించబడలేదు; కల్పిత స్థానపదం లేదా దాటవేత | Single-line text; demo permits skip; official requiredness unknown | No; do not map a document name to this blank | p1 `(310, 635, 125, 12)` | Pending |
| 03 | `మండలములోని` — candidate mandal | `mandal` | మీరు ఏ మండలంలో నివసిస్తున్నారు? | Single-line text; requiredness unknown | No current OCR field mapping | p1 `(225, 616, 145, 12)` | Pending |
| 04 | `వార్డు / గ్రామములో` — candidate ward or village | `ward-village` | మీ వార్డు లేదా గ్రామం పేరు ఏమిటి? | Single-line text today; visible region may be longer/multiline; requiredness unknown | No current OCR field mapping | p1 `(445, 616, 50, 12)` | Pending |
| 05 | `నెంబరు గల ఇంటిలో` — candidate house number | `house-number` | మీ ఇంటి నంబర్ ఏమిటి? | Text; no form-specific pattern configured; requiredness unknown | Yes, candidate only; explicit review/accept required | p1 `(265, 596, 135, 12)` | Pending |
| 06 | `గులాబీ / తెలుపు రేషన్ కార్డు` — ration-card wording; number/type meaning needs confirmation | `ration-card-number` | మీ రేషన్ కార్డు నంబర్ ఏమిటి? | Text; this question may not match the printed wording; requiredness unknown | No current OCR field mapping | p1 `(215, 576, 115, 12)` | Pending |
| 07 | `ఆదాయము సంవత్సరమునకు` — candidate annual income in figures | `annual-income-figures` | మీ మొత్తం వార్షిక ఆదాయం ఎన్ని రూపాయలు? | Demo currency parser: non-negative whole rupees, valid grouping and safe integer; requiredness and income scope unknown | No current OCR field mapping | p1 `(395, 555, 95, 12)` | Pending |
| 08 | `అక్షరాలా` — candidate annual income in words | `annual-income-words` | ఫారంలో కనిపించాల్సిన విధంగా మీ వార్షిక ఆదాయాన్ని అక్షరాలలో రాయండి. | Single-line text; demo checks consistency against the figures; official wording and requiredness unknown | No current OCR field mapping | p1 `(170, 536, 195, 12)` | Pending |
| 09 | `నిమిత్తము` — candidate certificate purpose | `certificate-purpose` | మీకు ఈ ధ్రువపత్రం ఎందుకు అవసరం? | Single-line text; requiredness unknown | No current OCR field mapping | p1 `(165, 516, 100, 12)` | Pending |
| 10 | `లింగము` — candidate gender | `gender` | మీ లింగం ఏమిటి? | Shared gender normalization; official choices and requiredness unknown | Yes, candidate only; explicit review/accept required | p1 `(150, 476, 65, 12)` | Pending |
| 11 | `పుట్టిన తేది` — candidate date of birth | `date-of-birth` | మీ పుట్టిన తేదీ ఏమిటి? DD-MM-YYYY; ఉదా. 14-02-1992 | Demo DMY input, ISO internal value, rejects future or >120-year ages; official requiredness unknown | Yes, candidate only; explicit review/accept required | p1 `(275, 476, 45, 12)` | Pending |
| 12 | `లోకాలిటి / ల్యాండ్ మార్క్` — candidate locality or landmark | `locality-landmark` | మీ ప్రాంతం లేదా దగ్గరలో ఉన్న గుర్తింపు స్థలం ఏమిటి? | Single-line text; requiredness unknown | No current OCR field mapping | p1 `(425, 476, 75, 12)` | Pending |
| 13 | `జిల్లా` — candidate district | `district` | మీ జిల్లా ఏమిటి? | Text; PDF text-fit preflight rejects overflow; requiredness unknown | Yes, candidate only; explicit review/accept required | p1 `(140, 452, 75, 12)` | Pending |
| 14 | `పిన్ కోడ్` — candidate PIN code | `pin-code` | మీ పిన్ కోడ్ ఏమిటి? | Demo requires a complete six-digit value; never pads missing digits; official requiredness unknown | Yes, candidate only; explicit review/accept required | p1 `(270, 452, 65, 12)` | Pending |
| 15 | `భూముల నుండి మరియు భవనముల నుండి` — candidate land/building income | `land-building-income` | భూమి లేదా భవనాల నుండి మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు? | Demo non-negative whole-rupee amount; category scope/period unknown | No current OCR field mapping | p1 `(375, 415, 100, 12)` | Pending |
| 16 | `వ్యాపారము రీత్యా` — candidate business description | `business-description` | మీరు ఏ వ్యాపారం చేస్తారు? | Demo-only conditional single-line text; official condition/requiredness unknown | No current OCR field mapping | p1 `(120, 398, 120, 12)` | Pending |
| 17 | `వ్యాపారము రీత్యా` — candidate business income | `business-income` | వ్యాపారం ద్వారా మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు? | Demo-only conditional non-negative whole-rupee amount; official scope/period unknown | No current OCR field mapping | p1 `(375, 395, 100, 12)` | Pending |
| 18 | `భార్యాభర్తలకు కలిపి జీతము రీత్యా` — candidate combined spouse salary income | `salary-income` | కలిపిన వార్షిక జీతం ఆదాయం ఎన్ని రూపాయలు? | Demo non-negative whole-rupee amount; included persons and period unknown | No current OCR field mapping | p1 `(375, 375, 100, 12)` | Pending |
| 19 | `రోజు కూలి రీత్యా` — candidate daily-wage description | `daily-wage-description` | మీరు ఏ రోజు కూలి పని చేస్తారు? | Demo-only conditional single-line text; official condition/requiredness unknown | No current OCR field mapping | p1 `(120, 358, 115, 12)` | Pending |
| 20 | `రోజు కూలి రీత్యా` — candidate daily-wage income | `daily-wage-income` | రోజువారీ కూలి పని ద్వారా మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు? | Demo-only conditional non-negative whole-rupee amount; official scope/period unknown | No current OCR field mapping | p1 `(375, 355, 100, 12)` | Pending |
| 21 | `మరియు ఇతర మార్గముల ద్వారా` — candidate other-source income | `other-income` | ఇతర వనరుల నుండి మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు? | Demo non-negative whole-rupee amount; source details and period unknown | No current OCR field mapping | p1 `(375, 335, 100, 12)` | Pending |

The following inventory items have no candidate PDF box and are not auto-filled:

| Original PDF field / developer-only item | Internal ID | Telugu question / treatment | Validation, OCR and mapping status |
|---|---|---|---|
| Printed `మొత్తము` — candidate total | `income-total` | No conversational question; derived value | Current demo sums the five configured categories and compares the result with `annual-income-figures`. No PDF destination or official calculation rule is verified. |
| Full declaration paragraph | `declaration` | Not collected as a field; leave source text untouched | Protected; no OCR, voice, or PDF overlay mapping. |
| Applicant signature | `applicant-signature` | No question | Protected and blank; no automated signature. |
| Parent/guardian signature | `guardian-signature` | No question | Protected and blank; no automated signature. |
| No confirmed printed field/box | `other-income-description` | `ఈ ఇతర ఆదాయానికి మూలం ఏమిటి?` | Developer diagnostic only; conditional on a positive other-income amount; no OCR or PDF mapping. |
| No confirmed printed fields/boxes | `business-income-present`, `daily-wage-income-present` | Demo yes/no branching controls | Fictional test controls only; not source-form fields and not included in the original-PDF preview. |

## OCR-to-question handoff

The shared browser-local OCR mapper currently exposes suggestions only for the five `documentField` IDs in rows 05, 10, 11, 13 and 14. A valid candidate can skip its conversation question only after the user explicitly accepts it in review. This is existing fictional/demo behavior, not authorization to populate the government form. No OCR `name` mapping is assigned to either unresolved opening blank. Other fields, including mandal, ward/village, ration-card, locality, income and purpose, have no current OCR mapping.

## Income and conditional behavior

The current diagnostic model sums `land-building-income`, `business-income`, `salary-income`, `daily-wage-income` and `other-income`; an explicitly inapplicable category is treated as zero. It reports whether the sum equals the declared annual figure. Its parser accepts non-negative whole-rupee amounts with supported Indian digit grouping and rejects unsafe integers. These are implementation facts, **not verified government rules**. The demonstration uses ₹20,000 + ₹15,000 + ₹30,000 + ₹15,000 + ₹0 = ₹80,000; this is only an internally consistent fictional test case.

Business and daily-wage yes/no controls, and the rule to ask for a description only when the corresponding amount is positive, exist only in the developer diagnostic journey. The other-income description is also diagnostic-only. A Telugu reviewer/owner must confirm the printed wording, period, applicant/household scope, category inclusions, zero/no-income semantics, formula, and any official conditional questions before any of these behaviors can represent the form.

## PDF fit and Telugu rendering findings

- The fictional district value `రంగారెడ్డి` fits the current 75 × 12 point candidate box in the generated preview. A long value (`Rangareddy District of Telangana`) is rejected by the renderer instead of being clipped. The box is still a proposal; this test does not establish the maximum official district label or approve its coordinates.
- Standard-font PDF text now uses a 2-point horizontal inset consistent with its preflight width reserve. The browser-rendered Indic overlay retains its internal padding and bounded fit check. A regression test verifies the standard-font text begins inside the mapping box.
- The preview visually renders the sample Telugu overlays with the bundled Noto fonts. These values are raster image overlays, not searchable/selectable Telugu PDF text. The local visual check used one PDF rasterizer; a Telugu-reading reviewer and additional PDF viewers/printers have not been tested.
- Keep close/tight candidate boxes under review, especially the 50 × 12 point ward/village proposal, the 45 × 12 point date proposal, and the business/daily-wage description boxes. No coordinate was enlarged or moved.
- The form's printed total line, declaration and signature regions remain unfilled. The 21 coordinate proposals in `src/templates/telangana/income-certificate.ts` were not changed and remain `pending`.

## Validation

Results for the completed run are recorded here before owner review:

| Command | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run build` | Passed; Vite reports the existing large-chunk advisory |
| `npm test` | Passed: 17 files, 150 tests |
| `npm run test:e2e` | Passed: 73 tests, including multilingual OCR, conversation, QR, PDF and mobile regressions |
| `npm run test:e2e:production` | Passed: 5 tests; the diagnostics-preview test was skipped because its explicit preview flag is not enabled |
| `npm run evaluate:ocr` | Passed: all 3 evaluation tests; multilingual local fixture and holdout checks completed |
| `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm.pdf` | Passed: source metadata and pending mapping status confirmed |
| `npm run inspect-pdfs -- local-forms\IncomeGeneralApplicationForm-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf` | Passed: 1 page, 612 × 792 points, rotation 0°, no AcroForm fields |
| `npm run test:telangana-local` | Passed |
| Targeted PDF contract/mapping tests | Passed: 10 tests |
| Targeted local PDF and Telugu-fit E2E tests | Passed: 2 tests after the final status-copy change |
| `git diff --check` | Passed |

## Owner verification required before any government workflow

1. Have a fluent Telugu reader transcribe and approve the full printed application, including the opening clause, annual-income paragraph, declaration, and every label. Confirm the English gloss against that reading.
2. Resolve the roles of opening blanks 01–02. Until then, do not infer a person or relationship and do not route OCR names to them.
3. Confirm whether row 04 is one multiline ward/village field and mark its full printable region.
4. Clarify whether row 06 requests a ration-card number, color/type, or both; update the question only after approval.
5. Confirm exact required/optional status, acceptable choices and input formats for every field.
6. Confirm all 21 numbered boxes against the exact checksum-verified source; review the near-label/short boxes, district maximum, date format, and Telugu fit at actual print size. Record approvals and evidence per field.
7. Confirm annual income period/scope, categories, total formula, amount-words consistency, the placement of the printed total, and business/daily-wage/other-income conditions.
8. Identify whether a separate other-income description exists and where it belongs. Verify declaration/signature bounds and keep them protected.
9. Review the rendered PDF in at least two viewers and on a physical print or print preview. Approve date/amount formats, Telugu shaping, legibility, clipping, search/copy behavior, and whether raster overlays are acceptable.
10. Give explicit owner approval for any semantic/coordinate status promotion and a separate approval before enabling a public government workflow.

Until these decisions are recorded, the only generated output remains the local, watermarked fictional demonstration preview. There is no government portal submission, real applicant data, backend, paid service, or new AWS resource.
