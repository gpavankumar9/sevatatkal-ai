# FormBridge AI

An independent, accessible, multilingual prototype for helping users review government application forms through voice or text. Increment 0 establishes a technical foundation; it does not implement the complete conversational form engine.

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

## Status

Increment 0.2 provides the public product shell, form library, form detail states, multilingual interface selector, and a fictional sample workflow. AWS deployment, real government PDF field mapping, and visual Unicode validation remain manual or approval-gated work.

## Routes

- `/` - homepage
- `/forms` - form library
- `/forms/:id` - form details
- `/apply/:id` - fictional sample or unavailable application state
- `/review`, `/complete`, `/help`, `/about`, `/privacy`
- `/dev/readiness` - local technical diagnostics

The diagnostics route contains a speech-to-PDF proof of concept. Its transcript and applicant fields start empty; speak or type, extract drafts, review and confirm individual answers, and then generate a synthetic PDF. Fictional samples are available only via **Load sample data**. **Clear all** resets the in-memory session. See [Increment 0 readiness](docs/increment-0-readiness.md) for supported phrases, manual testing steps and limitations. Use fictional data only; browser recognition may use an external service. No real government forms are filled.

# formbridge-ai
