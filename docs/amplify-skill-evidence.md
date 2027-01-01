# AWS Amplify skill usage evidence

Historical evidence captured during Increment 3A preparation; no AWS application or deployment was created at that stage. Later preview deployments are documented below and in the [earlier hosted deployment record](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-5h-place-ocr-final-acceptance.md) and [latest release evidence](pr-15-branding-validation.md).

## Installation and discovery

- `aws agent-toolkit list-installed-skills --output json --no-cli-pager` returned an `aws-amplify` installation under the Toolkit's **Universal** agent target at `~/.agents/skills/aws-amplify/SKILL.md`. This confirms the Toolkit registry reports the skill as installed. The same listing also showed Claude Code and Cline copies; those are not used as evidence for this Copilot session.
- The Agent Toolkit metadata file at `~/.agents/skills/aws-amplify/.aws-skill-metadata` contained `{"version":"v3"}`. `aws agent-toolkit get-skill-metadata --skill-name aws-amplify --region us-east-1 --output json --no-cli-pager` independently returned `name: aws-amplify`, `skillVersion: v3`, and the official reference-file list.
- Copilot's session skill catalog exposed `aws-amplify` at user scope. The session's loaded skill context identified `aws-amplify` as the active skill and supplied its instructions. This is the evidence of discovery and actual use by Copilot; the Toolkit inventory describes its Universal installation target, not a separate Copilot-specific target.
- The skill file and references were read locally from the installed package. Relevant references actively used: `core-app.md`, `core-routes.md`, `core-git.md`, `core-var.md`, `deployment-deploy.md`, `deployment-rollback.md`, `access-control.md`, and `agent-workflows.md`.

## Skill-guided decisions

1. Repository inspection found a Vite/React static SPA and no pre-existing Amplify config or Gen 2 backend markers. The explicit request targets Gen 3, so configuration uses `amplify.jsonc` and does not add Gen 2 commands, backend blocks, AWS resources, or an Amplify client dependency.
2. The skill's Gen 3 app/configuration and routes guidance led to `npm ci`, `npm run build`, `dist`, and top-level `spa_fallback: "/index.html"`. The documented fallback serves extensionless SPA routes while missing files with extensions retain 404 responses.
3. AWS's current [response-header documentation](https://docs.aws.amazon.com/amplify/latest/userguide/custom-headers.html) says a plain static site cannot configure custom response headers through Gen 3. Therefore this preparation deliberately adds no `headers` key, `customHttp.yml`, backend, or framework migration; it records the limitation and supplies an HTTPS verification script for deployment.
4. The skill's deployment workflow recommends local build validation and uses preview as the default. Since the owner explicitly prohibited resource creation, no `aws amplifygen3 create`, `deploy`, or `app edit` command was run. The deployment steps in the readiness guide are owner actions after review.
5. The skill's rollback and access-control references informed the future rollback and preview-protection guidance. The production diagnostic gate is a build-time switch; it is not presented as authentication.

## Generated configuration and validation evidence

- Added [`amplify.jsonc`](../amplify.jsonc) manually from the documented Gen 3 schema to avoid creating an AWS app merely to generate the file. The focused Vitest test parses it as JSON and checks app name, install/build commands, output directory, SPA fallback, and absence of backend/header configuration.
- `npm run build` and `npm run test:e2e:production` validate the app locally. A separate flag-enabled production-preview run checks that the explicitly enabled diagnostics option can render the fictional PDF journey. These are local build/browser checks, not a deployment or cloud routing/header check.
- [`scripts/verify-amplify-https.mjs`](../scripts/verify-amplify-https.mjs) is prepared to check the actual HTTPS `Visit` URL, direct SPA paths, Amplify-managed HSTS and `nosniff`, and 404s for missing JS/image/WASM assets after an owner-approved deployment. It was not run because no deployment URL exists.
- The current AWS docs expose the `aws-amplify` skill as version `v3`. No credentials, account identifiers, deployment URLs, or secrets are recorded here.

Final local validation evidence:

| Check | Result |
|---|---|
| `npm run lint` | PASS |
| `npm run build` | PASS |
| `npm test` | PASS — 119 tests, including Amplify JSONC schema/content assertions |
| `npm run test:e2e` | PASS — 57 development browser tests |
| `npm run evaluate:ocr` | PASS — 3 OCR evaluation tests |
| `npm run inspect-pdfs` | PASS — 3 registered PDFs parsed |
| `npm run test:telangana-local` | PASS — Telangana PDF checksum and geometry checks |
| `npm run test:e2e:production` | PASS — 3 smoke tests; diagnostics-only PDF test skipped in the default build |
| Diagnostics-enabled production preview | PASS — 4 smoke tests including the synthetic PDF |
| `node --check scripts/verify-amplify-https.mjs` | PASS |
| Post-deployment HTTPS script | NOT RUN — no AWS deployment was created |

