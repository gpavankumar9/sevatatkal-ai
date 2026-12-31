# Public navigation and help hotfix (Increment 5I)

Owner acceptance identified a first-time visitor dead end: home → Start an application → Telangana Income Certificate showed a disabled button even though the dedicated QR preview worked. Public terminology was unclear and Help and How it works were not actionable.

- The library now distinguishes the available Telangana demo from the planned Bihar and Massachusetts applications. The Telangana detail links to the existing public preview and QR page. The official-form registry and direct official application routes remain explicitly unavailable; no verification status is upgraded.
- Application QR Codes replaces Service posters in the interface. The URL and QR payload remain unchanged. The page also offers a direct start button.
- How it works and Help explain QR entry, sample front/back OCR, missing-field recovery, voice/text fallback, repeated digits, PDF download and privacy. Copy is provided in English, Telugu and Hindi; Telangana conversation remains English/Telugu, and the separate multilingual demo includes Hindi.
- The README describes the home-page journey. The approved hosted template, voice/OCR logic, data handling, demo video, and infrastructure are unchanged.

## Validation

A local source snapshot matched the base commit source files. Lint (existing DocumentCapture warning), TypeScript, production build in ordinary non-hosted mode (existing chunk-size warning), and 221 unit tests passed. Local Playwright could not launch either the missing bundled Chromium or the incomplete system Chromium wrapper. The six targeted tests therefore did not execute browser assertions. The snapshot lacks some original binary assets. No preview deployment was attempted. Run the full suite and hosted-template checks from a complete clone before merging/deployment.

## Acceptance

1. From home click Start an application; open Telangana; start its demo. Confirm the consent screen and run one voice or OCR-to-draft journey.
2. From the detail page select View application QR code; scan from a second device or start directly. Confirm the correct language (English/Telugu).
3. From any page select How it works; verify the section is visible and actionable. Open Help, expand troubleshooting entries and follow a demo link.
4. Test home, library, detail, QR and Help on desktop and phone, in all UI languages. Hindi navigation may enter the English Telangana demo; the separate multilingual sample supports Hindi.
5. Verify Bihar and Massachusetts remain coming soon; protected diagnostics stay closed and the current hosted PDF remains unchanged.

Deploy only to the existing Amplify preview with the approved hosted-template build configuration after all gates pass. No production deployment or new resources.
