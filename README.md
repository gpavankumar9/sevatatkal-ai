# SevaTatkal AI

**Scan. Speak. Apply.**

**Simplifying paperwork. Empowering every citizen.**

SevaTatkal AI is an independent Social Good prototype, positioned around accessible public services through QR, voice and document intelligence. Today, this prototype provides voice/text guidance for a small set of form drafts. QR scanning and OCR-based document intelligence are roadmap items and are not implemented.

The project is not affiliated with any government authority and cannot approve or expedite applications. It retains an enterprise-style design system with accessible, multilingual public pages.

## Supported forms

- Telangana MeeSeva Income Certificate Application
- Bihar Social Security Pension Application
- Massachusetts SNAP Benefits Application for Seniors

## Supported languages

- English (en-US)
- Telugu (te-IN)
- Hindi (hi-IN)

## Local setup

```powershell
npm install
npm run dev
npm run inspect-pdfs
npm run lint
npm run test
npm run build
npm run test:e2e
```

Government PDFs belong in `local-forms/`, which is excluded from Git until redistribution permissions are reviewed.

## Privacy and disclaimer

- Use fictional applicant data only.
- Applicant answers remain in transient browser memory in the prototype.
- Do not store applicant details in browser storage or upload them to AWS.
- Microphone and speech recognition are explicit, user-controlled actions.
- Text input is always available.
- Generated PDFs must remain unsigned drafts.
- The project is not affiliated with any government authority.

## Current status

The current release provides the public product shell, form library, form detail states, multilingual interface selector, and a fictional sample workflow. No OCR or QR workflows are implemented. AWS deployment, real government PDF field mapping, and visual Unicode validation remain manual or approval-gated work.

## Routes

- `/` - homepage
- `/forms` - form library
- `/forms/:id` - form details
- `/apply/:id` - fictional sample or unavailable application state
- `/review`, `/complete`, `/help`, `/about`, `/privacy`
- `/dev/readiness` - local technical diagnostics

The diagnostics route contains a speech-to-PDF proof of concept. Its transcript and applicant fields start empty; speak or type, extract drafts, review and confirm individual answers, and then generate a synthetic PDF. Fictional samples are available only via **Load sample data**. **Clear all** resets the in-memory session. See [Increment 0 readiness](docs/increment-0-readiness.md) for supported phrases, manual testing steps and limitations. Use fictional data only; browser recognition may use an external service. No real government forms are filled.

Increment 1A remains **incomplete and not public-ready**: the developer lab can generate an unsigned, incomplete fictional Telangana draft using 21 positions inspected on a rendered Latin sample. The roles of its two opening name blanks are unverified. Independent user verification, Indic rendering review and the remaining field mappings are pending. See [Telangana inventory](docs/forms/telangana-income-certificate.md) and [Increment 1A validation](docs/increment-1a-validation.md). Run `npm run test:telangana-local` with the original PDF in `local-forms/`.

See the [product roadmap](docs/product-roadmap.md) for staged plans and readiness gates.

# sevatatkal-ai
