# Increment 2C.2.3 validation

## Summary

This increment improves multilingual date and spoken-value normalization, income-description validation, fictional PDF formatting and pagination, and Telugu calibration diagnostics. It also integrates a browser-independent playback fallback controller for explicitly configured, same-origin local recordings.

The shared conversation engine remains in use. Browser text-to-speech is attempted first with the selected language; after unavailable language voice, exhausted retry, timeout, or synthesis error, the controller attempts the recording configured for that stable question ID and language. Recognition starts only after successful playback completion. Playback is stopped on pause, reset, language change, repeat, question change, and component disposal. If no recording exists or playback fails, the question remains visible with text and tap-to-speak options; session answers are not changed.

No recording has been supplied or configured. The local adapter and fallback sequencing are verified with mocked browser tests only. No real-device recording playback has been verified. See the [audio recording inventory](audio-recording-inventory.md) for all required Telugu files and the rights/size review process.

## Validation results

| Command | Result | Evidence |
| --- | --- | --- |
| `npm run lint` | PASS | Oxlint completed with no findings. |
| `npm run build` | PASS | TypeScript project build and Vite production build completed. Vite still warns that two generated chunks exceed 500 kB. |
| `npm run test` | PASS | 16 test files, 111 tests passed. Includes mocked local audio lifecycle and question playback fallback cases. |
| `npm run test:e2e` | PASS | 56 Playwright tests passed, including OCR, PDF, conversation, language, mobile, and Telangana regressions. |
| `npm run evaluate:ocr` | PASS | 3 browser evaluation tests passed. The recommended multilingual path reached 100% English and Hindi character similarity and 99.3% Telugu; the held-out rotated Telugu fixture reached 98.1%. Required fields were extracted with 100% exact field accuracy and coverage on those paths. |
| `npm run test:telangana-local` | PASS | Local PDF checksum, page count, geometry, rotation, and no-AcroForm-field invariants matched. This does not constitute mapping verification. |
| `npm run inspect-pdfs` | PASS | The local source PDFs parsed; all real-form mapping verification remains pending. |
| `git diff --check` | PASS | No whitespace errors. |
| Screenshot/calibration browser tests | PASS | Two targeted Playwright tests generated the desktop/mobile screenshots and original-PDF calibration evidence listed below. |

OCR results are fixture and browser-run evidence, not a guarantee of accuracy on real applicant documents. Use fictional information only.

## Generated owner-review artifacts

The following artifacts are in ignored `test-results/`; the local government source PDF was not added to the repository.

- [Desktop homepage screenshot](<../test-results/readiness-capture-desktop-and-mobile-product-screenshots/sevatatkal-desktop.png>)
- [Mobile form-library screenshot](<../test-results/readiness-capture-desktop-and-mobile-product-screenshots/sevatatkal-mobile.png>)
- [Desktop document-integration screenshot](<../test-results/readiness-capture-desktop-and-mobile-product-screenshots/sevatatkal-document-integration-desktop.png>)
- [Mobile document-integration screenshot](<../test-results/readiness-capture-desktop-and-mobile-product-screenshots/sevatatkal-document-integration-mobile.png>)
- [Telangana calibration-ready screen](<../test-results/telangana-local-source-ren-4f8ee-and-never-a-completed-draft/telangana-2c2-3-calibration-pdf-ready.png>)
- [Original-PDF calibration output](<../test-results/telangana-local-source-ren-4f8ee-and-never-a-completed-draft/telangana-2c2-3-original-calibration.pdf>)

The calibration test checked one-page US Letter dimensions, zero AcroForm fields, calibration-only text, absence of actual-draft controls, and invalidation after edits. The test also rejects mapped-field overflow. The protected 21 pending coordinate proposals were not changed.

## Changes covered

- Date parsing now recognizes the supplied English, Hindi, and Telugu month forms and handles month-first spoken dates without expanding a mixed spoken/numeric year incorrectly.
- Spoken amount parsing rejects ambiguous or malformed values rather than guessing; mixed spoken/numeric PINs and the listed Telugu amount examples have focused unit coverage.
- Positive business, daily-wage, and other-income values require a meaningful source description, while zero-value conditional branches remain skipped.
- Fictional PDF output formats dates, choices, booleans, and currency for the selected document language and paginates longer reviews. The image-based overlay text is still not searchable or screen-reader accessible.
- Calibration rendering fits readable Indic text where it can and explicitly rejects values that still overflow. No verified PDF coordinates were edited.
- The new local audio adapter validates the same-origin asset path, language folder, stable question ID, and supported extension; it loads lazily, times out after 60 seconds, and cleans up ended, timed-out, or cancelled playback.
- The new playback controller serializes browser synthesis and local audio, guards stale callbacks, supports repeat/cancel, and hands control to recognition only after playback completion.

## Manual retest checklist

Real-device checks remain outstanding. After owner-approved recordings are supplied and configured:

1. In Edge, check whether a matching `te-IN` voice is available; play Telugu questions and confirm no English voice is substituted.
2. In Chrome, verify English playback and check Telugu separately on the target device. Do not treat a successful English test as evidence of Telugu voice availability.
3. Force or observe missing-voice, synthesis-failure, and timeout cases. Confirm the matching local recording starts only after the browser attempt has failed.
4. Confirm the microphone is inactive during both browser and recorded playback, and begins only after playback completes and the user has explicitly started the voice session.
5. Repeat a question, pause, reset, change language, and navigate away during recording. Confirm audio stops, stale callbacks do not advance the conversation, and previous answers remain unchanged.
6. Remove or disable one recording and verify that the question, text entry, and tap-to-speak remain usable.
7. Leave a recording stalled and verify it is stopped and reported as timed out after 60 seconds.
8. Record the device, browser version, selected language, voice/recording ID, file size, license or consent evidence, and result.

The current app has no recording files, so only mocked speech/audio adapter behavior has been tested. There is no actual Telugu, Hindi, or English local-audio verification yet.

## Remaining gates and limitations

- Telugu recordings must be provided by the owner or have explicit licensing/recordist permission. The required question and shared clarification/session prompt inventory is in `audio-recording-inventory.md`; asset sizes and rights evidence remain pending.
- Telangana remains a fictional diagnostic journey. The government workflow, all pending PDF mappings, prompt semantics, and visual positioning still require independent verification and owner review.
- The browser recognition adapter may use an external browser provider; it is not claimed to be local. No external runtime audio provider was added.
- The generated PDF uses rasterized text overlays, limiting search and assistive-technology access.
- The production build reports existing large-chunk warnings; they do not fail the build and were not expanded into a bundling refactor.
- No AWS resources were created. No government portal was contacted. No commit or push was made; stop here for owner review.
