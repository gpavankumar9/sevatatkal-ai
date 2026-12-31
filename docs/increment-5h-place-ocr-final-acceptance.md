# Increment 5H — Final ration-card place OCR correction

## Owner observation
On the Motorola physical-device recording run after PR #10, district extraction was reported working. Mandal/village were not usable. The screenshot specifically shows the correctly recognized mandal name `Amangal ,` and a comma-only alternative, both invalid in review. The raw village transcript was not supplied; it may be unread or rejected for similar noise. Previous owner reports confirm original-template PDF generation and the remaining voice flow. Repeated consecutive digit recognition and further OCR speed optimization remain deferred.

## Scope
- Apply the existing evidence-based district OCR cleanup to labeled village and mandal values, including leading/trailing commas, pipes and separators, and preserve actual name spelling and internal punctuation. Allow cleaned values to qualify for existing ordered-column and split-row recovery.
- Ignore separator-only location candidates in review (the original OCR diagnostic text is retained). Consolidate equivalent readings while retaining original candidate evidence. Preserve differing plausible readings as conflicts. Mixed-script isolated border-glyph cleanup requires corroboration in the **same** labeled source field.
- Never infer a village from the mandal, infer locations from the PIN or hardcode sample values. Unread or unresolved fields remain for voice/text entry. Existing ownership and review confirmation rules are unchanged.
- No changes to PDF generation, speech, OCR engine settings, assets, privacy, routing or AWS infrastructure.

## Validation and deployment evidence (31 December 2026)
- PR #11 was reviewed at `c10b964dc45d8a9d33adc723ac2ab15f0f847ff9` and squash-merged to `main` as `dbbbfc24c9b2e39c160a030c6cea6ed95af69c00`. GitHub reported no PR status checks; the deployed source tree matches the fully tested PR tree.
- Lint and production build passed. Lint reported the existing `react(set-state-in-effect)` warning in `DocumentCapture.tsx`; Vite reported the existing large rendering chunk.
- Unit tests: 163 passed. All source-located tests: 58 passed using a temporary Vitest include configuration.
- Full Playwright E2E: 85 passed; the hosted-only test was skipped in the ordinary dev-mode run and passed separately with hosted mode enabled.
- OCR evaluation: 3 passed. PDF inspection and local Telangana validation passed; the approved original is one 612 × 792 point page, rotation 0, with no AcroForm fields. Its SHA-256 is `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`.
- Local production smoke passed 5/5. Preview production smoke passed 5/5. The remote Telugu QR/voice journey generated and downloaded a draft using the hosted original. The HTTPS verifier passed the public routes, required headers, private-file 404s, and hosted PDF HTTP 200 with the approved SHA-256.
- The approved hosted-template build used temporary values for `VITE_TELANGANA_USE_HOSTED_FORM`, `SEVATATKAL_TEMPLATE_REUSE_APPROVED`, and `SEVATATKAL_APPROVED_TEMPLATE_SOURCE`. Those variables were unset after deployment, matching the preview's prior state.
- Deployment `7uk3mv4fyv` succeeded in the existing Amplify Gen 3 `preview` environment at 15:56 UTC+05:30. [Preview](https://preview-3yyb--sevatatkal-ai.amplify.app) | [Deployment](https://7uk3mv4fyv--sevatatkal-ai.amplify.app) | [Monitor](https://ap-southeast-2.console.aws.amazon.com/amplifygen3/apps/sevatatkal-ai/deployments/preview/7uk3mv4fyv). Production remains undeployed; no AWS resources were added.

## Focused owner acceptance after preview deployment
Final physical owner acceptance of the Increment 5H changes remains pending. No physical camera test has been performed for this increment.

1. Scan the existing service QR, select Telugu and take both sides of the same supported sample card. Extract and review.
2. Confirm village and mandal independently (both `Amangal` for this sample), district `Rangareddy`, house number `2-90`, PIN `509321`. No trailing comma or comma-only candidate should be offered. If a value is unread, do not assume it.
3. Confirm the name only if the relationship is correct; continue by voice. Accepted OCR fields should not be asked again. Review and download the original-template watermarked unsigned draft.
4. Capture the location review and final PDF screenshots locally, with personal details redacted if shared. Record the OCR duration only if convenient. Use the existing manual entry or explicit repeat-count voice workaround if needed.
5. Freeze the Telugu MVP after the focused acceptance and full regression gate pass. No production deployment or new AWS resources.
