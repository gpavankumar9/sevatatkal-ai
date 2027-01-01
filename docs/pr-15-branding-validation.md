# PR 15 branding validation and preview deployment

PR #15 aligns the current public branding to **Scan. Speak. Prepare.** Its original head was `81b1f6a`; the tested head was `feeb0f6b707affc4f1586df0dc7b8f8fc33aec71`, merged as `bd9fc7277e0a2bfc6ea5bbadc64edfbc1e39eec9`. The merged source tree matched the tested tree. The review also corrected the 5I unit-test count description: the 58 source-located tests are included in, not additional to, the unified 221.

## Validation

| Check | Result |
|---|---|
| Lint | PASS; existing `react(set-state-in-effect)` warning in `DocumentCapture.tsx` |
| Unified unit suite | PASS; 221 tests across 22 files, including 58 source-located tests |
| Production build | PASS; existing large-chunk advisory |
| Full Playwright E2E, one worker, no retries | PASS; 89 passed, one hosted-only test skipped in the normal run |
| Hosted PDF missing/wrong asset, retry and download | PASS separately with the hosted flag enabled |
| Navigation, QR, Help, accessibility and responsive checks | PASS, including English, Telugu and Hindi public navigation |
| OCR evaluation | PASS; 3 tests |
| Telangana PDF inspection and local validation | PASS; checksum, one page, 612 x 792 pt, rotation 0 and no AcroForm fields |
| Hosted production build and local smoke | PASS; 6 tests, including homepage title, Open Graph title and QR poster branding |
| Deployed preview smoke | PASS; 6 tests, including branding, application navigation, QR and Help |
| Deployed Telugu QR voice and PDF download | PASS; decoded QR, mocked speech, downloaded original-layout watermarked draft |
| Deployed HTTPS and hosted PDF | PASS; HTTPS, HSTS, nosniff, excluded-path 404s and approved PDF SHA verified |

The approved source SHA-256 was `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`. PDF field mapping and placement remain unverified. Automated speech uses mocks; it does not establish real-device speech performance. A Content-Security-Policy header was not present.

## Deployment

- AWS Amplify Gen 3 app `sevatatkal-ai`, existing `preview` environment, region `ap-southeast-2`.
- Deployment `c2dlgih6af` succeeded on 1 January 2027: [Preview](https://preview-3yyb--sevatatkal-ai.amplify.app) | [Monitor](https://ap-southeast-2.console.aws.amazon.com/amplifygen3/apps/sevatatkal-ai/deployments/preview/c2dlgih6af).
- The source build used the approved hosted-template configuration. After deployment, all three temporary preview variables were unset, restoring the previously empty variable list; the deployment retains its build-time settings.
- Production remains undeployed; no AWS resources were created.

## Owner acceptance update (1 January 2027)

The owner confirmed that both voice and OCR-assisted flows work on a physical mobile device. This confirms the tested MVP journeys only; it does not establish representative device/browser coverage, field-mapping correctness, accessibility/security review, or production readiness. The demonstration is not for government submission.
