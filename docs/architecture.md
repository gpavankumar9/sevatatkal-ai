# Architecture

```mermaid
flowchart LR
  UI[Accessible multilingual React UI] --> Session[Application session engine]
  Session --> Config[Conversation template configuration]
  Session --> Validation[Typed field validation and income reconciliation]
  Candidate[Trusted candidate providers] --> Session
  Capture[Public fictional document capture] --> LocalOCR[Same-origin Tesseract worker]
  LocalOCR --> Mapper[Typed document field mapper]
  Mapper --> Review[Explicit bulk review]
  Review --> Session
  Posters[Local QR poster generator] --> Entry[Allowlisted QR service entry]
  Entry --> Session
  Entry --> Forms[Pending form information pages]
  Lab[Developer OCR lab] --> LocalOCR
  UI --> Recognition[Browser recognition adapter]
  UI --> Synthesis[Browser synthesis adapter]
  Session --> Review[Consolidated editable review]
  Review --> Confirm[Single explicit demo confirmation]
  Diagnostics[Developer speech and PDF diagnostics] --> ExistingPDF[Existing PDF inspection and fill modules]
```

## Public application session

`src/engine/application-session.ts` owns configuration-driven session initialization and transitions. A session separates conversation language from document output language and tracks the selected template, fields, draft values, validation, provenance, current question, missing/ambiguous fields, final confirmation and generated PDF snapshot. Field selection skips valid prefilled values, omits inapplicable/protected/calculated fields, and pauses for invalid, ambiguous or discrepant values. A later edit invalidates confirmation and any generated snapshot.

The fictional `/apply/demo` flow begins with document, voice or text options. Its optional capture component reuses the local OCR provider and image-preparation modules. `field-extraction.ts` recognizes labeled values; `document-field-mapper.ts` only maps fields explicitly declared by the selected template, validates/normalizes values, and surfaces repeated or conflicting values. OCR output is untrusted. Page confidence remains document-scoped and is never represented as field confidence. The fictional demo derives age read-only from a valid date of birth; reusable templates can instead configure a date/age consistency check.

The user reviews one consolidated set of candidates, edits or excludes values, resolves conflicts and explicitly accepts the selected valid values in one batch. `acceptValueCandidates()` stages and validates the whole batch before returning an immutable updated session; conflicting or invalid proposals are not accepted and existing confirmed values require explicit replacement approval. Accepted OCR provenance records the source document, OCR run, original text and normalized value. Any later edit invalidates final confirmation and generated output.

Each asynchronous operation is associated with a session, document and run generation. New documents, cancellation, retry, reset and unmount invalidate old work; late results are ignored. Image signatures and encoded dimensions are checked before preview URL creation or decoding. The existing typed candidate-provider API remains available for other providers.

## QR service access

`src/qr/qr-service-registry.ts` derives the three registered government entries from the shared form registry and adds the only available workflow, the fictional demo. `/start/:serviceId` accepts a service ID from that registry and only an optional supported `lang` value; unexpected parameters are rejected. Demo links lead to the existing entry choices, and government-service links show their information-only status and link to their existing information pages. The route has no external redirect behavior and does not request camera or microphone permissions.

`/service-posters` uses the MIT-licensed `qrcode` package to generate PNGs in the browser and the Apache-2.0 `jsqr` package in tests to decode actual rendered pixels. `VITE_POSTER_PUBLIC_ORIGIN` can be set at build time to a trusted HTTPS origin; otherwise the current origin is used. It is validated as an origin with no path, query, credentials or fragment. Poster routes contain only a registered service ID and supported language. Print CSS exposes only the A4 poster, not app navigation or editing controls.

The developer-only `/dev/document-intelligence` route retains a separate browser-local OCR lab. The route and provider are lazy-loaded; Tesseract.js, WebAssembly core files and selected language models are fetched from the application's own origin only after extraction starts. The lab remains isolated from the public session.

## Speech

The public conversation uses separate reusable browser recognition and synthesis adapters. Each adapter detects its own browser capability. Recognition applies the selected BCP-47 language, accepts only final non-empty results, invalidates stale events, and can be cancelled before playback. Browser behavior and service locality vary; the UI retains text input and tap-to-speak fallbacks.

The developer speech/PDF diagnostics remain separate. Their historic extraction and PDF workflows are not the public session engine and do not make a government template ready for use.

## Form and PDF boundaries

The shared registry lists the three intended forms, but real guided routes remain gated. The fictional demo is the only public form-like workflow. The existing PDF inspection, mapping and fill modules are preserved for diagnostics. Telangana's 21 coordinate mappings were not changed; their developer-test status is not independent verification. Its calculated category total is not mapped to the PDF.

The browser is the trust boundary for session data. There is no backend, database, applicant persistence, remote document upload or applicant analytics. The public demo and developer OCR lab read selected fictional image files locally in the browser; OCR assets are same-origin. QR generation is browser-local and does not send its payload to a QR service. Configure an SPA rewrite if hosting the client-side routes, subject to a separate deployment approval.

The OCR lab uses transient file/object-URL/canvas/worker state. It validates JPEG/PNG signatures and size, reads encoded dimensions before decoding where available, enforces a decoded-pixel ceiling, and revokes previews and terminates the worker on clear/unmount. Its OCR result contract records selected languages, engine-reported confidence, timing, preparation diagnostics, optional text bounds and typed errors.
