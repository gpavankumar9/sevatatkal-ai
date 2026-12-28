# SevaTatkal AI

**Scan. Speak. Apply.**

**Simplifying paperwork. Empowering every citizen.**

SevaTatkal AI is an independent Social Good prototype, positioned around accessible public services through QR, voice and document intelligence. This release offers one fictional, multilingual conversation demo and developer diagnostics. QR entry and OCR are planned, not implemented.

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
npm run inspect-pdfs
npm run test:telangana-local
```

Government PDFs belong in ignored `local-forms/`; do not commit them. The Telangana local check skips when its source PDF is absent.

## Conversation and privacy

- Start voice explicitly; questions play before recognition starts. Final, non-empty results progress automatically.
- Text entry is always available. Browser recognition and speech playback are detected independently; recognition may use an external provider and is not claimed to be local.
- Answers, provenance, validation and review state stay in transient in-memory session state. Refresh or ending the session does not restore applicant data.
- This prototype has no backend persistence, applicant analytics, or government submission. Use fictional information only.
- Final confirmation is a prototype review, not a legal signature or government submission. Editing invalidates that confirmation and any associated PDF snapshot.

## Routes and diagnostics

- `/` - product homepage
- `/forms` and `/forms/:id` - form library and availability
- `/apply/demo` - fictional sample; other IDs are gated or unavailable
- `/review`, `/complete`, `/help`, `/about`, `/privacy`
- `/dev/readiness` - developer speech/PDF diagnostics and Telangana mapping lab

The developer diagnostics remain separate from the public conversation engine. They use fictional values and local files; they do not make real-form workflows verified or public-ready.

## Telangana readiness

The 21 existing coordinate mappings were preserved. Their status is limited to developer calibration/testing; this increment did not independently verify them or alter PDF coordinates. Meanings of both opening name blanks, the multiline ward/village area, total-income placement, other-income description, declaration/signature areas, and Telugu PDF shaping still need manual review. The Telangana guided workflow stays gated. See [the Telangana inventory](docs/forms/telangana-income-certificate.md) and [Increment 1C validation checklist](docs/increment-1c-validation.md).

## Roadmap

See [the product roadmap](docs/product-roadmap.md) for the planned 2A camera/browser OCR, 2B extraction and session integration, 2C QR entry and gated Telangana verification, 3 Bihar/Massachusetts expansion, 4 impact/accessibility, and 5 AWS Amplify deployment and project submission. These are plans, not implemented features or authorization to create AWS resources.
