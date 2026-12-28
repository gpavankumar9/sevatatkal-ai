# Architecture

```mermaid
flowchart LR
  UI[Accessible multilingual React UI] --> Session[Application session engine]
  Session --> Config[Conversation template configuration]
  Session --> Validation[Typed field validation and income reconciliation]
  Candidate[Trusted candidate providers] --> Session
  UI --> Recognition[Browser recognition adapter]
  UI --> Synthesis[Browser synthesis adapter]
  Session --> Review[Consolidated editable review]
  Review --> Confirm[Single explicit demo confirmation]
  Diagnostics[Developer speech and PDF diagnostics] --> ExistingPDF[Existing PDF inspection and fill modules]
```

## Public application session

`src/engine/application-session.ts` owns configuration-driven session initialization and transitions. A session separates conversation language from document output language and tracks the selected template, fields, draft values, validation, provenance, current question, missing/ambiguous fields, final confirmation and generated PDF snapshot. Field selection skips valid prefilled values, omits inapplicable/protected/calculated fields, and pauses for invalid, ambiguous or discrepant values. A later edit invalidates confirmation and any generated snapshot.

The typed candidate-provider interface can propose values from future trusted components. Conflicting suggestions remain proposals and require an explicit resolution. It is an interface only; no OCR or QR implementation is present.

## Speech

The public conversation uses separate reusable browser recognition and synthesis adapters. Each adapter detects its own browser capability. Recognition applies the selected BCP-47 language, accepts only final non-empty results, invalidates stale events, and can be cancelled before playback. Browser behavior and service locality vary; the UI retains text input and tap-to-speak fallbacks.

The developer speech/PDF diagnostics remain separate. Their historic extraction and PDF workflows are not the public session engine and do not make a government template ready for use.

## Form and PDF boundaries

The shared registry lists the three intended forms, but real guided routes remain gated. The fictional demo is the only public form-like workflow. The existing PDF inspection, mapping and fill modules are preserved for diagnostics. Telangana's 21 coordinate mappings were not changed; their developer-test status is not independent verification. Its calculated category total is not mapped to the PDF.

The browser is the trust boundary for session data. No backend, database, applicant persistence, upload, or analytics are used. Configure an SPA rewrite if hosting the client-side routes, subject to a separate deployment approval.
