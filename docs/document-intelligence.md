# Document intelligence and OCR

## Scope and boundary

The public `/apply/demo`, `/telangana-income-certificate-demo` and developer `/dev/document-intelligence` routes share the Tesseract.js browser worker and image preparation. Public OCR is limited to mock-data demonstrations: it creates untrusted document suggestions, not official application data. The user must inspect and explicitly accept selected valid values before the session uses them. All real-form workflows remain gated. QR entry is available separately. OCR accepts image files rather than PDF input; there is no cloud OCR API, backend, or applicant-data persistence.

Before public file selection or native camera capture, the UI warns users to use fictional sample documents only and not to upload real identity cards or sensitive personal documents. OCR runs in this browser; images and recognized text are not sent in application requests. Browser speech has separate privacy considerations and may use an external provider. OCR does not start speech recognition or request microphone access.

## Processing flow

1. The route and lab component are lazy-loaded. Tesseract.js is dynamically imported only when OCR is requested.
2. The lab accepts JPEG/PNG signatures only and rejects empty or over-10-MB files.
3. PNG IHDR and JPEG SOF dimensions are checked before browser image decoding when available. The default configurable decoded-pixel ceiling is 24,000,000 pixels. Decoding is also checked after load.
4. The user can set crop bounds and rotation. The image is cropped, rotated and downscaled to a maximum 2,600-pixel side in a canvas; a small-image and Laplacian sharpness heuristic provide non-calibrated quality warnings.
5. A local worker loads the selected `eng`, `hin` and/or `tel` OCR language assets from this application's origin. `cacheMethod: 'none'` prevents Tesseract language-data caching.
6. The actual engine result, language list, uncalibrated engine confidence, asset-loading duration, recognition duration, image diagnostics, optional word bounds and typed status/error are validated with Zod. Text stays editable in the lab.
7. Public OCR maps only the fields explicitly supported by the selected template, then presents candidates, conflicts and validation warnings for consolidated review. One explicit bulk accept passes reviewed valid candidates to the session engine.
8. Operations are guarded by session, document and run generation. Selecting another image, cancellation, retry, reset or route exit invalidates pending work; clear, refresh and unmount release workers and revoke temporary object URLs.

Extracted text, images and OCR results are not logged, included in a URL, sent to analytics or transmitted in request bodies. Automated Playwright tests assert no applicant content is sent in requests. Same-origin worker, WebAssembly and OCR language-asset downloads are expected.

## Public field mapping and session contract

`src/ocr/field-extraction.ts` parses bilingual labels separately from `src/ocr/document-field-mapper.ts`, which applies explicit `documentField` declarations in the demo template. The generic demo supports full name, date of birth, gender, house number, district and PIN code. The dedicated Telangana preview has a separate ration-card field contract: front/back capture, ration-card number and family-head relationship confirmation, plus address candidates including village, mandal, district, house number and PIN. See [architecture](architecture.md) for capture, regional parsing and merge/retry behavior; field acceptance remains explicit. District is never treated as city, age is not inferred from birth date, and identity documents do not provide income.

Each proposal carries a unique ID, target field, original OCR value, reviewed/normalized value, source document ID, OCR run ID, source type, validation state and document-scoped engine confidence. Document-level confidence is not a field-level probability. Equivalent recognized values may be grouped; values that differ remain conflicts. Different Indic/Latin-script name or district spellings are not transliterated, so a user must select or edit a candidate. Invalid, unresolved and unsupported values are excluded from bulk acceptance.

The session engine stages a candidate batch before committing it, rejects duplicate IDs and multiple selected values for one field, applies shared field validation, preserves existing answers unless replacement is explicitly reviewed, retains provenance and invalidates previous final confirmation. Any failed batch leaves the original session unchanged. OCR results cannot decide field applicability or eligibility.

## Runtime assets and licensing

`scripts/copy-ocr-assets.mjs` copies package assets to ignored `public/ocr/` before `npm run dev` and `npm run build`. The generated directory is not checked in; deployments must install lockfile dependencies and run the preparation script. All copied files are served from the application origin.

