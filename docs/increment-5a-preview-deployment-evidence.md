# Increment 5A — Preview Deployment Evidence

## AWS Amplify skill usage

The AWS Amplify Gen 3 skill was loaded and actively used for this deployment. Its `references/core-routes.md` guidance confirmed the static SPA fallback behavior and that missing files with extensions remain 404s on Amplify. Its `references/deployment-deploy.md` guidance was used to verify the existing app and locally build before deployment, deploy the prebuilt output to the named preview environment, and report the CLI-returned URL rather than constructing one.

The AWS billing and cost-management skill was also loaded while checking the existing plan. The app metadata returned by `aws amplifygen3 app get` does not expose a billing-plan field. Existing local owner notification evidence states Basic; no plan-changing operation was performed. The notification image is intentionally excluded from Git, so the plan statement is based on that owner-provided evidence rather than an independent plan API result.

## Existing app and deployment

- App: `sevatatkal-ai`, Amplify Gen 3, region `ap-southeast-2`.
- Existing environment targeted: `preview`.
- Deployment: `vijuhps33q`, status `SUCCEEDED`.
- Deployed application commit: `f849973` (the subsequent `8b9dc39` changes only the host-aware smoke-test assertion).
- Preview URL reported by the CLI: <https://preview-3yyb--sevatatkal-ai.amplify.app>
- Deployment monitor: <https://ap-southeast-2.console.aws.amazon.com/amplifygen3/apps/sevatatkal-ai/deployments/preview/vijuhps33q>
- The app metadata lists no production URL, and no production deployment was requested or performed.
- Deployment used the existing app and environment with `--prebuilt dist`. No new app, backend, AWS resource, paid service, or plan change was created.

## Live verification

`npm run verify:amplify-https -- https://preview-3yyb--sevatatkal-ai.amplify.app` passed:

- Homepage, demo route, service entry, privacy page, and the Telugu Income Certificate preview returned HTTPS HTML 200.
- Managed `Strict-Transport-Security` and `X-Content-Type-Options: nosniff` headers were present.
- Missing JavaScript, image, OCR, PDF, source-form, screenshot, and unapproved-audio paths returned non-HTML 404s.
- The original government PDF and local test PDF were not publicly bundled.
- The script reported no custom Content-Security-Policy; Amplify Gen 3 static hosting does not configure one through `amplify.jsonc`.

Remote `npm run test:e2e:production` passed all five smoke tests against the live preview. These covered route gating, the service-specific QR destination, same-origin OCR assets/worker/WebAssembly, downloadable fictional samples, and browser speech handoff. The Telangana service entry remains information-only; hosted `/dev/*` routes remain unavailable. Local production preview testing also passed all five smoke tests.

## Validation

| Check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm test` | Passed: 19 files, 163 tests |
| `npm run build` | Passed; the existing large rendering-chunk advisory remains |
| `npm run test:e2e -- --workers=1` | Passed: 81 tests |
| `npm run evaluate:ocr` | Passed: 3 browser-local OCR evaluations |
| `npm run test:e2e:production` | Passed locally and remotely: 5 tests each |
| `npm run test:telangana-local` | Passed checksum, page count, geometry, rotation, and no-AcroForm checks |
| `npm run inspect-pdfs` | Parsed local source and demonstration PDFs; mapping verification remains pending |
| `git diff --check` | Passed before commits |

The build now removes `dist/tests` and `dist/screenshots` after Vite copies public assets. Production output inspection found no PDF or screenshot files; the remaining JPG is the existing site image. The original source PDF checksum remains `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`.

## Mapping and acceptance limits

The historical 21 coordinate-bearing proposals remain unapproved. The current matrix documents 22 candidate field IDs and 23 rectangles because `ward-village` has two segments and `income-total` is a new candidate. Every mapping remains pending owner verification; no field meaning or position was promoted to verified.

No government submission, automated signature, production deployment, or physical Motorola Edge 70 acceptance test was performed. Continue to use fictional values only and follow the device-retake checklist in [Increment 4C](increment-4c-income-certificate-preview.md).
