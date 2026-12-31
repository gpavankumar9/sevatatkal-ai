# Increment 5G — District OCR and MVP acceptance

## Physical owner acceptance (31 December 2026)
The owner retested the PR #9 preview on a physical Motorola Edge 70. All other voice-flow issues are reported resolved, and the original-template PDF generated properly. The explicit spoken repeat-count workaround ("three zeros", "three fives") works; individually repeated digits can still be dropped by browser speech recognition before a complete PIN reaches validation. Do not infer missing digits; keep the existing repeat-count and manual entry options. Defer additional speech work.

Two-sided OCR extraction is reported faster than the earlier three-minute experience (no new measured duration supplied). Other extracted fields are reported good. The remaining district bug is reproducible from the three labeled candidates `Rangareddy |`, `గ Rangareddy - త్త` and `గ Rangareddy -`. All contain the same name but separators and isolated script noise prevented consolidation. Defer further OCR latency optimization.

The owner-supplied PDF was rendered locally: one original-layout Telugu page, readable overlays, matching annual total and income breakdown, blank signature areas, and the demonstration watermark at top and bottom. No PDF or personal screenshots are committed. This remains an unsigned demonstration, not a submission-ready government document.

## Change and safety boundary
- Telangana ration-layout district OCR only: strip edge separator noise, preserve the exact clean Latin or Telugu name and internal punctuation. Resolve isolated Telugu grapheme debris around a Latin name only if a matching clean labeled district occurrence corroborates it. Preserve the original OCR strings, consolidate equivalent candidates, retain distinct valid districts as conflicts, and leave unsupported noisy candidates unaccepted. No district list, hardcoded sample autofill, PIN lookup, or guessing.
- No changes to the voice, OCR engine/model selection, PDF generation, source template, privacy settings, routes or AWS infrastructure.
- After user confirmation, the existing OCR session mapping retains the district and skips the answered question.

## Editing-environment checks
Verified mapper, extraction and test source blob hashes against main `e0422fd6d6070b0bf894b998794c5cc27d0d199a`. Targeted ration-card test file: 18 passed (including three new regressions). All 54 available source-located unit tests in the partial editing snapshot passed with a temporary include-only Vitest config. Changed-file lint and TypeScript build check passed. The partial snapshot lacks the full repository test/lint configuration; running the default commands picked up Playwright specs and installed dependencies, respectively, so these are not full-suite passes. Full repository lint, build, unit, E2E, OCR evaluation, local PDF validation and hosted production smoke are required before merge and preview deployment.

## Final owner retest
1. Use the existing preview service QR, select Telugu, scan both sides of the supported card.
2. Inspect the district candidate, expected `Rangareddy` for the supplied example, without pipes or extra glyphs; confirm alongside the other correctly read fields. Confirm family-head relationship only if correct.
3. Continue by voice: confirmed district and other accepted fields should not be requested again. Complete remaining questions, review and download the same watermarked original-template draft.
4. Capture redacted district-review and final PDF screenshots locally; optionally record OCR elapsed seconds. No need to repeat the full manual acceptance suite if the full automated regression gate passes.
5. Freeze the Telugu MVP if this passes. Document repeated-digit recognition and OCR speed as future work, and defer additional language features until the hackathon submission is prepared.

No new infrastructure, government submission, signatures or production deployment are authorized by this change.
