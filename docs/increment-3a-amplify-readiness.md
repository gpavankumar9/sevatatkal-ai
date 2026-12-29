# Increment 3A — AWS Amplify Gen 3 deployment readiness

## Status

Prepared for **AWS Amplify Gen 3 only**. This is a static React/Vite site; no backend, database, authentication service, AWS resource, deployment, or paid API was added or created. The Gen 3 app name in configuration is `sevatatkal-ai`.

The official AWS Amplify skill was installed through AWS Agent Toolkit, discovered by the Copilot session, and actively used. See [Amplify skill evidence](./amplify-skill-evidence.md) for the toolkit inventory, version, skill-loading evidence, decisions, and local validation record.

## Gen 3 configuration

[`amplify.jsonc`](../amplify.jsonc) specifies:

- install: `npm ci`
- build: `npm run build`
- output directory: `dist`
- SPA fallback: `/index.html`

The top-level Gen 3 `spa_fallback` serves built files and client-side routes first, then serves `/index.html` for a path with no file extension. A missing file with an extension, for example `/assets/missing.js`, remains a genuine 404. Do not add a catch-all `routes` rewrite. A client route whose last segment contains a dot will not be handled by this fallback; no current SevaTatkal route requires one.

The app's `/dev/*` routes are enabled in local Vite development and disabled in production by default. `VITE_ENABLE_DIAGNOSTICS=true` is an explicit build-time preview option; it is not authentication. Keep the public fictional journey at `/apply/demo` enabled. Do not set the flag in production. If it is enabled in a hosted preview, gate that Gen 3 environment with Amplify access control before sharing it.

## Important static-site response-header limitation

AWS's current [Gen 3 response-header documentation](https://docs.aws.amazon.com/amplify/latest/userguide/custom-headers.html) says a plain static site cannot configure custom response headers through Amplify. `amplify.jsonc` has no header setting. Framework-specific mechanisms exist for supported server/edge frameworks, but this project remains a plain static Vite site.

Accordingly, this increment deliberately does **not** add `customHttp.yml`, a `headers` config key, a backend, a server/middleware, a framework migration, or a switch to legacy Amplify Hosting. There is no custom CSP or X-Frame-Options header configured. Gen 3's platform response behavior for the app's Amplify HTTPS URL should be checked after deployment; the app relies on same-origin OCR assets and does not add third-party script/API origins.

The prepared [`verify-amplify-https.mjs`](../scripts/verify-amplify-https.mjs) script checks the actual HTTPS `Visit` origin, direct SPA paths, Amplify's documented HSTS and `nosniff` headers, and 404s for missing JS/image/WASM assets. It reports the CSP limitation rather than implying that a CSP was configured. It cannot run until an owner-approved deployment supplies a real URL.

## Deployment preparation

No deployment was made. When the owner approves creating an AWS app:

1. Install/update AWS CLI v2 and use Node.js 24+ for the current Amplify Gen 3 CLI. Verify the AWS identity and existing app before creating anything:

   ```sh
   aws amplifygen3 app list
   aws sts get-caller-identity
   ```

   Do not assume a same-named app is empty. If one already exists, inspect it and confirm with its owner before deploying.

2. From the repository root, review `git status` and ignored/untracked files before upload. The Gen 3 CLI uploads the working tree and runs `deploy.install` and `deploy.build` from `amplify.jsonc`; never deploy secrets or unrelated local files.
3. After explicit owner approval, create the app if it does not already exist:

   ```sh
   aws amplifygen3 create --name sevatatkal-ai
   ```

   Then run local validation, followed by the default preview deployment only after the owner authorizes AWS resource creation:

   ```sh
   npm run build
   npm run test:e2e:production
   aws amplifygen3 deploy
   ```

   Use the actual `Visit:` URL printed by the CLI. Do not invent a URL or deploy to production as part of this preparation.

4. Optional GitHub integration is a separate owner decision. Connecting `main` enables automatic production deployments on pushes:

   ```sh
   aws amplifygen3 app edit --git . --git-branch main
   ```

   Connect only the intended repository and branch after the owner approves the resulting automatic deploy behavior.
5. To generate production QR posters, open the stable production environment URL (not a unique deployment/preview URL). The existing origin validator uses the browser's current HTTPS origin by default. If a fixed origin is needed after it is known, set the public Vite variable with the Gen 3 CLI and redeploy; never place secrets in `VITE_*` variables:

   ```sh
   aws amplifygen3 var set VITE_POSTER_PUBLIC_ORIGIN https://<stable-production-host> -e production
   ```

6. To test diagnostic pages in preview, first ensure the preview environment is gated with Gen 3 access control and then set `VITE_ENABLE_DIAGNOSTICS=true` for that environment. Keep it unset or false for production:

   ```sh
   aws amplifygen3 var set VITE_ENABLE_DIAGNOSTICS true -e preview
   aws amplifygen3 var unset VITE_ENABLE_DIAGNOSTICS -e production
   ```

   `var` changes take effect on the next deployment. An environment variable is not access control; do not make a diagnostics-enabled public preview.

After a successful deployment, verify the **actual CLI-reported URL**:

```sh
npm run verify:amplify-https -- https://<actual-Visit-host>/
```

