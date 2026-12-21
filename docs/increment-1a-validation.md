# Increment 1A validation status

**Incomplete; not ready for public government form completion.** The local Telangana source identity and geometry are verified by `npm run test:telangana-local`. Twenty-five visual entries are represented provisionally; 21 coordinates were visually inspected using fictional Latin text on rendered calibrations. They are marked verified for developer testing, not as independent or user approval. The two opening name roles remain unknown; the other four entries have no mappings.

The `completeTemplateSchema` contract validates field identities, page bounds, mapping dimensions, protected classifications and dependencies. `verifyPdfSource` checks the exact source SHA-256, page count, size and rotation. The preliminary `fillVerifiedPdf` service rejects unverified mappings and protected fields. For coordinate text it supports searchable ASCII and browser-shaped Noto Canvas overlays for supported non-ASCII glyphs; image overlays are not searchable or screen-reader accessible. Verified coordinate checkboxes and single-choice marks, and limited AcroForm text, checkbox and radio fields, are tested with synthetic fixtures. AcroForm text is ASCII-only; unsupported widgets and Indic AcroForm text are rejected. The output requires manual visual verification, especially for Indic shaping. Full template inventory, mappings and validation remain incomplete before real government PDF drafting.

The synthetic diagnostic lab remains separate. It uses fictional input and remains browser-local. The developer source check accepts local files only and does not upload them. After source verification, the mapping lab can create a separate PDF with a 50-point grid for manual coordinate review, or create an unsigned and incomplete original-PDF test draft from confirmed values. The user must independently review the generated draft, including protected areas, before any further increment. Changing a value clears bulk confirmation and revokes previous previews. Clearing the test session drops the source, values and object URLs.

## Verification and scope

The preliminary inventory has 25 visual entries: 17 classified as applicant-entered, four conditional, one calculated and three protected. These are working classifications, not verified legal requirements. Twenty-one coordinate mappings were inspected in rendered fictional Latin calibrations; the other four entries are unmapped. Ward/village uses only the first short segment of a line-wrapped blank; long values are rejected. Income figures, words and categories are not cross-checked or totaled. No automated test establishes correct Indic shaping or replaces the user's visual review.

Latest local run: `npm run lint`, `npm run build`, `npm run test` (20 tests), `npm run test:e2e` (18 tests, including the optional local PDF test), `npm run inspect-pdfs` and `npm run test:telangana-local` passed. The build reported a large-chunk warning; PDF.js reported TrueType warnings while inspecting the Massachusetts source. The local PDF test is skipped when the ignored source is unavailable.

To review: run `npm run dev`, open `http://127.0.0.1:5173/dev/readiness`, select `local-forms/IncomeGeneralApplicationForm.pdf` in Telangana mapping readiness, load and confirm fictional values, generate and open or download the actual draft. Inspect its values, the original text, and the untouched declaration and signature areas. Use calibration separately for position review; it is marked not to submit. Do not submit the draft.

Changed or added files in this increment:

- [README](../README.md), [package.json](../package.json), [App.tsx](../src/App.tsx).
- Documentation: [architecture](architecture.md), [decisions](architecture-decisions.md), [inventory](form-inventory.md), [Telangana inventory](forms/telangana-income-certificate.md), [privacy](privacy-and-security.md), [user experience](user-experience.md), and this report.
- Scripts: [inspect-pdfs.mjs](../scripts/inspect-pdfs.mjs), [verify-telangana-local.mjs](../scripts/verify-telangana-local.mjs).
- Diagnostics: [TelanganaMappingLab.tsx](../src/diagnostics/TelanganaMappingLab.tsx), [extraction.ts](../src/diagnostics/extraction.ts), [pdf.ts](../src/diagnostics/pdf.ts).
- Engine: [schema.ts](../src/engine/schema.ts), [form-contract.ts](../src/engine/form-contract.ts), [session-types.ts](../src/engine/session-types.ts), [validation.ts](../src/engine/validation.ts).
- PDF: [calibration.ts](../src/pdf/calibration.ts), [fill.ts](../src/pdf/fill.ts), [rendering.ts](../src/pdf/rendering.ts), [source-validation.ts](../src/pdf/source-validation.ts).
- Templates: [registry.ts](../src/templates/registry.ts), [income-certificate.ts](../src/templates/telangana/income-certificate.ts).
- Tests: [extraction.test.ts](../tests/unit/extraction.test.ts), [form-contract.test.ts](../tests/unit/form-contract.test.ts), [telangana.spec.ts](../tests/e2e/telangana.spec.ts).

## Conversation design for Increment 1B

Future sessions collect draft answers, automatically progress when appropriate, skip already answered questions, support corrections and clarify ambiguity. A final application-level review and explicit confirmation produces an immutable snapshot. The current two separate speech-recognition implementations in `App.tsx` and `SpeechLab.tsx` should be consolidated in 1B; this increment does not implement a public conversation engine.

Prior manually reported testing: English and Hindi voice-to-PDF in Chrome, Telugu in Edge; the user reported no Telugu voice in Chrome. No new real-device speech, user visual approval or visual Indic verification of the government draft is asserted here. No AWS resources were created.
