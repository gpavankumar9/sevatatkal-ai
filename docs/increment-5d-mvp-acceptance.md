# Increment 5D — final Telangana MVP reliability pass

Scope: fix the owner's Motorola Chrome findings without changing the verified
original PDF, mapping geometry, hosting architecture, AWS plan or other services.

## Changes

- PIN and ration-card number questions use continuous recognition when available.
  Keep explicitly recognized partial digit sequences across early browser endings,
  prefer a complete fresh answer, accept English/Telugu digit words and complete
  lakh-number PIN phrases. Never fabricate missing zeros from a transcript such
  as `5,58`. Use a 10-second initial silence window, a 5-second listening reminder,
  one spoken replay after the silence window and a bounded 20-second identifier
  window, then allow keyboard correction without leaving voice mode. The browser
  speech service controls its own audio segmentation; continuous mode is a hint,
  not an assurance that the microphone remains open. Spoken current-format ration
  card numbers require 12 digits; explicitly typed older numeric IDs are supported.
- Two independent front/back photo slots, native phone camera or gallery, optional
  one-sided capture, preview/rotation, and consolidated OCR review. A failed field
  extraction retries with contrast/upscaling, sparse-text and an English model
  when selected. Explicitly labeled card rows and multiline address PINs are
  recognized even when some label punctuation is missing. The user must verify
  the candidates; OCR is not authoritative.
- Open sample loads both generated practice card images; download either side for
  physical camera testing. The two samples use safe invented names and numbers,
  not the supplied identifiable photos, QR code, actual identifiers or government
  seal. Front: 000000000001, Meera Example; back: Sample Village, Sample Mandal,
  Hyderabad, house 17, PIN 500058. Shop number is not imported.
- Family head is presented only on a parent-associated document as a parent-name
  candidate. It is not selected by default. Confirm by tapping the explicit
  relationship checkbox; editing the name clears the confirmation. If omitted,
  voice/text asks for the parent's name. The beneficiary name is never inferred
  from the family head. A non-parent document cannot populate parent details.

## Owner acceptance (after preview-only deployment)

Use Motorola Edge 70 Chrome, scan the Telangana Income Certificate QR, choose
Telugu. For all tests use practice data only. Real document acceptance and
government submission remain outside the MVP. Save screenshots or short screen
recordings without personal information.

| Test | Steps | Expected / evidence |
| --- | --- | --- |
| 5D-1 | Choose voice; wait 5–8 seconds at a question; speak; on another question wait until replay. | Listening reminder/replay and answer accepted; capture short recording. |
| 5D-2 | At PIN speak "ఐదు లక్షల యాభై ఎనిమిది", then in separate runs "ఐదు సున్నా సున్నా సున్నా ఐదు ఎనిమిది" and "five lakh fifty eight" with English PIN recognition enabled. | 500058, next question spoken. Pause after the first 3 digits and finish; if Chrome omits a digit, no fabricated value. Capture final review and any partial/error screen. |
| 5D-3 | Correct an answer by typing or tapping an option; proceed. Say ration-card digits individually. | Next question is automatically spoken, full current-format number retained. |
| 5D-4 | Start scan; Open sample; verify both photos ready; associate with parent; Extract and review fields. | 7 candidates: family head, ration card number, village, mandal, district, house and PIN. Capture both photos-ready and review screenshots. Family head initially unchecked; correct/confirm if it belongs to parent, otherwise leave unchecked. |
| 5D-5 | Download both sample images to another screen or print; start fresh, capture front then back using phone camera, review. Repeat with back only. | Front retained when back captured; review useful fields; back-only shows address candidates. Correct any OCR errors. Capture preview and review (including any failure). |
| 5D-6 | Confirm details and continue by voice. Answer remaining questions, review, generate PDF and download. | Confirmed fields not asked again; original one-page Telangana layout, watermark, blank signature/declaration areas, no request to upload blank form in authorized hosted mode. Capture review and downloaded PDF. |

Use the official-layout watermarked output for the hackathon demonstration only;
mapping placements remain pending verification. If no valid OCR candidates, retry
the photo or proceed by voice. Never infer a missing PIN digit from context.

## Validation in the working snapshot

TypeScript, default and approved hosted-template Vite production builds passed; the staged PDF SHA-256 exactly matched the source. Both builds completed with the existing large-chunk
advisory; focused Vitest suite 26/26 passed. Targeted lint completed with a
pre-existing warning in browser speech code. The five focused Playwright tests
were attempted but browser launch failed because the Chromium executable is
missing from this execution environment; the updated browser tests have not
passed here. Full repository tests, OCR evaluation, source and hosted production
checks, remote smoke and physical-device acceptance are gates for Copilot's
preview deployment. No AWS deployment performed here.

Preserve the Increment 5C approved hosted-template flags and exact blank PDF
SHA-256 `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`.
Do not add a new service or move the blank template to a different host.


## Follow-up: release regression corrections

The owner reported two automated release failures: a Telugu question-advance
timeout and an intermittent UUID-named PDF download. The previous preview
(atexxt2q8a) stays in place pending a green release gate.

- The Telugu journey test now consumes the microphone restart after a partial PIN,
  waits for the remaining-digits readiness status, and names the stalled question
  in its failure output. The split-PIN, manual correction, automatic voice resume,
  and final 500058 assertions remain. The reported timeout alone does not establish
  that this synchronization race was the only cause.
- Generated PDF preview is opened explicitly with Open PDF; Download PDF retains
  its original meaningful filename. No PDF is automatically loaded in an iframe:
  a browser without an inline viewer may otherwise download a Blob under its UUID
  and race the deliberate download. No PDF generation or source verification rule
  was changed. The hosted test keeps its exact filename, geometry, populated text
  and watermark checks.
- On the phone, after generating the PDF, tap Open PDF to preview (browser support
  varies), or tap Download PDF to save it. Expect no automatic download immediately
  after generation. Check the downloaded original-layout watermarked draft.
- Run both focused tests repeatedly in approved hosted-template mode before the
  full regression and deployment. If the Telugu test fails again, retain the
  named question and Playwright error-context/trace. Do not deploy on failed tests.