The script checks `/`, `/apply/demo`, `/start/demo?lang=te-IN`, `/privacy`, HSTS, `X-Content-Type-Options: nosniff`, and 404 status/content type for deliberately missing `.js`, `.png`, and `.wasm` assets. It also reports whether a CSP header is present. Repeat against a stable custom domain only after its DNS/TLS setup is owner-approved. No live URL was available during this task.

## Free Basic plan, cost monitoring, and limits

AWS's current [Amplify pricing page](https://aws.amazon.com/amplify/pricing/) lists the Gen 3 **Basic plan at $0/month**. The listed monthly limits include up to 25 apps (2 environments each), 5 vCPU-hours of compute, 400 GB-hours of hosting memory, 1 million CDN requests, and 100 GB data transfer. On Basic, an exhausted allowance pauses that resource until the next month rather than billing an overage. No backend is needed here; do not add one.

Check the current pricing page and AWS account usage immediately before deploying, because plan terms may change. The Basic plan does not make other AWS services free; custom domains, third-party services, or separately created resources can have separate costs. Monitor Amplify usage and AWS Billing regularly, and configure a budget alert if the owner wants notifications. A budget alert is not a hard spend cap. No budget or billing resource was created here.

## Rollback and cleanup

- Inspect deployments with `aws amplifygen3 deployment list --env preview`. A preview rollback can use `aws amplifygen3 rollback --env preview`; to restore a selected prior deployment, use its ID with `aws amplifygen3 deployment promote --id <deployment-id> --env preview`. Production rollback/promotion requires the owner's explicit approval. Confirm the result with `aws amplifygen3 deployment get --env <env>`.
- To stop hosting, first review the app, environments, and integrations. After the owner confirms the destructive action, `aws amplifygen3 app delete --app sevatatkal-ai --yes` deletes the app and its environments; it cannot be undone. App deletion does not delete separately connected integrations. No app, integration, or environment was created in this increment.

## Preserved behavior and safeguards

- Same-origin Tesseract models, worker, and WASM remain in the Vite `dist` output.
- Browser speech recognition/synthesis, English/Hindi/Telugu choices, and text input remain unchanged. Actual device/browser speech-provider behavior still needs manual verification.
- QR entry and poster generation remain; deployed pages use their validated HTTPS current origin by default.
- Synthetic fictional PDF generation remains in the explicitly enabled diagnostic journey and is covered in local production preview. No PDF coordinate proposals were edited.
- The public `/apply/demo` remains; all government service entries remain information-only. No application submission, government integration, AWS backend, or external paid API was enabled.
- All 21 Telangana PDF coordinate proposals are unchanged from baseline `6566a26`; local checksum/page geometry validation remains passing.

## Test separation and validation

- `npm run test:e2e:production` builds `dist` and tests only `tests/production-e2e` against Vite's production preview.
- `npm run test:e2e:source` isolates `tests/e2e/telangana.spec.ts`, whose direct `/src/...` browser imports require the development server. The existing `npm run test:e2e` continues to run the full development suite.
- To test the explicit diagnostic preview build locally, set `VITE_ENABLE_DIAGNOSTICS=true` during `npm run build`, set `EXPECT_DIAGNOSTICS=true`, and run `npx playwright test --config playwright.production.config.ts`. This uses fictional data only; rebuild without the flag before producing a normal production artifact.

Recorded local validation:

| Command | Result |
|---|---|
| `npm run lint` | PASS |
| `npm run build` | PASS; existing large rendering-chunk advisory remains |
| `npm test` | PASS — 119 tests |
| `npm run test:e2e` | PASS — 57 development browser tests |
| `npm run evaluate:ocr` | PASS — 3 OCR evaluation tests |
| `npm run inspect-pdfs` | PASS — 3 registered PDFs parse; mapping verification remains pending |
| `npm run test:telangana-local` | PASS — checksum, page count, geometry, rotation, no AcroForm |
| `npm run test:e2e:production` | PASS — 3 tests; 1 diagnostics-only test skipped in the default build |
| Flag-enabled production preview | PASS — 4 tests, including fictional PDF preview |
| `npm run verify:amplify-https` | NOT RUN — no deployment URL; no AWS resources were created |

## Remaining owner checks

- Approve account/app creation and a preview deployment; verify the build service, actual Gen 3 URL, default headers, direct-route fallback, and missing-asset 404 behavior with the HTTPS script.
- Review the absence of a custom CSP/X-Frame-Options header as a known limitation of plain static Vite hosting in Gen 3.
- Manually check English/Hindi/Telugu speech on target devices and test mobile QR entry, text fallback, OCR download/recognition, and fictional PDF preview at the deployed HTTPS URL.
- Independently verify the government source mappings and Telangana coordinate proposals before any real government workflow is considered. Such workflows remain disabled.

## Official AWS references

- [AWS Amplify Gen 3: deploy with AI agents](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html)
- [AWS Amplify Gen 3: response-header limitation](https://docs.aws.amazon.com/amplify/latest/userguide/custom-headers.html)
- [AWS Amplify Gen 3: redirects and SPA fallback](https://docs.aws.amazon.com/amplify/latest/userguide/redirects.html)
- [AWS Amplify Gen 3: pricing](https://aws.amazon.com/amplify/pricing/)
