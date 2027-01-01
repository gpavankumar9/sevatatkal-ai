# Local reproduction and Amplify deployment

Start with the [README quick start](../README.md#local-setup). Ordinary local development and tests require no AWS account or government PDF. Use invented values and built-in sample images only. The deployed preview is an independent demonstration, not a government service.

## Development and validation

Use Node.js 22.12+; install the exact dependency tree with `npm ci`. The dev/build scripts prepare the ignored same-origin OCR assets automatically. Install Chromium with `npx playwright install chromium` (or `npx playwright install --with-deps chromium` on a supported Linux host requiring system dependencies).

```sh
npm run lint
npm test
npm run build
npm run test:e2e
npm run evaluate:ocr
npm run test:e2e:production
```

The standard Vitest command includes both unit-test locations. Source-dependent E2E cases are skipped when the ignored original PDF is absent; the hosted-only test requires an approved hosted build. The strict local verifier requires the local source and fails with `ENOENT` if it is absent. PDF inspection also requires accessible local PDF inputs. Neither command is a required clean-checkout check; run them in the optional source-validation step below. See [latest recorded results](pr-15-branding-validation.md), not a guarantee of fresh results on every device.

## Original-layout PDF (optional, permission-gated)

The default build attempts the configured official source and can generate a distinct watermarked answer copy if retrieval/verification fails. The local verified blank-file selection is optional. The live preview uses the separate hosted configuration with documented owner approval for that deployment; a new distributor must establish permission independently. Do not commit blank government PDFs, completed applications or applicant information.

Obtain the exact blank source from the [form inventory](form-inventory.md); place it in ignored `local-forms/IncomeGeneralApplicationForm.pdf`. Expected SHA-256: `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`. It is one 612 × 792 pt page, rotation zero, without AcroForm fields. These checks do not validate the meanings or placements of fields.

With that exact local PDF present, run:

```sh
npm run inspect-pdfs -- local-forms/IncomeGeneralApplicationForm.pdf
npm run test:telangana-local
```

The strict verifier checks the source checksum and geometry and fails if the file is missing or wrong. Do not treat an absent source as a pass, and do not weaken the verifier to make a clean checkout pass. Ordinary local demo development does not require the source. Reuse approval is necessary for redistribution in a hosted build.

After confirming redistribution permission, run the default regression suite first with hosted mode unset. Then, on Bash:

```sh
export VITE_TELANGANA_USE_HOSTED_FORM=true
export SEVATATKAL_TEMPLATE_REUSE_APPROVED=true
export SEVATATKAL_APPROVED_TEMPLATE_SOURCE=local-forms/IncomeGeneralApplicationForm.pdf
npm run build
sha256sum dist/forms/approved/telangana-income.pdf
npx playwright test tests/e2e/telangana-income-certificate.spec.ts -g "hosted original PDF"
```

PowerShell equivalent:

```powershell
$env:VITE_TELANGANA_USE_HOSTED_FORM = 'true'
$env:SEVATATKAL_TEMPLATE_REUSE_APPROVED = 'true'
$env:SEVATATKAL_APPROVED_TEMPLATE_SOURCE = 'local-forms/IncomeGeneralApplicationForm.pdf'
npm run build
Get-FileHash dist/forms/approved/telangana-income.pdf -Algorithm SHA256
npx playwright test tests/e2e/telangana-income-certificate.spec.ts -g "hosted original PDF"
```

The postbuild script rejects unapproved, missing or mismatched sources and stages only the verified blank PDF in `dist/forms/approved/`. Hosted mode retains answers and offers retry if the source is unavailable or altered rather than silently producing a different format. The focused browser test mocks missing/incorrect assets; also inspect the actual staged file.

## Hosting on Amplify Gen 3

The checked-in `amplify.jsonc` defines a static build/output and SPA fallback. Use the AWS Amplify Gen 3 skill and the authenticated AWS account approved for your project. The competition preview already exists; do not create a second app or deploy production merely to reproduce the demo. Use your own approved app and environment if operating independently. See [skill evidence](amplify-skill-evidence.md) and [cost assumptions](cost-analysis.md).

The owner previously deployed an inspected prebuilt `dist` to the existing preview using:

```sh
aws amplifygen3 deploy --app sevatatkal-ai --env preview --prebuilt dist --region ap-southeast-2
```

This is historical release guidance for an authorized operator, not a command to run against someone else's account. Check the intended app, environment, region, approval and build before deployment. Run the following against your own approved HTTPS origin (replace the example variable):

```sh
npm run verify:amplify-https -- "$PREVIEW_URL" --expect-hosted-template
PLAYWRIGHT_BASE_URL="$PREVIEW_URL" npx playwright test --config playwright.production.config.ts
```

Omit `--expect-hosted-template` for a default build. Capture deployment ID, asset hash, smoke checks and owner acceptance; stop if checks fail. Unset the three temporary build variables after use. Review the [privacy boundary](privacy-and-security.md) and [field-mapping checklist](forms/telangana-income-certificate.md) before any real-world rollout.
