# Increment 2A.1 — OCR Accuracy Evaluation

## Scope and method

This is a diagnostic evaluation only. OCR stays in the browser, public application fields are not populated, and none of these field comparisons create trusted values or proposals. The evaluation uses synthetic canvas-generated fixtures and the real locally hosted Tesseract.js worker; the benchmark is not mocked. No real identity documents, remote OCR calls or paid services are used.

The opt-in suite is `npm run evaluate:ocr`. It runs a sequential Playwright Chromium matrix and saves full run data as a Playwright attachment. Measurements below are from one Windows development machine and are not cross-device benchmarks.

- Character similarity is `1 - Levenshtein distance / max(reference length, extracted length)` after NFKC, lowercasing and removal of punctuation/whitespace.
- Field exact-match accuracy is exact fields divided by all ground-truth fields in scope. Field extraction coverage is nonempty parsed fields divided by ground-truth fields in scope. Missing fields are not exact matches.
- Field parsing uses labels and extracted OCR text only. Ground truth is used after parsing for comparison; it is never substituted into OCR output.
- “Wrong high-confidence” counts extracted/missing field mismatches while the whole-page Tesseract score is at least 80/100. That engine score is uncalibrated and is not a field-level probability.

## Fixture-paired full-page baseline

All full-page rows use the best-integer model, automatic page segmentation (PSM 3), original color, 1× scale and the fixture's reviewed rotation setting.

| Fixture | Languages | Character similarity | Exact fields | Coverage | Engine score | Wrong fields at score ≥80 | Model init | Recognition |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| English card | `eng` | 100% | 6/6 | 6/6 | 95 | 0 | 351 ms | 1,131 ms |
| Hindi card | `eng+hin` | 100% | 6/6 | 6/6 | 94 | 0 | 326 ms | 2,598 ms |
| Telugu card | `eng+tel` | 99.3% | 6/6 | 6/6 | 95 | 0 | 360 ms | 2,520 ms |
| Address proof | `eng` | 100% | 4/4 | 4/4 | 95 | 0 | 295 ms | 1,102 ms |
| Low-quality rotated English | `eng` | 100% | 5/5 | 5/5 | 95 | 0 | 0 ms* | 614 ms |
| Held-out compact two-column | `eng` | 100% | 6/6 | 6/6 | 95 | 0 | 0 ms* | 800 ms |
| Held-out rotated Telugu, correction 90° | `eng+tel` | 98.1% | 6/6 | 6/6 | 95 | 0 | 329 ms | 1,330 ms |

`0 ms*` means the same model/worker configuration was already initialized in this page session. Initialization time is reported separately from recognition and should not be compared without considering cache/session state.

The previous Increment 2A Indic scores (57.3% Hindi and 54.1% Telugu) are superseded. Their browser test selected samples by list position, but its expected fixture order differed from the UI order. Increment 2A.1 selects each sample by fixture identity and evaluates the actual paired reference. The earlier 81.7% English figure is also superseded by this re-run.

## Raw OCR output versus synthetic reference

The following are verbatim unedited outputs from the full-page baseline. Blank lines and line grouping are Tesseract output, not ground-truth substitutions.

### English card

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID
PRACTICE INFORMATION CARD

Full name: Meera Example

Date of birth: 14/02/1992

Gender: Woman

Address: 17 Fictional Lane, Sample Town

District: Demo District

PIN code: 000000
```

### Telugu card

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID
PRACTICE INFORMATION CARD

పూర్తి పేరు: మీరా ఉదాహరణ

Full name: Meera Example

పుట్టిన తేదీ: 14/02/1992

Date of birth: 14/02/1992

లింగం: మహిళ

Gender: Woman

చిరునామా: 17 కల్పిత వీధి, నమూనా పట్టణం

Address: 17 Fictional Street, Sample Town
జిల్లా: నమూనా జిల్లా
District: Demo District

పిన్‌ కోడ్‌: 000000

PIN code: 000000
```

### Hindi card

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID
PRACTICE INFORMATION CARD

पूरा नाम: मीरा उदाहरण

Full name: Meera Example

जन्म तिथि: 14/02/1992

Date of birth: 14/02/1992

लिंग: महिला

Gender: Woman

पता: 17 काल्पनिक मार्ग, नमूना नगर

Address: 17 Fictional Road, Sample Town

जिला: नमूना जिला

District: Demo District

पिन कोड: 000000

PIN code: 000000
```

### Address proof

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID

PRACTICE ADDRESS SHEET — NOT PROOF OF RESIDENCE

Full name: Ravi Example

Address: 42 Practice Road, Sample Town

District: Demo District

PIN code: 000000
```