| Asset | Compressed/file bytes | Notes |
|---|---:|---|
| Tesseract worker | 111,307 | Tesseract.js 7.0.0 |
| LSTM core variants (3 JS/WASM pairs) | 20,276,951 | Tesseract.js Core 7.0.0; a compatible core pair is selected by the worker |
| English `eng.traineddata.gz` | 2,952,873 | `4.0.0_best_int` |
| Hindi `hin.traineddata.gz` | 1,389,692 | `4.0.0_best_int` |
| Telugu `tel.traineddata.gz` | 1,735,518 | `4.0.0_best_int` |
| English standard `4.0.0` model | 10,923,060 | Optional comparison model |
| Hindi standard `4.0.0` model | 1,401,691 | Optional comparison model |
| Telugu standard `4.0.0` model | 1,744,266 | Optional comparison model |
| **All prepared assets** | **40,535,358 (~38.66 MiB)** | Runtime downloads only the chosen model variant, selected language(s) and required core files |

Tesseract.js and Tesseract.js Core are Apache-2.0. The npm language-data packages are MIT; the trained data is sourced from the Tesseract `tessdata_best` project, which uses Apache-2.0. The local Noto Sans sample fonts are under SIL Open Font License, with notices in `public/fonts/`. Review upstream notices if package or model versions change.

## Browser support and limitations

The lab requires a browser with Web Workers, WebAssembly, Canvas, Blob/object URLs and JPEG/PNG decoding. `createImageBitmap` is preferred with an HTML image fallback. Public mobile capture uses the native phone camera through a user-triggered file input with `capture="environment"`; gallery upload and desktop file selection remain available. No browser live-camera stream is requested. Playwright verifies the file chooser, returned-file handoff, preview and gallery fallback; owner testing confirmed native camera capture and OCR on Motorola Edge 70 Chrome. Other physical devices and browsers have not been independently device-tested.

OCR is fallible. Engine-reported confidence is not a calibrated probability. Quality warnings are heuristics, not image-quality certification. Results must be checked against the source image. Speech recognition has separate privacy behavior and may use an external provider; OCR does not start speech.

## Real OCR smoke measurements

The earlier evaluation ran the real Tesseract engine in Playwright Chromium against generated fixtures, not mocked OCR. Accuracy is normalized character similarity (`1 - Levenshtein distance / max(reference length, extracted length)`) after NFKC normalization, lowercasing and removal of whitespace/punctuation. It measures the entire known fictional reference against OCR output; it is not a field-level accuracy guarantee.

| Fixture and selected OCR language assets | Similarity | Asset/worker load | Recognition |
|---|---:|---:|---:|
| English card, `eng` | 100% | 351 ms | 1,131 ms |
| Hindi bilingual card, `eng + hin` | 100% | 326 ms | 2,598 ms |
| Telugu bilingual card, `eng + tel` | 99.3% | 360 ms | 2,520 ms |

These are measurements from the fixture-paired, one-worker Playwright evaluation, not a benchmark across machines. A later full browser-suite smoke run observed 620/1,751 ms (English), 344/2,659 ms (Hindi), and 403/2,307 ms (Telugu) for model/worker initialization and recognition; these separate-run timings vary with browser scheduling and cache state. Initialization is reported separately from recognition. The earlier Increment 2A Hindi/Telugu numbers were produced by positional fixture selection that did not match the sample order; Increment 2A.1 selects by fixture identity and supersedes those Indic measurements. These synthetic clean-document scores do not establish camera or real-document accuracy. See [the full OCR evaluation](archive/ocr-evaluation.md) for field results, raw output, configuration sweeps and limits.

The general `CandidateValueProvider.propose(context)`, `proposeValueCandidates()` and `acceptValueCandidate()` APIs remain available. Public document integration uses the shared `ValueCandidate` provenance contract and atomic `acceptValueCandidates()` for one reviewed batch.
