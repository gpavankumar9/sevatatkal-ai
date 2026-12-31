# Increment 5E — physical mobile acceptance fixes

Owner acceptance on preview cnhrxwp3up found three consecutive zeros could be lost in browser speech, the Telugu gender prompt was unnatural, and both captured ration-card sides reported ready but only the active image was previewed. OCR recognized the front fields while the photographed back did not yield usable address fields. No raw speech or OCR diagnostics were supplied, so the underlying browser recognition behavior is not proven.

## Changes
- Keep front and back previews visible together; rotations are independent. No images are sent to a server. The existing sample-card and native camera options remain.
- Check expected fields on each side before concluding retries. For incomplete cards, retry English-only (where enabled), full-frame contrast/upscaled OCR, sparse text, and a bounded inset crop. Retain results when a retry fails; merge a pass only when it contributes additional expected fields and retain conflicting values for review.
- Normalize common OCR label confusions, label callouts and split rows. Recover house number and six-digit PIN from an explicitly labeled residential address or H.NO row. Do not infer missing digits, village, district, or family relationship.
- Existing explicit parent-name confirmation and source association remain; reviewed accepted fields are retained and skipped during the remaining voice questions.
- Voice supports explicit counted zeros (e.g. “five three zeros five eight”, “ఐదు మూడు సున్నాలు ఐదు ఎనిమిది”), partial-digit progress and a bounded 30-second identifier window after speech begins. An incomplete PIN is never padded. The browser speech provider can still misrecognize digits; users can speak in two groups, repeat the complete PIN or type it.
- Ask “మీ లింగం ఏమిటి?” / “What is your gender?” in the citizen journey. Pending official field subject and PDF mappings are unchanged; output remains an unsigned demonstration draft. No PDF, hosting or infrastructure change.

## Validation and owner retest
- Targeted tests include noisy bilingual transcript labels, split address values, explicit counted zeros, incomplete PIN rejection, and seven reviewed OCR values persisting in the remaining conversation.
- Mobile E2E checks both visible sides, independent rotation, actual sample OCR and partial-PIN progress. Browser execution is unavailable in the isolated editing snapshot; run complete regression in the owner checkout before deploying.
- Retest after preview deployment: scan the QR, choose Telugu and voice; confirm the gender wording and test 500058 digit-by-digit, counted zeros, and in groups 500 / 058. Verify the exact six digits in review. Try 50058 and verify no silent padding.
- Start a new QR session, select scan, take front and back photos using the phone camera; capture screenshot showing both previews. Extract; verify ration number, family head (confirm only if parent), village, mandal, district, house number and PIN. Correct any uncertain values. Continue by voice and ensure confirmed fields are not asked again. Generate and inspect the original-layout watermarked PDF. If OCR fails, note the side and use on-device diagnostics with personal values redacted. Do not publish real card photos or identifiers.
