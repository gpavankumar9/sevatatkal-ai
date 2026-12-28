# SevaTatkal AI Product Scope

## Product identity

- **Category:** Social Good
- **Tagline:** Scan. Speak. Apply.
- **Mission:** Simplifying paperwork. Empowering every citizen.
- **Positioning:** Accessible public services through QR, voice and document intelligence.

The tagline and positioning describe the direction of the product, not the current feature set. Allowlisted QR entry links and browser-generated posters are available for the fictional demo and three information-only service pages; the website does not scan QR codes itself. Browser-local OCR is available only in the fictional public demo and developer diagnostics; it is not connected to any real government application.

## Current prototype

The application includes a public shell, multilingual interface selection (English, Telugu and Hindi), a small form library, a fictional sample workflow, browser voice/text interaction, local diagnostic PDF tooling and safe QR service posters. The consent-gated `/dev/telangana-demo` exercises shared OCR, conversation, income reconciliation and review components with fictional values, and can generate a synthetic fictional summary PDF after confirmation. The separate `/dev/readiness` route provides calibration diagnostics. Neither route activates a public or government application workflow.

## Out of scope

No government portal integration, verification services, signatures, accounts, applicant database storage, document upload storage, in-app QR scanner, RAG, or mobile applications. The prototype is not affiliated with a government authority and does not claim to approve or expedite applications.

## Product principles

- Preserve accessible, plain-language and multilingual interaction.
- Keep data handling explicit and minimize applicant data exposure.
- Publish only form flows whose sources, scope, field mappings and rendering have been verified.
- Treat QR payloads as untrusted service navigation only; they do not prove government issuance or service verification.
- Keep document-intelligence use limited to fictional samples until separately verified.
