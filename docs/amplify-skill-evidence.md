# AWS Amplify skill usage evidence

Evidence captured during Increment 3A preparation; no AWS application or deployment was created.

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
