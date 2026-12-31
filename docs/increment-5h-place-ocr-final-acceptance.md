# Increment 5H — Final ration-card place OCR correction

## Owner observation
On the Motorola physical-device recording run after PR #10, district extraction was reported working. Mandal/village were not usable. The screenshot specifically shows the correctly recognized mandal name `Amangal ,` and a comma-only alternative, both invalid in review. The raw village transcript was not supplied; it may be unread or rejected for similar noise. Previous owner reports confirm original-template PDF generation and the remaining voice flow. Repeated consecutive digit recognition and further OCR speed optimization remain deferred.

## Scope
- Apply the existing evidence-based district OCR cleanup to labeled village and mandal values, including leading/trailing commas, pipes and separators, and preserve actual name spelling and internal punctuation. Allow cleaned values to qualify for existing ordered-column and split-row recovery.
- Ignore separator-only location candidates in review (the original OCR diagnostic text is retained). Consolidate equivalent readings while retaining original candidate evidence. Preserve differing plausible readings as conflicts. Mixed-script isolated border-glyph cleanup requires corroboration in the **same** labeled source field.
- Never infer a village from the mandal, infer locations from the PIN or hardcode sample values. Unread or unresolved fields remain for voice/text entry. Existing ownership and review confirmation rules are unchanged.
- No changes to PDF generation, speech, OCR engine settings, assets, privacy, routing or AWS infrastructure.

## Validation
Compared the edited source files against main `03b39c7fd093b91754220616132f7a48a64c1fc2` before editing. All 58 available source-located tests passed in the partial editing snapshot (four new tests covering the reported comma artifact, split rows/columns, evidence retention, distinct conflicts and accepted session values). TypeScript build check and changed-file lint passed. A default discovery attempt using the local Playwright config picked up Playwright specs in Vitest; the explicit unit-only configuration was used for the valid result. Full repository lint, build, unit, browser E2E, OCR evaluation, PDF verification and hosted preview smoke remain mandatory before merge/deploy. No physical camera test performed in the editing environment.

## Focused owner acceptance after preview deployment
1. Scan the existing service QR, select Telugu and take both sides of the same supported sample card. Extract and review.
2. Confirm village and mandal independently (both `Amangal` for this sample), district `Rangareddy`, house number `2-90`, PIN `509321`. No trailing comma or comma-only candidate should be offered. If a value is unread, do not assume it.
3. Confirm the name only if the relationship is correct; continue by voice. Accepted OCR fields should not be asked again. Review and download the original-template watermarked unsigned draft.
4. Capture the location review and final PDF screenshots locally, with personal details redacted if shared. Record the OCR duration only if convenient. Use the existing manual entry or explicit repeat-count voice workaround if needed.
5. Freeze the Telugu MVP after the focused acceptance and full regression gate pass. No production deployment or new AWS resources.
