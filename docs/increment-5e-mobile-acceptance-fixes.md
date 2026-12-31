# Increment 5E — physical mobile acceptance fixes

Owner acceptance on preview cnhrxwp3up found three consecutive zeros could be lost in browser speech, the Telugu gender prompt was unnatural, and both captured ration-card sides reported ready but only the active image was previewed. OCR recognized the front fields while the photographed back did not yield usable address fields. No raw speech or OCR diagnostics were supplied, so the underlying browser recognition behavior is not proven.

## Changes
- Keep front and back previews visible together; rotations are independent. No images are sent to a server. The existing sample-card and native camera options remain.
- Check expected fields on each side before concluding retries. For incomplete cards, retry English-only (where enabled), full-frame contrast/upscaled OCR, sparse text, and a bounded inset crop. Retain results when a retry fails; merge a pass only when it contributes additional expected fields and retain conflicting values for review.
- Normalize common OCR label confusions, label callouts and split rows. Recover house number and six-digit PIN from an explicitly labeled residential address or H.NO row. Do not infer missing digits, village, district, or family relationship.
- Existing explicit parent-name confirmation and source association remain; reviewed accepted fields are retained and skipped during the remaining voice questions.
- Voice supports explicit counted zeros (e.g. “five three zeros five eight”, “ఐదు మూడు సున్నాలు ఐదు ఎనిమిది”), partial-digit progress and a bounded 30-second identifier window after speech begins. An incomplete PIN is never padded. The browser speech provider can still misrecognize digits; users can speak in two groups, repeat the complete PIN or type it.
- Ask “మీ లింగం ఏమిటి?” / “What is your gender?” in the citizen journey. Pending official field subject and PDF mappings are unchanged; output remains an unsigned demonstration draft. No PDF, hosting or infrastructure change.

## Validation and preview deployment
- Validated PR head `e074813c13666b20406725205d61a9d31f152bb6`; PR #8 was squash-merged to `main` as `7d94ff63d2609eb13d1157a3cd3665b74dea2632`.
- Unit tests: 163 standard tests and 34 source-located tests passed. Lint passed with a `react(set-state-in-effect)` warning in `CardPhotoPreview`.
- Browser regression: 84 passed, one hosted-only test skipped in default mode. The Telugu QR voice and hosted-original PDF checks passed against the approved production build; the two-sided sample OCR, independent rotations, and reviewed-field handoff passed in the E2E/source tests.
- OCR evaluation: 3 passed. Strict PDF inspection and local Telangana checksum, page geometry, rotation, and AcroForm validation passed.
- The production build used `VITE_TELANGANA_USE_HOSTED_FORM=true` and `SEVATATKAL_TEMPLATE_REUSE_APPROVED=true`. The staged blank source matched SHA-256 `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`.
- Production smoke passed locally (5/5) and against the deployed preview (5/5). HTTPS verification passed for public routes, HSTS, `nosniff`, expected private/missing-asset 404s, and the same-origin hosted PDF with the approved SHA-256.
- Deployment `0unw9g0dvt` succeeded on 2026-12-31 at 12:27 UTC+05:30 in `ap-southeast-2`, environment `preview`.
  [Preview](https://preview-3yyb--sevatatkal-ai.amplify.app) |
  [Deployment](https://0unw9g0dvt--sevatatkal-ai.amplify.app) |
  [Monitor](https://ap-southeast-2.console.aws.amazon.com/amplifygen3/apps/sevatatkal-ai/deployments/preview/0unw9g0dvt)
- No production deployment or AWS resources were changed. Physical owner acceptance has not been performed; stop here for the retest below.

## Owner acceptance retest (pending)
- Scan the QR on the Motorola Edge 70, choose Telugu and voice; confirm the gender wording and test 500058 digit-by-digit, with counted zeros, and in groups 500 / 058. Verify the exact six digits in review. Try 50058 and verify there is no silent padding.
- Start a new QR session, select scan, take front and back photos using the phone camera; capture screenshot showing both previews. Extract; verify ration number, family head (confirm only if parent), village, mandal, district, house number and PIN. Correct any uncertain values. Continue by voice and ensure confirmed fields are not asked again. Generate and inspect the original-layout watermarked PDF. If OCR fails, note the side and use on-device diagnostics with personal values redacted. Do not publish real card photos or identifiers.
