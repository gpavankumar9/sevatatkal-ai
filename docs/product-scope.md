# SevaTatkal AI Product Scope

## Product identity

- **Category:** Social Good
- **Tagline:** Scan. Speak. Prepare.
- **Mission:** Simplifying paperwork. Empowering every citizen.
- **Positioning:** Accessible public services through QR, voice and document intelligence.

The tagline and positioning describe the direction of the product, not the current feature set. Allowlisted QR entry links and browser-generated posters are available for the fictional demo, the Telangana fictional Income Certificate preview, and three information-only service pages; the website does not scan QR codes itself. Browser-local OCR is available only in fictional journeys and local developer diagnostics; it is not connected to any real government application.

## Current prototype

The application includes a public shell, multilingual interface selection (English, Telugu and Hindi), a small form library, fictional sample workflows, browser voice/text interaction, local diagnostic PDF tooling and safe QR service posters. `/telangana-income-certificate-demo` is a public, fictional-only preview that reuses local OCR, conversation, review and watermarked original-form rendering. It requires the user to select the original PDF locally, keeps it in the browser, discloses unmapped fields and does not submit anything. All `/dev/*` routes are limited to local development and are disabled in hosted builds.

## Out of scope

No government portal integration, verification services, signatures, accounts, applicant database storage, document upload storage, in-app QR scanner, RAG, or mobile applications. The prototype is not affiliated with a government authority and does not claim to approve or expedite applications.

## Product principles

- Preserve accessible, plain-language and multilingual interaction.
- Keep data handling explicit and minimize applicant data exposure.
- Publish only form flows whose sources, scope, field mappings and rendering have been verified.
- Treat QR payloads as untrusted service navigation only; they do not prove government issuance or service verification.
- Keep document-intelligence use limited to fictional samples until separately verified.
