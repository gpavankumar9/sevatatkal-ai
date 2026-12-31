# Increment 5F — Mobile voice feedback and two-sided ration card OCR

## Owner acceptance findings
On the Motorola Edge 70, the browser sometimes transcribed three identical digits as two; an explicitly spoken repeat count worked for zeros. Incomplete PIN/ration card answers produced visual feedback without clear spoken guidance. The microphone readiness was easy to miss. Two-side OCR took approximately three minutes (owner-reported); front-side values were readable but back-side labels and noise were proposed as village/mandal, and house number and district were missing.

## Changes
- Explicit repeat-count phrases support any digit in English and Telugu. Preserve actual recognized digit sequences, including repeated digits; consider bounded recognition alternatives. Never guess a missing digit from an incomplete transcript.
- Voice corrections use the existing question playback controller, then resume recognition on the same question. Partial identifier answers keep explicit digits while requesting the balance; incomplete or invalid answers are not accepted automatically.
- Citizen voice mode shows a silent, accessible red/off or pulsing green/listening indicator based on recognizer lifecycle events, including reduced-motion support.
- Ration card recognition uses a bounded crop of a bright card against dark surroundings when detected, limits maximum image dimension, starts with English for bilingual cards with English labels, and permits one additional contrast/language pass if useful. Back-side row recovery uses OCR word geometry as a supplement, not hardcoded sample values.
- Reject obvious label fragments and numeric-only mandal/district candidates; recognize common house-number label variants and address PINs. Preserve raw evidence and require user confirmation, including explicit family-head relationship confirmation. Confirmed values should be skipped in the subsequent conversation.
- No changes to the hosted blank government PDF, watermark, coordinate mapping, government submission gating, privacy design or AWS configuration. No new OCR service or user document uploads.

## Verification scope
Targeted Vitest files (explicitly include source-located tests): `src/engine/spoken-pin-recovery.test.ts`, `src/ocr/telangana-ration-card.test.ts`, `src/ocr/ration-card-image.test.ts`. Browser regression additions exercise the speech simulator, indicator, spoken correction, partial numeric recognition, and actual OCR of a synthetic back-card photo. Chromium executable is unavailable in the editing environment; full browser, OCR evaluation and hosted-PDF regression must run before merge/deployment. Physical microphone recognition, actual camera-photo extraction and latency are not independently verified. Speech engines can omit repetitions before the application receives the transcript; repeat-count phrasing or manual correction remains necessary in that case.

## Owner retest after preview deployment
1. Scan the service QR on the Motorola with Telugu selected. Start voice.
2. At PIN say 500058 digit-by-digit, then test 555123 and a repeat-count phrase (three fives / మూడు ఐదులు). Try a split answer, and an incomplete answer. Check that the recognized value is displayed, remaining digit count is spoken, the mic reopens, no digit is invented, and manual correction returns to voice on the next question.
3. Test an incomplete 12-digit ration-card answer, and invalid answer to another question. Check spoken Telugu correction and auto-resumption. Wait 5 seconds before responding; green must mean listening, red not listening. Check pause and repeat.
4. Run ration-card scan with front/back photographs. Photograph only the card, in focus; choose both sides, review results. Compare ration number, family-head name, village, mandal, district, house number and PIN against the visible document. Confirm the family relationship only if correct. Unreadable fields must remain unaccepted. Check that voice asks only remaining or deliberately unconfirmed questions.
5. Record cold/warm extraction elapsed seconds and number of correct, wrong and missing candidates. Target faster than the owner-reported three minutes, ideally under a minute; not a guarantee. Retake a blurry side if necessary. Capture screenshots of previews, review, mic/retry, final PDF, with personal values redacted. Keep evidence local; do not publish identity documents.
6. Verify the same original-template watermarked unsigned draft is generated and downloadable; no local template selection should be required in approved hosted mode.

## Release gate
Run lint, standard unit suite and explicit source-located tests, full browser E2E, actual OCR evaluation, local original PDF validation, hosted-original PDF download E2E and production smoke. Resolve failures rather than relaxing assertions. Deploy only the existing Amplify preview after all required tests pass and owner authorizes. Preserve existing template reuse approval flags and verified original checksum.

### Supported ration card visual guide
The scanning screen displays a redacted, reference-only illustration of the newer Telangana Food Security Card front and back before camera controls. It helps citizens identify the demonstrated layout; older or other layouts have not been validated. The reference is not an OCR input and does not prefill any fields. The separate Open sample button continues to exercise the existing synthetic test inputs. The Telugu mobile E2E asserts that the guide loads while extraction remains disabled until a document is chosen.
