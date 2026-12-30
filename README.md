# SevaTatkal AI

**Scan. Speak. Apply.**

**Simplifying paperwork. Empowering every citizen.**

SevaTatkal AI is an independent Social Good prototype, positioned around accessible public services through QR, voice and document intelligence. Its fictional demos offer optional browser-local OCR, voice and text, plus QR entry links and printable service posters generated in the browser. OCR suggestions enter the shared session only after an explicit review; no real government application is enabled.

The project is not affiliated with any government authority. It does not determine eligibility, submit government applications, or promise expedited approval. The enterprise-style design system is retained.

## Try the Telangana income certificate demo

Open [the Telugu preview](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN) or scan the Telangana demo QR from [Service posters](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters). Use invented details only. Choose voice, camera or typing. Review the entries together, then generate an unsigned, watermarked draft. If the blank form cannot be verified, download a printable copy of your answers without selecting a file. Only the optional original layout needs a verified blank form. Neither output can be submitted.

[Architecture and data flow](docs/architecture.md) · [Hackathon walkthrough and evidence checklist](docs/submission-5b.md) · [Roadmap](docs/product-roadmap.md)

## Forms and languages

The registry covers Telangana Income Certificate, Bihar Social Security Pension and Massachusetts SNAP for Seniors. **All real-form guided workflows remain unavailable** pending source, requirement, mapping and visual verification. `/apply/demo` is the public fictional sample. `/telangana-income-certificate-demo` is a fictional-only, watermarked preview using pending candidate placements, not a government application. `/dev/telangana-demo` produces a separate synthetic fictional summary PDF. Source-PDF calibration remains in `/dev/readiness`.

The sample conversation supports English (`en-US`), Telugu (`te-IN`) and Hindi (`hi-IN`). Conversation language is separate from document output language; the fictional demo's output language is fixed to English. Its age value is calculated from date of birth and shown read-only.

## Local setup

```powershell
npm install
npm run dev
npm run lint
npm run build
npm run test
npm run test:e2e
npm run evaluate:ocr
npm run inspect-pdfs
npm run test:telangana-local
```

Government PDFs belong in ignored `local-forms/`; do not commit them. The Telangana local check skips when its source PDF is absent.

The poster picker offers one active Telangana preview. Bihar and Massachusetts are marked as coming soon. Existing direct links still work. Posters use the current trusted app origin by default. Localhost posters display a warning and will not work from another device. For future HTTPS hosting, set `VITE_POSTER_PUBLIC_ORIGIN` to the trusted deployment origin (scheme and host only) before building; arbitrary destinations, paths and redirect parameters are rejected. No deployment or cloud resource is created by this feature.

## Conversation and privacy

- Start voice explicitly; questions play before recognition starts. The browser voice is used first; when that language's voice is unavailable or playback fails, an owner-provided local recording may be used. No approved recordings are shipped, so the fallback remains unavailable until assets are reviewed and added.
- Text entry is always available. Browser recognition and speech playback are detected independently; recognition may use an external provider and is not claimed to be local.
- Answers, provenance, validation and review state stay in transient in-memory session state. Refresh or ending the session does not restore applicant data.
- The fictional demo accepts fictional JPEG/PNG samples for browser-local OCR. Review and explicitly accept all selected values before they can answer demo questions; conflicting, invalid and unmapped values are not accepted automatically.
- QR URLs contain only a registered service ID and optional allowlisted language. QR generation, PNG download and poster printing run in the browser. Entry links never request camera or microphone access; the fictional demo presents those options after the user continues.
- This prototype has no backend persistence, applicant analytics, or government submission. Use fictional information only.
- Final confirmation is a prototype review, not a legal signature or government submission. The Telangana diagnostic PDF is a synthetic summary, not a government form; editing invalidates confirmation and removes its preview/download.

## Routes and diagnostics

- `/` - product homepage
- `/forms` and `/forms/:id` - form library and availability
- `/apply/demo` - fictional sample with optional document scan, voice or text; other IDs are gated or unavailable
- `/start/:serviceId` - allowlisted QR entry; government services remain information-only
- `/telangana-income-certificate-demo` - QR-accessible fictional-only Telangana preview
- `/service-posters` - local QR generation and printable A4 service posters
- `/review`, `/complete`, `/help`, `/about`, `/privacy`
- `/dev/readiness` - developer speech/PDF diagnostics and Telangana mapping lab
- `/dev/telangana-demo` - consent-gated fictional OCR/conversation/income/review journey with a synthetic fictional PDF summary
- `/dev/document-intelligence` - developer-only browser-local OCR lab with fictional samples

The developer diagnostics remain separate from public session data. The public demo and developer OCR lab process JPEG/PNG images with a local browser worker and retain images and recognized text only in page memory. OCR assets are prepared from installed packages by `predev` and `prebuild`; generated `public/ocr/` files are ignored by Git. See [Document Intelligence](docs/document-intelligence.md), the [Increment 2A validation guide](docs/increment-2a-validation.md), [OCR accuracy evaluation](docs/ocr-evaluation.md), [Increment 2B validation](docs/increment-2b-validation.md), [QR service access](docs/qr-service-access.md), [Increment 2C.1 validation](docs/increment-2c1-validation.md), [local audio recording inventory](docs/audio-recording-inventory.md), and [Increment 2C.2.3 validation](docs/increment-2c2-3-validation.md). Run `npm run evaluate:ocr` for the opt-in, real-browser fixture/configuration benchmark; it takes several minutes and runs local OCR only.

## Telangana readiness

The public preview asks for fictional data only and never submits an application. Scanning is optional; OCR and explicit document-owner selection precede review, and names are not inferred. At generation the browser attempts to retrieve and verify the configured official PDF by checksum and structure. If retrieval times out, CORS blocks the request or verification fails, the browser generates a separate watermarked answer copy. The user can still choose a blank original locally for verification. The source is not bundled because redistribution permission is unconfirmed. Candidate placements, omissions and the watermark remain visible, and the demo relies on consent because it cannot detect real documents. The opening-name roles, multiline ward/village region, ration-card semantics, other-income description, total-income placement, required/conditional fields, declaration/signature boundaries and Telugu output still require human review. See [the reviewer checklist](docs/forms/telangana-income-certificate.md).

## Roadmap

The static preview runs on AWS Amplify Gen 3. See [the product roadmap](docs/product-roadmap.md) for the release gates and remaining accessibility, mapping and device tests.