## Increment 3B preview preflight skill evidence

- The installed `aws-amplify` skill was active for this task. Its locally installed `getting-started.md`, `core-app.md`, `core-routes.md`, and `deployment-deploy.md` references were read and applied.
- Skill guidance was used to verify credentials with `aws amplifygen3 app list` in the requested region, confirm the account identity without recording its full identifier, check for an existing app before creation, retain the top-level SPA fallback, and confirm that `aws amplifygen3 deploy` defaults to `preview`.
- Skill deployment-packaging guidance says the source upload excludes `node_modules`, `.git`, the configured output directory, and ignored files. That review found the tracked `public/tests/fixtures/synthetic-application.pdf` would otherwise be copied into the deployed static output. Added `.amplifyignore` rules for local credentials/configuration, local PDFs and fixtures, unapproved audio, and local console screenshots; the focused unit test guards these exclusions.
- Preflight calls succeeded and found no existing `sevatatkal-ai` app in `ap-southeast-2`. Before owner approval, no create, deploy, paid-plan change, or other AWS resource operation was run.
- Validation after these preflight changes: `npm test` passed (120 tests); `npm run lint` passed; `npm run test:e2e:production` passed (4 tests, 1 diagnostics-only test skipped in the default build); and `node --check scripts/verify-amplify-https.mjs` passed. The local production build copied all 13 expected same-origin OCR assets. The existing large-bundle advisory remains.
- The production E2E configuration now supports `PLAYWRIGHT_BASE_URL` for an owner-approved HTTPS preview run without starting a local server. Its QR check confirms the destination uses the deployed origin and resolves to the fictional demo. The HTTPS checker now expects local PDF fixtures, private local-form PDFs, and unapproved Telugu audio URLs to return non-HTML 404s.
- The preceding bullets record preflight only. Deployment, cloud validation, usage, and cost results after approval are recorded below.

### Post-approval deployment and cost evidence

- After the owner confirmed the authenticated account and explicitly approved creation/deployment, `aws amplifygen3 create --name sevatatkal-ai --region ap-southeast-2` created the app, and `aws amplifygen3 deploy --app sevatatkal-ai -e preview --region ap-southeast-2` completed successfully. The CLI-reported deployment URL and ID, validation results, Basic-plan cost basis, and Cost Explorer result are recorded in [the Increment 3B deployment report](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-3b-preview-deployment.md).
- The `aws-amplify` skill's app and routes guidance informed use of the default `preview` environment and the no-extension SPA fallback; its deployment guidance informed the source exclusions and post-deployment checks. The AWS billing skill's `cost-explorer.md` guidance was used to query the confirmed current date with `UnblendedCost`, daily granularity, and an exclusive end date. The exact date was obtained from the system clock before the query.
- The app metadata reports no backend. Production was not deployed; the app's production environment was only initialized as part of Gen 3 app creation.

## Increment 3C.1 approved preview redeployment

- Copilot explicitly loaded the installed `aws-amplify` skill for the redeployment task. The local `core-app.md`, `deployment-deploy.md`, `core-routes.md`, and `troubleshooting.md` references were read and used.
- Skill guidance was applied by listing Gen 3 apps in `ap-southeast-2` before acting, confirming the existing `sevatatkal-ai` app and active `preview` environment, checking its deployment state, then running `aws amplifygen3 deploy --app sevatatkal-ai -e preview --region ap-southeast-2`. No create, backend, plan, or production command was used.
- The CLI reported deployment `qd9a5k0en1` as `SUCCEEDED` and returned the stable preview URL and deployment URL recorded in [the Increment 3C.1 report](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-3c1-android-speech-playback.md).
- The post-deployment HTTPS checker and remote production browser suite passed. The former verified the required HTTPS routes, headers, and missing-asset 404s; the latter verified routes/diagnostic restrictions, QR routing, same-origin OCR assets/WASM, and mocked speech handoff. The diagnostics-only PDF test was skipped by its production guard.
- No AWS account identifier, credentials, or personal account data are recorded here. Local console screenshots containing account/billing details were excluded from source-control commits and remain excluded from Amplify uploads by `.amplifyignore`.
