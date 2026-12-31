# Increment 5G — District OCR and MVP acceptance

## Physical owner acceptance (31 December 2026)
The owner retested the PR #9 preview on a physical Motorola Edge 70. All other voice-flow issues are reported resolved, and the original-template PDF generated properly. The explicit spoken repeat-count workaround ("three zeros", "three fives") works; individually repeated digits can still be dropped by browser speech recognition before a complete PIN reaches validation. Do not infer missing digits; keep the existing repeat-count and manual entry options. Defer additional speech work.

Two-sided OCR extraction is reported faster than the earlier three-minute experience (no new measured duration supplied). Other extracted fields are reported good. The remaining district bug is reproducible from the three labeled candidates `Rangareddy |`, `గ Rangareddy - త్త` and `గ Rangareddy -`. All contain the same name but separators and isolated script noise prevented consolidation. Defer further OCR latency optimization.

The owner-supplied PDF was rendered locally: one original-layout Telugu page, readable overlays, matching annual total and income breakdown, blank signature areas, and the demonstration watermark at top and bottom. No PDF or personal screenshots are committed. This remains an unsigned demonstration, not a submission-ready government document.

## Change and safety boundary
- Telangana ration-layout district OCR only: strip edge separator noise, preserve the exact clean Latin or Telugu name and internal punctuation. Resolve isolated Telugu grapheme debris around a Latin name only if a matching clean labeled district occurrence corroborates it. Preserve the original OCR strings, consolidate equivalent candidates, retain distinct valid districts as conflicts, and leave unsupported noisy candidates unaccepted. No district list, hardcoded sample autofill, PIN lookup, or guessing.
- No changes to the voice, OCR engine/model selection, PDF generation, source template, privacy settings, routes or AWS infrastructure.
- After user confirmation, the existing OCR session mapping retains the district and skips the answered question.

## Validation and deployment evidence (31 December 2026)
- PR #10 was reviewed at `0d15222028f49917f9f7b8caf7fbfc9d75a7dc02` and squash-merged to `main` as `5132ca3026e747e46c8ca65b810cbaeea82fe5d4`. GitHub reported no PR status checks; the deployed source tree matches the fully tested PR tree.
- Lint and production build passed. Lint reported the existing `react(set-state-in-effect)` warning in `DocumentCapture.tsx`; Vite reported the existing large rendering chunk.
- Unit tests: 163 passed. All source-located unit tests: 54 passed using a temporary Vitest include configuration.
- Full Playwright E2E: 85 passed; the hosted-only case was skipped in the ordinary dev-mode run and passed separately with hosted mode enabled. Local production smoke: 5 passed.
- OCR evaluation: 3 passed. No OCR performance optimization or repeated-digit speech change was included.
- PDF inspection and local Telangana validation passed. The approved source and hosted build asset have SHA-256 `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`; the source is one 612 × 792 point page, rotation 0, with no AcroForm fields.
- The remote Telugu QR/voice journey generated and downloaded the hosted-template draft. Preview production smoke passed 5/5. The HTTPS verifier passed the public routes, required headers, private-file 404s, and hosted PDF HTTP 200 with the same SHA-256.
- The first prebuilt upload did not complete and created no deployment; the existing preview remained active. The verified source build was then deployed to the existing Amplify Gen 3 `preview` environment as `vsim2diejk` on 31 December 2026. Status: `SUCCEEDED`. [Preview](https://preview-3yyb--sevatatkal-ai.amplify.app) | [Deployment](https://vsim2diejk--sevatatkal-ai.amplify.app) | [Monitor](https://ap-southeast-2.console.aws.amazon.com/amplifygen3/apps/sevatatkal-ai/deployments/preview/vsim2diejk).
- The three temporary hosted-build variables were removed after deployment; the preview has no variables set, matching its prior state. Production has no active deployment. No AWS resources were added.

## Final owner acceptance (pending)
Automated validation and preview deployment are complete. Final physical owner acceptance of the Increment 5G district correction remains pending; keep this as a preview-only MVP until the owner completes the retest.

1. Use the existing preview service QR, select Telugu, scan both sides of the supported card.
2. Inspect the district candidate, expected `Rangareddy` for the supplied example, without pipes or extra glyphs; confirm alongside the other correctly read fields. Confirm family-head relationship only if correct.
3. Continue by voice: confirmed district and other accepted fields should not be requested again. Complete remaining questions, review and download the same watermarked original-template draft.
4. Inspect the downloaded PDF for the original layout and demonstration watermark. Capture redacted district-review and PDF screenshots locally; OCR elapsed seconds are optional.
5. If this passes, freeze the Telugu MVP. Keep repeated-digit recognition and further OCR performance optimization deferred; defer additional language features until the hackathon submission is prepared.

No government submission or signature was made. Only the existing preview was deployed; production remains undeployed.
