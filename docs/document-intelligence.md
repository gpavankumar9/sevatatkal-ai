# Document Intelligence Lab

## Scope and boundary

`/dev/document-intelligence` is a developer-only OCR lab. It accepts JPEG and PNG images, offers generated fictional fixtures, and runs Tesseract.js in a browser Web Worker. OCR is not connected to the public application session, does not create candidate values, and does not populate any form. Public real-form workflows remain gated. There is no QR feature, PDF input, cloud OCR API, backend, or applicant-data persistence.

Before file selection or camera input, the lab displays the fictional-only and browser-processing notice. It does not start speech recognition or request microphone access.

## Processing flow

1. The route and lab component are lazy-loaded. Tesseract.js is dynamically imported only when OCR is requested.
2. The lab accepts JPEG/PNG signatures only and rejects empty or over-10-MB files.
3. PNG IHDR and JPEG SOF dimensions are checked before browser image decoding when available. The default configurable decoded-pixel ceiling is 24,000,000 pixels. Decoding is also checked after load.
4. The user can set crop bounds and rotation. The image is cropped, rotated and downscaled to a maximum 2,600-pixel side in a canvas; a small-image and Laplacian sharpness heuristic provide non-calibrated quality warnings.
5. A local worker loads the selected `eng`, `hin` and/or `tel` model files from this application's origin. `cacheMethod: 'none'` prevents Tesseract language-data caching.
6. The actual engine result, language list, uncalibrated engine confidence, model-loading duration, recognition duration, image diagnostics, optional word bounds and typed status/error are validated with Zod. Text stays editable in the lab.
7. Cancel, clear, refresh and leaving the route invalidate pending operations, release workers and revoke temporary object URLs.

Extracted text, images and OCR results are not logged, included in a URL, sent to analytics or transmitted in request bodies. Automated Playwright observation verified that extraction requests were same-origin and had no request body. Same-origin worker/WASM/model downloads are expected.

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

The lab requires a browser with Web Workers, WebAssembly, Canvas, Blob/object URLs and JPEG/PNG decoding. `createImageBitmap` is preferred with an HTML image fallback. The camera button uses the standard file input `capture` hint; browser/device behavior varies and an upload button is always available. Automated verification used Playwright Chromium; Safari, Firefox and physical mobile camera flows have not been independently device-tested.

OCR is fallible. Engine-reported confidence is not a calibrated probability. Quality warnings are heuristics, not image-quality certification. Results must be checked against the source image. Speech recognition has separate privacy behavior and may use an external provider; OCR does not start speech.

## Real OCR smoke measurements

The real Tesseract engine was run in Playwright Chromium against generated fixtures, not mocked OCR. Accuracy is normalized character similarity (`1 - Levenshtein distance / max(reference length, extracted length)`) after NFKC normalization, lowercasing and removal of whitespace/punctuation. It measures the entire known fictional reference against OCR output; it is not a field-level accuracy guarantee.

| Fixture and selected models | Similarity | Model/worker load | Recognition |
|---|---:|---:|---:|
| English card, `eng` | 100% | 351 ms | 1,131 ms |
| Hindi bilingual card, `eng + hin` | 100% | 326 ms | 2,598 ms |
| Telugu bilingual card, `eng + tel` | 99.3% | 360 ms | 2,520 ms |

These are measurements from the fixture-paired, one-worker Playwright evaluation, not a benchmark across machines. A later full browser-suite smoke run observed 620/1,751 ms (English), 344/2,659 ms (Hindi), and 403/2,307 ms (Telugu) for model/worker initialization and recognition; these separate-run timings vary with browser scheduling and cache state. Initialization is reported separately from recognition. The earlier Increment 2A Hindi/Telugu numbers were produced by positional fixture selection that did not match the sample order; Increment 2A.1 selects by fixture identity and supersedes those Indic measurements. These synthetic clean-document scores do not establish camera or real-document accuracy. See [the full OCR evaluation](ocr-evaluation.md) for field results, raw output, configuration sweeps and limits.

## Increment 2B integration contract

The shared session already exposes `CandidateValueProvider.propose(context)`, `ValueCandidate { id, fieldId, value, source, confidence? }`, `proposeValueCandidates()` and `acceptValueCandidate()`. OCR output should be mapped to proposals by a separately reviewed, typed mapper. Do not have the OCR provider mutate session fields.

Before integration, resolve these cases explicitly:

- **Confidence policy:** engine confidence is not calibrated; establish script/field-specific thresholds and retain human review.
- **Duplicate candidate IDs:** generate deterministic unique IDs per OCR run/field and define replace-versus-append behavior.
- **Conflicting values:** keep proposals visible and never overwrite existing confirmed/user-provided values automatically.
- **Stale results:** associate async work with a session/run generation and ignore output after a newer scan, cancellation, route exit or reset.
- **Reset cancellation:** cancel/terminate OCR on reset and invalidate any in-flight recognition before it can propose values.
- **Confirmed values:** preserve user-confirmed values and require explicit user acceptance to replace one.
- **Applicability and validation:** pass candidates through field validation and the shared engine's applicable-field rules; OCR cannot decide eligibility.

No parts of that integration are implemented in Increment 2A.
