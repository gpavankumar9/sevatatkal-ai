# Increment 5C — verified original-form preview

Owner acceptance on Motorola Edge 70: ration-card sample OCR, remaining voice answers, and review completed; PDF was the answer-copy fallback rather than the one-page original template. Preserve the accepted OCR and voice workflow.

## Release contract

Default builds do not publish the blank source PDF and retain the previously documented official-source/answer-copy behavior. Hosted-template preview builds require documented owner confirmation of permission to redistribute the exact blank official form. Do not bundle applicant PDFs, calibration outputs, or screenshots. Do not commit the source PDF or generated dist files.

Once permission is confirmed, in the existing local repository (PowerShell):

```powershell
$env:VITE_TELANGANA_USE_HOSTED_FORM = 'true'
$env:SEVATATKAL_TEMPLATE_REUSE_APPROVED = 'true'
$env:SEVATATKAL_APPROVED_TEMPLATE_SOURCE = 'local-forms/IncomeGeneralApplicationForm.pdf'
npm run build
Get-FileHash dist/forms/approved/telangana-income.pdf -Algorithm SHA256
```

Expected SHA-256: `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`. The build fails if approval, source, checksum, or geometry is missing/incorrect. The output is staged only under dist; the public source tree remains unchanged. Run the full regression suite with hosted mode unset first. Then run the focused hosted test with the two flags set:

```powershell
npx playwright test tests/e2e/telangana-income-certificate.spec.ts -g "hosted original PDF"
```

This covers missing/incorrect assets, retry, retained answers, one-page dimensions and watermark. It mocks the asset responses; separately verify the actual dist asset and the deployed HTTPS response. Use the AWS Amplify Gen 3 skill with the existing preview app and preserve the environment variables during the deployment build. If the CLI cannot deploy the validated output with those variables, stop; do not upload a source to a different service or create resources. Verify the existing preview URL after deployment:

```powershell
npm run verify:amplify-https -- https://preview-3yyb--sevatatkal-ai.amplify.app --expect-hosted-template
```

Capture the verified same-origin PDF hash and HTTP content type, skill-use evidence, deployment ID, and owner Motorola download screenshot. A failed remote verification is a release failure: report it, do not claim the hosted form is available.

## Citizen acceptance

Scan the service QR, choose Telugu, scan the ration-card sample or choose voice only, finish the questions, review, generate and download. No blank-form file selection should be needed. The output must be the one-page watermarked original layout, not the generic answer copy. Compare each filled value and its printed position; verify ₹ totals, blank signature areas and watermark. The hosted path does not change any mapping coordinates, field roles, or the accepted voice behavior. Missing or mismatched template assets show a retry with the current answers retained. No real-data use or government submission is enabled; field mappings still require owner validation. No backend or plan change is required.

## Ration-card photo acceptance

The Telangana-style front and back images supplied by the owner were used privately to exercise the Tesseract recognition and parser; neither image, its numbers, QR code, nor its names are included in the repository or deployed build. Use a sample with no real personal data for recordings and friend testing.

- Back: capture the address side with the phone camera (JPEG/PNG). Confirm the document is the parent's. Review village, mandal, district, house number and postal code. The postal code may be printed at the end of a multiline address. OCR may add stray letters near the QR code; correct these in the review.
- Front: a clearly labeled twelve-digit ration-card number may be suggested. The family head name and shop number are not treated as applicant details. No inference from the QR, government seal, photographs or names. Use the existing Scan another document action, or give missing details by voice.
- Confirm details and continue by voice. Only missing information is requested, and the final review remains editable.
- Do not enable actual personal documents or describe the watermarked original-layout output as submission-ready. No declarations or signatures are filled. No further languages or government services are needed for this MVP freeze.

Private image checks used desktop Tesseract with the app's English/Telugu models and checked extracted candidate presence. Some address strings contained OCR artifacts; the physical browser capture must still be verified by the owner.

## Validation before merge

- Targeted lint and TypeScript/Vite default + hosted builds passed (existing large-chunk advisory).
- 24 targeted unit tests: six new ration-card parser cases and 18 existing PIN regressions.
- Six focused browser tests passed: real built-in sample OCR, Telugu OCR/mobile review, parent/beneficiary association, clean original PDF, overflow/download/reset, and hosted missing/wrong/verified retry. Browser camera and voice hardware were not physically tested.
- Exact hosted blank source SHA-256 matched the verified source. Unapproved and wrong-checksum staging were rejected in local checks. Normal build excludes the blank source.
- Two additional private checks on recognition transcripts from the supplied front/back screenshots passed; address candidates require review due to stray OCR characters, and no photos/transcripts/identifiers were committed.
- Full repository regression and live preview verification remain for the deployment owner; this working snapshot contains only the focused test files. Do not report hackathon release acceptance until the physical QR-to-PDF check is complete.
