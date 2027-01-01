# Public navigation and help hotfix (Increment 5I)

Owner acceptance identified a first-time visitor dead end: home → Start an application → Telangana Income Certificate showed a disabled button even though the dedicated QR preview worked. Public terminology was unclear and Help and How it works were not actionable.

- The library now distinguishes the available Telangana demo from the planned Bihar and Massachusetts applications. The Telangana detail links to the existing public preview and QR page. The official-form registry and direct official application routes remain explicitly unavailable; no verification status is upgraded.
- Application QR Codes replaces Service posters in the interface. The URL and QR payload remain unchanged. The page also offers a direct start button.
- How it works and Help explain QR entry, sample front/back OCR, missing-field recovery, voice/text fallback, repeated digits, PDF download and privacy. Copy is provided in English, Telugu and Hindi; Telangana conversation remains English/Telugu, and the separate multilingual demo includes Hindi.
- The README describes the home-page journey. The approved hosted template, voice/OCR logic, data handling, demo video, and infrastructure are unchanged.

## Validation

PR #14 was merged as `fa41aca`; the tested tree was `6981301`. The navigation E2E coverage now checks the homepage, form library, Application QR Codes, How it works, and Help in English, Telugu, and Hindi. The existing library assertion now targets the application heading precisely; no application behavior changed in this test-only follow-up.

| Check | Result |
|---|---|
| `npm run lint` | PASS; existing `DocumentCapture.tsx` `react(set-state-in-effect)` warning remains |
| `npm run build` | PASS; existing large-chunk advisory remains |
| `npm test` | PASS; 221 tests, including 58 source-located tests |
| Source-located Vitest tests | PASS; 58 tests, rerun separately and already included in the unified total |
| Full Playwright E2E | PASS; 89 passed, 1 hosted-template test intentionally skipped in the normal run |
| Hosted original PDF rejection/retry/download test | PASS; missing and invalid assets rejected, verified source retried, watermarked PDF downloaded |
| Navigation, axe accessibility and responsive layout | PASS; all five requested destinations in all three UI languages |
| OCR evaluation | PASS; all 3 evaluation tests |
| `npm run inspect-pdfs` and `npm run test:telangana-local` | PASS; approved source SHA-256 `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`, one page, 612 x 792 pt, rotation 0, no AcroForm fields |
| Local production-build smoke | PASS; 6 tests |
| Deployed preview smoke | PASS; 6 tests |
| `npm run verify:amplify-https -- <preview-url> --expect-hosted-template` | PASS; HTTPS routes and headers, expected excluded-file 404s, hosted PDF SHA verified |

The PDF's field mapping and placement remain unverified; this validation does not upgrade the form's official status or suitability for submission. The initial E2E run exposed two ambiguous test selectors; the selectors were made precise, and the complete suite passed on rerun.

## Acceptance

**Status: Pending physical owner acceptance.** Automated coverage passed; owner testing on actual devices is still required.

1. From home click Start an application; open Telangana; start its demo. Confirm the consent screen and run one voice or OCR-to-draft journey.
2. From the detail page select View application QR code; scan from a second device or start directly. Confirm the correct language (English/Telugu).
3. From any page select How it works; verify the section is visible and actionable. Open Help, expand troubleshooting entries and follow a demo link.
4. Repeat the home, library, QR, How it works, and Help paths on desktop and phone in English, Telugu, and Hindi. Hindi navigation may enter the English Telangana demo; the separate multilingual sample supports Hindi.
5. Verify Bihar and Massachusetts remain coming soon; protected diagnostics stay closed; confirm the hosted PDF preview and downloaded watermark.

## Preview deployment evidence

- PR #14 is merged to `main` (`fa41acac0b710397386b83c403377c5a89c6fc1d`); tested source tree: `6981301b3d6da0250ddb63ee49c1c9635f5cbac8`.
- Existing AWS Amplify Gen 3 app: `sevatatkal-ai`; environment: `preview`; region: `ap-southeast-2`.
- Deployment `ypphekitvf` succeeded on 31 December 2026. [Preview](https://preview-3yyb--sevatatkal-ai.amplify.app) | [Deployment](https://ypphekitvf--sevatatkal-ai.amplify.app) | [Monitor](https://ap-southeast-2.console.aws.amazon.com/amplifygen3/apps/sevatatkal-ai/deployments/preview/ypphekitvf).
- Build used the approved hosted-template configuration and source SHA above. The deployed PDF endpoint returned HTTPS 200 with `application/pdf` and the verified SHA.
- Temporary preview variables were unset after deployment, restoring the prior empty environment-variable list. The successful deployment retains its hosted-template build values.
- Production remains undeployed. No AWS resources were created.
