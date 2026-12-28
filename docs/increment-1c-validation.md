# Increment 1C Validation and Manual Review

## What this increment includes

- One configuration-driven multilingual application-session engine for `en-US`, `te-IN` and `hi-IN`, with separate conversation and document languages.
- Shared browser recognition/synthesis adapters, text input, final-only answer handling, automatic applicable-question selection, draft provenance, correction and one editable final review.
- Candidate-value proposals and conflict handling for future trusted providers; **no OCR, camera capture or QR feature is implemented**.
- Integer-safe income parsing/reconciliation with missing-versus-zero distinction. The Telangana template remains gated; its calculated total has no PDF coordinate mapping and is not an eligibility decision.
- Preserved developer speech/PDF diagnostics and the existing 21 Telangana coordinate mappings. No coordinate was changed or independently verified in this increment.

## Automated validation

Run from the repository root:

```powershell
npm run lint
npm run build
npm run test
npm run test:e2e
npm run inspect-pdfs
npm run test:telangana-local
```

The mocked browser tests exercise English, Telugu and Hindi language selection, final and interim recognition events, automatic progression, stale events, microphone denial, unsupported speech capability, text fallback, review accessibility, gated/unknown routes, refresh reset and mobile layout. Mocked speech is **not** real microphone, device, service-locality or voice-quality verification.

Record each command as **PASS**, **FAIL** or **SKIPPED** in the delivery summary. `npm run test:telangana-local` skips when the original PDF is absent from ignored `local-forms/`; no PDF should be copied into Git to make that check pass. Inspect any build-size warning or PDF parser warning separately.

## Local browser check

1. Run `npm run dev`, then open `http://127.0.0.1:5173/apply/demo`.
2. Select English, Telugu or Hindi. Confirm the page language and question copy change, while the document output language remains English.
3. Explicitly start voice. If the browser requests a microphone, allow or deny it; verify denial leaves text usable. Recognition may use an external browser provider.
4. Confirm the first question is spoken before listening begins. Test pause/resume, repeat, correction, ending and switching to text. Only a final non-empty answer should advance.
5. Complete the fictional questions and inspect the consolidated review: values, sources, missing/validation messages, edit behavior and read-aloud when a matching voice exists.
6. Confirm once; verify the UI describes a sample review, not a legal signature, PDF submission or government submission. Refresh and verify that the draft is gone.
7. Open a known real-form route and an unknown `/apply/:id`; verify the known form remains gated and the unknown ID does not launch the demo.
8. Inspect the Playwright-generated desktop/mobile screenshots under `public/screenshots/`. They are automated viewport captures, not manual device testing.

## Telangana manual verification checklist

**Do not enable the Telangana guided workflow based on this checklist alone.** Keep the source PDF in ignored `local-forms/`. Compare against the exact source file and use an independent Telugu-reading reviewer; record evidence and decisions before changing any semantics or coordinates.

- [ ] Confirm the local source checksum, page count, size and rotation using `npm run test:telangana-local`.
- [ ] Determine the meaning and intended person/role of opening name blank 1 from the Telugu source. Do not guess.
- [ ] Determine the meaning and intended person/role of opening name blank 2 independently. Do not infer it from blank 1 or from prior test values.
- [ ] Determine whether the ward/village entry occupies one or multiple lines, its reading order, and how long values fit. The existing candidate mapping covers only a short first-line segment.
- [ ] Verify where the annual total belongs and how it relates to annual income in figures, annual income in words, and the income-category entries. Do not map the calculated category total until its printed destination and coordinates are verified.
- [ ] Identify the required other-income description/source details and whether they need a separate field. The current amount mapping does not capture a description.
- [ ] Review the declaration, applicant signature and parent/guardian signature areas. Keep them protected and blank; do not collect signatures or treat sample confirmation as a signature.
- [ ] Visually inspect all 21 unchanged candidate coordinates against the source, then verify every text overlay's bounds and alignment. Existing `verified` metadata only reflects developer calibration/testing.
- [ ] Generate a fictional calibration/draft only through the developer mapping lab. Check Telugu shaping, vowel signs, conjuncts, clipping, line wrapping and overlap in a PDF viewer; compare every output to the original page. Generation is not verification.
- [ ] Have the reviewer explicitly approve semantic mappings, all coordinates, any multiline handling and output rendering. Keep unresolved fields unavailable.

The opening-name roles, multiline ward/village space, income-total placement, other-income description, declaration/signature handling and Indic rendering remain **unverified** until reviewed. Do not submit a diagnostic PDF.

## Telugu and Hindi PDF verification

1. The public fictional demo's output language is fixed to English; it does not produce a Telugu or Hindi government PDF.
2. For browser/PDF font diagnostics only, use fictional values and the developer tools. Confirm that the PDF uses the intended language/font and inspect vowel marks, conjuncts, digits, line breaks, clipping, searchability and copy/paste behavior.
3. Repeat in at least two PDF viewers when possible and compare against a known-good source/text sample reviewed by a fluent reader. Browser voice tests do not establish PDF shaping.
4. Record browser, operating system, PDF viewer, font, exact reviewed sample, observed defects and reviewer decision. Do not mark Telugu/Hindi output verified from mocked tests or screenshots.

## Known limitations and next decision

- Browser speech support, language availability, external processing, permissions and voice quality vary by browser/device.
- No real microphone/device verification, fluent reviewer approval or Indic PDF rendering verification is asserted.
- Telangana remains gated; the other real forms also remain gated pending their own current-source and mapping review.
- No OCR, QR, AWS deployment, paid service, backend persistence or government portal integration was added.
- Increment 2A should not begin automatically. It needs a separately approved scope for optional camera capture/browser OCR and privacy/security review.
