# Cost Analysis

The application and OCR lab are frontend-only and have no required backend resources or metered OCR API.

- AWS account: Free account, subject to current AWS terms
- Amplify plan: Basic
- Baseline target: $0 for a static frontend deployment
- Bedrock, Transcribe, Polly and remote OCR APIs are excluded
- Tesseract.js and language data are open-source packages with no per-request fees; browser CPU, memory and same-origin download bandwidth are the operational costs
- The generated OCR runtime assets total approximately 38.66 MiB: about 19.34 MiB of three WebAssembly core variants, a 111 KiB worker, and 19.2 MiB across two compressed model sets. The default best-integer set is about 5.80 MiB; the optional standard 4.0.0 set is about 13.42 MiB. The browser requests only the selected variant, language models and compatible core assets.
- Optional usage must be measured and cost-capped before enablement

Any AWS deployment requires approval and must be recorded with actual usage and cleanup options.