### Low-quality rotated English

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID

PRACTICE INFORMATION CARD

Full name: Tara Sample

Date of birth: 03/11/1988

Address: 9 Example Street, Sample Town
District: Demo District

PIN code: 000000
```

### Held-out compact two-column

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID

COMPACT PRACTICE RECORD

Full name: Asha Nair Date of birth: 09/08/1987

Gender: Woman Address: 63B Cypress Walk

District: Riverbend District PIN code: 682001
```

The compact layout joins adjacent fields on the same line. The parser now detects those adjacent labels without changing OCR output; this fixture evaluates at 6/6 exact fields and 6/6 coverage.

### Held-out rotated Telugu, corrected at 90°

```text
FICTIONAL SAMPLE — NOT A GOVERNMENT ID

PRACTICE INFORMATION CARD

పూర్తి పేరు: కిరణ్‌ నమూనా

పుట్టిన తేదీ: 21/06/1990

లింగం: పురుషుడు
చిరునామా: 8-4 కల్పిత రహదారి
జిల్లా: సూర్య జిల్లా

పిన్‌ కోడ్‌: 500081
```

## Configuration comparisons

### Language models

Each comparison uses the matching bilingual fictional card and the same full-page PSM 3 setup.

| Fixture | Model languages | Character similarity | Exact fields | Coverage |
|---|---|---:|---:|---:|
| Hindi bilingual | `eng+hin` | 100% | 6/6 | 6/6 |
| Hindi bilingual | `eng` | 70.6% | 1/6 | 1/6 |
| Hindi bilingual | `hin` | 39.3% | 0/6 | 0/6 |
| Telugu bilingual | `eng+tel` | 99.3% | 6/6 | 6/6 |
| Telugu bilingual | `eng` | 66.2% | 1/6 | 1/6 |
| Telugu bilingual | `tel` | 42.3% | 0/6 | 0/6 |

For these mixed-script templates, selecting both the language used for labels and the native-script language performed best. Single-language recognition omitted or misrecognized fields expected in the other script.

### Image preprocessing and scale

| Fixture | Original | Grayscale | Contrast | Adaptive threshold |
|---|---:|---:|---:|---:|
| English card | 100% chars; 6/6 fields | 100%; 6/6 | 100%; 6/6 | 96.5%; 6/6 |
| Hindi bilingual | 100%; 6/6 | 100%; 6/6 | 100%; 6/6 | 98.5%; 6/6 |
| Telugu bilingual | 99.3%; 6/6 | 99.3%; 6/6 | 99.3%; 6/6 | 91.5%; 6/6 |
| Held-out compact | 100%; 6/6 | 100%; 6/6 | 100%; 6/6 | 96.2%; 6/6 |

Grayscale and contrast did not improve exact fields on these clean synthetic cards. Adaptive threshold reduced character similarity, especially for Telugu. Scaling the compact fixture to 1.5× and 2× retained 6/6 fields and 100% character similarity but increased observed recognition time from 800 ms at 1× to 1,009 ms and 1,247 ms, respectively. Do not upscale clean images by default; try it only when source text is genuinely small.

The held-out lighting fixture uses a simple generated gradient, not photographic glare or shadows. These results do not establish preprocessing behavior on camera images.

### Page segmentation and known-region crops

| Fixture | Segmentation | Character similarity | Field evaluation |
|---|---|---:|---:|
| English card | PSM 3 automatic | 100% | 6/6 |
| English card | PSM 6 single block | 81.7% | 6/6 |
| English card | PSM 11 sparse text | 81.7% | 6/6 |
| Hindi bilingual | PSM 3 automatic | 100% | 6/6 |
| Hindi bilingual | PSM 6 single block | 88.9% | 6/6 |
| Hindi bilingual | PSM 11 sparse text | 88.2% | 6/6 |
| Telugu bilingual | PSM 3 automatic | 99.3% | 6/6 |
| Telugu bilingual | PSM 6 single block | 88.3% | 6/6 |
| Telugu bilingual | PSM 11 sparse text | 88.3% | 6/6 |

PSM 3 is the best full-page choice in this sample. PSM 7 was also tested with explicit name-line crops. The compact English crop returned `| Full name: Asha Nair` and matched the name (1/1 in the scoped field check). The English card returned `| Full name: Meera Example |` and matched after stripping surrounding layout punctuation. Equivalent Hindi/Telugu crops returned `| न Ha - 1 |` and `| we > i = I |`, respectively, and did not yield an exact name. Region cropping with PSM 7 is not a general Indic solution; retain the full-page result for review.

