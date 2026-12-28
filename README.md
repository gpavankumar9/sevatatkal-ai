# SevaTatkal AI

**Scan. Speak. Apply.**

**Simplifying paperwork. Empowering every citizen.**

SevaTatkal AI is an independent Social Good prototype, positioned around accessible public services through QR, voice and document intelligence. The public experience offers one fictional, multilingual demo with optional browser-local OCR, voice and text. OCR suggestions enter the shared session only after an explicit review; no real government application is enabled. QR entry is not implemented.

The project is not affiliated with any government authority. It does not determine eligibility, submit government applications, or promise expedited approval. The enterprise-style design system is retained.

## Forms and languages

The registry covers Telangana Income Certificate, Bihar Social Security Pension and Massachusetts SNAP for Seniors. **All real-form guided workflows remain unavailable** pending source, requirement, mapping and visual verification. Only `/apply/demo` opens the fictional sample; unknown application IDs remain unavailable.

The sample conversation supports English (`en-US`), Telugu (`te-IN`) and Hindi (`hi-IN`). Conversation language is separate from document output language; the fictional demo's output language is fixed to English.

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

## Conversation and privacy

- Start voice explicitly; questions play before recognition starts. Final, non-empty results progress automatically.
- Text entry is always available. Browser recognition and speech playback are detected independently; recognition may use an external provider and is not claimed to be local.
- Answers, provenance, validation and review state stay in transient in-memory session state. Refresh or ending the session does not restore applicant data.
- The fictional demo accepts fictional JPEG/PNG samples for browser-local OCR. Review and explicitly accept all selected values before they can answer demo questions; conflicting, invalid and unmapped values are not accepted automatically.
- This prototype has no backend persistence, applicant analytics, or government submission. Use fictional information only.
- Final confirmation is a prototype review, not a legal signature or government submission. Editing invalidates that confirmation and any associated PDF snapshot.

## Routes and diagnostics

- `/` - product homepage
- `/forms` and `/forms/:id` - form library and availability
- `/apply/demo` - fictional sample with optional document scan, voice or text; other IDs are gated or unavailable
- `/review`, `/complete`, `/help`, `/about`, `/privacy`
- `/dev/readiness` - developer speech/PDF diagnostics and Telangana mapping lab
- `/dev/document-intelligence` - developer-only browser-local OCR lab with fictional samples

The developer diagnostics remain separate from public session data. The public demo and developer OCR lab process JPEG/PNG images with a local browser worker and retain images and recognized text only in page memory. OCR assets are prepared from installed packages by `predev` and `prebuild`; generated `public/ocr/` files are ignored by Git. See [Document Intelligence](docs/document-intelligence.md), the [Increment 2A validation guide](docs/increment-2a-validation.md), [OCR accuracy evaluation](docs/ocr-evaluation.md), and [Increment 2B validation](docs/increment-2b-validation.md). Run `npm run evaluate:ocr` for the opt-in, real-browser fixture/configuration benchmark; it takes several minutes and runs local OCR only.

## Telangana readiness

The 21 existing coordinate mappings were preserved. Their status is limited to developer calibration/testing; this increment did not independently verify them or alter PDF coordinates. Meanings of both opening name blanks, the multiline ward/village area, total-income placement, other-income description, declaration/signature areas, and Telugu PDF shaping still need manual review. The Telangana guided workflow stays gated. See [the Telangana inventory](docs/forms/telangana-income-certificate.md) and [Increment 1C validation checklist](docs/increment-1c-validation.md).

## Roadmap

See [the product roadmap](docs/product-roadmap.md) for completed 2A browser OCR and 2B reviewed document-to-session integration, planned 2C QR entry and gated Telangana verification, 3 Bihar/Massachusetts expansion, 4 impact/accessibility, and 5 AWS Amplify deployment and project submission. These plans are not authorization to create AWS resources or enable public government workflows.
