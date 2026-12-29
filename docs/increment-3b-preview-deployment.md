# Increment 3B — Preview deployment record

**Date:** 2026-12-29
**Status:** Preview deployment succeeded; production was not deployed.

## Approval and scope

The owner confirmed the authenticated AWS account and explicitly approved creating the app and deploying its preview. AWS identity verification and the app-name availability check succeeded in `ap-southeast-2`. The full account identifier is intentionally not recorded.

The owner confirmed AWS Amplify Basic plan activation through a console notification dated 2026-12-29. The plan has no monthly subscription price. AWS's [Amplify pricing page](https://aws.amazon.com/amplify/pricing/) describes Basic usage as free and says resources pause when their included limits are reached. No paid plan upgrade was performed.

## Deployment

| Item | Result |
|---|---|
| Amplify Gen 3 app | `sevatatkal-ai` |
| Region | `ap-southeast-2` |
| Environment deployed | `preview` |
| Deployment ID | `twxkr0kn5b` |
| Deployment status | `SUCCEEDED` |
| Live HTTPS URL | [Open preview](https://preview-3yyb--sevatatkal-ai.amplify.app) |
| Build duration | 8.1 seconds |
| Deploy duration | 1.9 seconds |
| Total reported duration | 12 seconds |

The CLI also initialized the app's `production` environment, as part of Gen 3 app creation. No deployment was made to it. No GitHub integration or custom domain was configured. The app has no backend configured.

The existing static Vite settings were retained: `npm ci`, `npm run build`, `dist`, and `spa_fallback: "/index.html"`. No custom response-header configuration was added. Amplify returned HSTS (`max-age=47304000`) and `X-Content-Type-Options: nosniff`; no CSP was present, consistent with the documented limitation for plain static Vite apps.

## Cost and usage

- **Amplify plan subscription:** $0/month under the owner-confirmed Basic plan.
- **Amplify usage:** one app and one successful preview deployment. The build service reported an 8.1-second build and a 1.9-second deployment. Basic usage is included up to the plan's limits; AWS says exhausted resources pause until the next month rather than accrue an Amplify overage.
- **Cost Explorer check:** a daily `UnblendedCost` query for 2026-12-29 returned no AWS Amplify cost records and `$0.00 USD` for that service. This is account-wide, not attributable to this app, and same-day billing data can be delayed or estimated.
- **Cost Explorer query fee:** one `GetCostAndUsage` call was made. AWS's [Cost Explorer pricing page](https://aws.amazon.com/aws-cost-management/aws-cost-explorer/pricing/) lists the primary billing-view API request at `$0.01`; this is a Cost Explorer query fee, not an Amplify hosting fee, and may appear in billing data later.
- **Other services:** no database, auth, Bedrock, Polly, Transcribe, custom domain, or other application backend service was created.

## Deployment safeguards

The deployment source includes explicit `.amplifyignore` exclusions for credentials/configuration, local PDFs and fixtures, account screenshots, and all audio recordings. No credential-like files or Telugu audio assets were found in the repository inventory. The deployed site returned non-HTML 404 responses for the synthetic PDF fixture, local-form PDF path, and an unapproved Telugu audio path.

The public journey remains explicitly fictional. No government submission workflow was enabled. Production diagnostics remain closed by default; the developer route displayed the not-found page in the deployed browser test.

## Validation results

### HTTPS checker

`npm run verify:amplify-https -- https://preview-3yyb--sevatatkal-ai.amplify.app`

- PASS: `/`, `/apply/demo`, `/start/demo?lang=te-IN`, and `/privacy` returned HTTPS HTML 200.
- PASS: HSTS and `X-Content-Type-Options: nosniff` were present.
- PASS: missing JS, PNG, WASM, synthetic PDF, local-form PDF, and Telugu MP3 paths returned non-HTML 404s.
- INFO: no CSP header was present; this is a known static Gen 3 limitation.

### Remote production browser tests

`PLAYWRIGHT_BASE_URL=https://preview-3yyb--sevatatkal-ai.amplify.app npx playwright test --config playwright.production.config.ts`

- PASS — direct SPA routes and production-default diagnostics restriction.
- PASS — QR poster destination used the deployed HTTPS origin and opened the fictional demo.
- PASS — same-origin OCR worker and WebAssembly completed recognition.
- PASS — browser speech/recognition handoff test using browser API mocks.
- SKIPPED — diagnostics-only fictional PDF test, because diagnostics were not enabled.

### Local checks

- `npm test` — PASS, 120 tests.
- `npm run lint` — PASS.
- `npm run test:e2e:production` — PASS, 4 tests; diagnostics-only PDF test skipped.
- `node --check scripts/verify-amplify-https.mjs` — PASS.
- Production build completed and copied the 13 configured same-origin OCR assets. The existing large-chunk advisory remains.

Browser speech was validated with mocks, not manually on physical devices. Preview-only manual device testing remains available for owner review.