### Rotation correction

On the held-out rotated Telugu card, unchanged language/model/preprocessing/PSM settings produced:

| Rotation | Character similarity | Exact fields | Coverage |
|---:|---:|---:|---:|
| 0° | 98.1% | 6/6 | 6/6 |
| 90° | 98.1% | 6/6 | 6/6 |
| 180° | 6.3% | 0/6 | 0/6 |
| 270° | 6.3% | 0/6 | 0/6 |

The lab's fixture-specific suggested correction is 90° for this Telugu holdout and 270° for the existing low-quality English sample. Rotation direction cannot be inferred safely from the file alone; users must inspect the preview and verify output. The 90° Telugu case was re-run independently and returned all six ground-truth fields, 98.1% character similarity and a whole-page engine score of 95/100.

### Model size and speed trade-off

Both packaged variants loaded with the same LSTM-only engine. The larger standard 4.0.0 variant did not improve the clean fixtures' exact fields or character score; its run matched the best-integer model in this sample.

| Language model | Best integer | Standard 4.0.0 |
|---|---:|---:|
| English | 2,952,873 bytes | 10,923,060 bytes |
| Hindi | 1,389,692 bytes | 1,401,691 bytes |
| Telugu | 1,735,518 bytes | 1,744,266 bytes |

On single observed runs, best-integer vs standard initialization/recognition times were English 351/1,131 ms vs 558/1,452 ms; Hindi 326/2,598 ms vs 629/3,262 ms; Telugu 360/2,520 ms vs 647/3,106 ms. This is not enough repeated data to claim a general performance ratio; the standard model is slower in these runs, its English model is about 3.7× larger and it showed no accuracy gain. Keep best-integer as the default. No separate float `tessdata_best` model was added; it is not present in the installed local language-data packages used by this project.

Across the fixture-paired full-page baseline, no wrong/missing field occurred with a whole-page score ≥80. That is a small synthetic sample, not a calibration result. The UI labels confidence as uncalibrated, shows missing/wrong field comparisons for known fictional samples, and never uses this evaluation to fill public forms.

## Additional fixture design

Two held-out fictional fixtures are kept separate from the primary sample set:

- **Compact two-column English:** different names and address, smaller font, adjacent labels sharing lines.
- **Rotated Telugu under uneven lighting:** different Telugu name/address, different font size, generated illumination gradient and non-default rotation.

These are not identities, documents or realistic government templates. They broaden synthetic layout coverage but do not model handwriting, camera blur, glare, skew, compression artifacts or physical capture.

## Recommendations

| Input profile | Recommended diagnostic setup | Rationale and guardrail |
|---|---|---|
| Clean English full page | `eng`, best-integer, PSM 3, original color, 1× | 6/6 fields in the synthetic English card; grayscale/contrast added no exact-field gain. |
| English/Hindi mixed page | `eng+hin`, best-integer, PSM 3, original color, 1× | `eng` or `hin` alone sharply reduced measured coverage/accuracy. |
| English/Telugu mixed page | `eng+tel`, best-integer, PSM 3, original color, 1× | The mixed model recognized both label/value scripts; Telugu-only and English-only did not. |
| Address-style page | `eng`, best-integer, PSM 3, original color, 1× | 4/4 applicable fictional fields on the address fixture. |
| Small text | Try 1.5× only after comparing; keep source preview visible | 2× increased latency without improving the clean compact sample. |
| Rotated page | Inspect, choose rotation, then compare raw text and fields | Different samples needed different rotation choices; do not silently assume one angle. |
| Single known line | Crop visibly and try PSM 7 as a diagnostic only | English name lines matched; Hindi/Telugu name lines did not. It does not replace full-page OCR. |
| Uneven/photographic input | No automatic best preprocessing established | Test original, grayscale and contrast side-by-side; keep uncertain values for manual review. |

## Increment 2B recommendation

The tested clean synthetic profiles meet the 95% exact-field target with correctly selected languages and orientation. That target is not met for every configuration (wrong language, wrong rotation and Indic single-line crops all failed), and the fixtures do not establish real-document or camera accuracy. The resulting design recommendation was to integrate OCR only as a candidate source requiring explicit human review, preserve original text/provenance, reject ambiguous/missing values, and independently validate each real document mapping before any public workflow is enabled. Increment 2B implements that review-gated contract only in the fictional demo; it does not enable any real application or automatic acceptance.

No public session integration, QR behavior, AWS resources, commits or pushes were introduced.
