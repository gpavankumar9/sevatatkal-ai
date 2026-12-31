# Architecture

## Telangana income certificate preview

```mermaid
flowchart TD
  QR[Office poster QR] --> Entry[Telugu or English demo and consent]
  Hosting[AWS Amplify Gen 3 static hosting] -->|Vite app and same-origin OCR assets| Entry
  Entry --> Mode{How would you like to start?}
  Mode --> Voice[Browser speech and tap controls]
  Voice <-.-> Provider[Possible browser speech provider]
  Mode --> Text[Typed answers]
  Mode --> Photo[Phone camera or gallery]
  Photo --> Owner[Document type and owner]
  Owner --> OCR[In-browser Tesseract worker]
  OCR --> Check[Review suggestions and resolve conflicts]
  Check -->|Accepted fields| Session[In-memory session]
  Voice --> Session
  Text --> Session
  Session --> Missing{More questions?}
  Missing -->|Yes| Ask[Ask for missing details by voice or text]
  Ask --> Session
  Missing -->|No| Review[Review details and reconciled income]
  Review -->|Edit| Session
  Review -->|Confirm| Generate[Prepare draft]
  Generate --> Fetch[Request configured blank form]
  Fetch -->|Blocked or unavailable| Copy[Create watermarked answer copy]
  Fetch -->|Received| Verify{Matches registered source?}
  Verify -->|No| Copy
  Copy --> Output
  Copy -->|Optional local blank form| Check{Verified?}
  Check -->|No| Keep[Keep answer copy available]
  Check -->|Yes and user regenerates| Render
  Verify -->|Yes| Render[Local overlay and watermark]
  Render --> Output[Preview and download unsigned draft]
```

The public route is `/telangana-income-certificate-demo`. Amplify serves the static build and SPA fallback. No application backend, database or cloud OCR service participates. Only the browser speech service may process spoken answers externally. Requesting the blank PDF contacts its host without sending form answers. A download can remain on the device after the session ends.

### Application decisions

- `TelanganaIncomeCertificateDemo.tsx` manages consent, language, owner selection policy, review and PDF checks. Only a parent document enables field suggestions. A beneficiary or uncertain selection cannot fill the parent’s details. The family-head name may suggest the parent’s name only with explicit user confirmation; the beneficiary name is entered separately. Gender and DOB have unresolved ownership on the source form. Review them explicitly or omit them.
- `conversation-demo.ts` supplies short citizen questions separately from the engineering inventory. `ConversationalApplication.tsx` speaks an introduction once, reads choices and uses a spoken date example. The numeric format hint belongs to text input. After playback, recognition waits 650 ms and reports listening on start. The Telangana citizen journey retries early no-speech errors or resultless browser endings within a ten-second window (up to 16 retries), shows a localized reminder after five seconds, and retains a twenty-second per-attempt listening limit. A ten-second silence window repeats the same question once, then offers manual entry. PIN and ration identifiers enable continuous recognition and bounded restart with explicit digit-segment accumulation (no missing-digit inference), preserving partial answers for correction. A two-second stop watchdog bounds a missing end event. Invalid answers and temporary keyboard corrections preserve the preferred voice journey, so a valid manual answer advances directly to the next spoken question. Selecting a radio answer cancels the current speech turn so a late transcript cannot replace it.
- Five annual income sources feed a derived total and Telugu words. Review and correction precede confirmation. Before rendering, verify the blank PDF checksum, single page, 612 × 792 point dimensions, zero rotation and absence of AcroForm fields. Overflow requires correction. The original is excluded from default builds; only explicitly approved hosted-template builds stage the verified blank source.
- The current inventory has **22 candidate field IDs and 23 rectangles** including two ward/village segments and a proposed total. All placements remain pending. The historical count of 21 predates the total. Ration-card type, other-income description, declaration and signatures are omitted. The watermarked draft is for testing only.

## Public application session

`src/engine/application-session.ts` owns configuration-driven session initialization and transitions. A session separates conversation language from document output language and tracks the selected template's regional date format, fields, draft values, validation, provenance, current question, missing/ambiguous fields, final confirmation and generated PDF snapshot. Shared normalization handles bounded spoken amounts, regional dates and six-digit PINs while preserving the original voice transcript for correction. Field selection skips valid prefilled values, omits inapplicable/protected/calculated fields, and pauses for invalid, ambiguous or discrepant values. A later edit invalidates confirmation and any generated snapshot.

The fictional `/apply/demo` flow begins with document, voice or text options. Its optional capture component reuses the local OCR provider and image-preparation modules. `field-extraction.ts` recognizes labeled values; `document-field-mapper.ts` only maps fields explicitly declared by the selected template, validates/normalizes values, and surfaces repeated or conflicting values. The Telangana citizen flow retains two independently rotated card photos, runs local OCR on both, detects a bright card within a dark background when possible, caps recognition image size, runs English first for selected bilingual cards with English labels, and permits one contrast/language retry per side. Back-side OCR word bounds can recover separated label/value rows. Results are merged for review; suspicious label fragments and numeric-only mandal/district values are rejected. Before capture, the scan screen shows the static redacted front/back guide at `public/guides/telangana-ration-card-reference.webp`; it is for visual orientation only, is not sent to OCR and never prefills fields. The public OCR practice images use synthetic data and no real identifiers. OCR output is untrusted. Page confidence remains document-scoped and is never represented as field confidence. The fictional demo derives age read-only from a valid date of birth; reusable templates can instead configure a date/age consistency check.

The user reviews one consolidated set of candidates, edits or excludes values, resolves conflicts and explicitly accepts the selected valid values in one batch. `acceptValueCandidates()` stages and validates the whole batch before returning an immutable updated session; conflicting or invalid proposals are not accepted and existing confirmed values require explicit replacement approval. Accepted OCR provenance records the source document, OCR run, original text and normalized value. Any later edit invalidates final confirmation and generated output.

Each asynchronous operation is associated with a session, document and run generation. New documents, cancellation, retry, reset and unmount invalidate old work; late results are ignored. Image signatures and encoded dimensions are checked before preview URL creation or decoding. The existing typed candidate-provider API remains available for other providers.

## QR service access

The QR registry allows the general demo and the dedicated Telangana demo. The latter links directly to its route with an optional supported language. Registered government service links remain informational. The QR contains no applicant data. Entry alone requests neither microphone nor camera access.

`/service-posters` uses the MIT-licensed `qrcode` package to generate PNGs in the browser and the Apache-2.0 `jsqr` package in tests to decode actual rendered pixels. `VITE_POSTER_PUBLIC_ORIGIN` can be set at build time to a trusted HTTPS origin; otherwise the current origin is used. It is validated as an origin with no path, query, credentials or fragment. Poster routes contain only a registered service ID and supported language. Print CSS exposes only the A4 poster, not app navigation or editing controls.

The developer-only `/dev/document-intelligence` route retains a separate browser-local OCR lab. The route and provider are lazy-loaded; Tesseract.js, WebAssembly core files and selected language models are fetched from the application's own origin only after extraction starts. The lab remains isolated from the public session.

## Speech

The public conversation uses separate reusable browser recognition and synthesis adapters. Each adapter detects its own browser capability. Recognition applies the selected BCP-47 language, accepts only final non-empty results, invalidates stale events, and can be cancelled before playback. Synthesis waits briefly for `voiceschanged`, matches only the requested language, reports voice detection/start/completion/failure, retries one recoverable failure, and bounds discovery and playback time. Cancellation invalidates callbacks and never triggers retry. A failed or missing voice leaves the question in place with text and tap-to-speak recovery. Browser behavior and service locality vary; the UI retains text input and tap-to-speak fallbacks.

The developer speech/PDF diagnostics remain separate. Their historic extraction and PDF workflows are not the public session engine and do not make a government template ready for use.

The developer-only `/dev/telangana-demo` route reuses the same `ConversationalApplication`, `DocumentCapture`, candidate mapper, session validation, income reconciliation and consolidated review. It adds a consent step, Telugu/English language restriction and explicit fictional-only notices. Synthetic yes/no controls exercise conditional business and daily-wage amounts; descriptions are asked only for positive amounts. Regional DOB questions identify the DMY format, and known income-in-words values can be suggested from the confirmed numeric amount; unsupported values remain questions. An explicitly mapped OCR name is intentionally absent because the roles of the source's two opening name blanks are unknown.

After confirmation, the route creates a synthetic fictional summary PDF from reviewed values; it never loads or fills the government source PDF. The PDF has an explicit non-government disclaimer, supports multiple pages and renders entered scripts with bundled Noto fonts. Its object URL is revoked when confirmation changes or the route is left. Checksum verification and the calibration-only overlay are kept in `/dev/readiness`; they remain diagnostic, non-searchable for Indic overlays, and inaccessible as image text. Income figures, category totals and supported number words are reconciled in the shared session engine; unsupported or mismatched word amounts block confirmation.

## Form and PDF boundaries

The public route uses the overlay renderer only with a verified blank form. After a failed verification or a download failure (including a 4.5 second fetch timeout), it uses the multilingual summary renderer for a printable answer copy. The copy has a distinct filename and watermark. The user can open or download it without a file picker. Editing answers or resetting revokes the preview URL.

The default build requests the original from the official host. If redistribution has been approved, a release can separately stage the exact blank PDF at `/forms/approved/telangana-income.pdf` on the same origin and build with `VITE_TELANGANA_USE_HOSTED_FORM=true`. The postbuild step requires explicit reuse approval and stages only the checksum- and geometry-verified blank source in the build output. Hosted mode fails with a retry instead of silently generating an answer copy if the asset is missing or altered. See [hosted-template release instructions](increment-5c-hosted-template.md). The browser applies source verification in either mode. No blank PDF is committed here. No route submits a government application.

The browser is the trust boundary for session data. There is no backend, database, applicant persistence, remote document upload or applicant analytics. The public demo and developer OCR lab read selected fictional image files locally in the browser; OCR assets are same-origin. QR generation is browser-local and does not send its payload to a QR service. Generated PDFs exist in memory only and are exposed through revocable object URLs. Configure an SPA rewrite if hosting the client-side routes, subject to a separate deployment approval.

The OCR lab uses transient file/object-URL/canvas/worker state. It validates JPEG/PNG signatures and size, reads encoded dimensions before decoding where available, enforces a decoded-pixel ceiling, and revokes previews and terminates the worker on clear/unmount. Its OCR result contract records selected languages, engine-reported confidence, timing, preparation diagnostics, optional text bounds and typed errors.

### PIN recognition and recovery

The browser requests up to five recognition alternatives. Complete PINs may use mixed digit groups, Telugu/Hindi/English digit words, natural cardinal expressions (including plural lakhs), or explicit double/triple digit counts. The session accepts only an unambiguous six-digit normalization. A dropped digit cannot be inferred from a short hypothesis; the citizen can retry or correct the same answer with the numeric keyboard and then continue automatically by voice. Real browser recognition alternatives and timing vary by device.


### Income-certificate supporting-document path (Phase 4)

The citizen flow shows one supported demonstration document, a clearly marked ration-card mockup with sample values and no official seal or identification number. Open it in the browser, download it for printing or photograph it on another screen with the native camera picker. The file is actually processed by Tesseract, not prefilled from a fixture's expected values. Generic OCR practice cards remain in the separate developer/general demo, not the service journey. Aadhaar and previous income applications are future document adapters; layouts of actual ration cards have not been validated.

After capture, the visitor identifies the document owner. Only a parent-associated card can propose house number, district and PIN. Other detected text (including names and identity data) cannot be mapped through this adapter. The visitor can edit, exclude or confirm the suggestions; the same transactional acceptance engine preserves existing answers unless replacement is explicitly selected. Choosing voice starts the remaining conversation directly; text remains available. The preview remains restricted to sample values and does not certify document authenticity. Physical Android camera quality and speech recognition still require owner acceptance.

### Telangana ration-card layout

Parent-associated card OCR may suggest explicitly labeled ration-card number, village, mandal, district, house number and postal code at the end of a residential address. The user must review before accepting; a family-head name may be suggested as a parent name only with explicit confirmation of the relationship; shop number is not assigned. For the Telangana ration layout only, edge separators are removed from district, mandal and village values; separator-only candidates are omitted from review. Mixed-script fragments are resolved only when an identical clean Latin reading occurs under the same labeled field. Original OCR evidence is retained, distinct valid readings remain conflicts, and unsupported fragments stay unaccepted. No card images or personal identifiers are stored in the repository.

### Mobile voice feedback (Increment 5F)

Explicit repeat-count phrases preserve any digit in PIN and ration-card identifiers. Bounded alternatives from recognition segments can supply explicit digits; missing digits are never guessed. The question playback controller speaks corrective guidance and resumes the same voice question after playback. A localized, accessible microphone indicator reflects recognition start/end with red/off and pulsing green/listening states. Physical recognition accuracy and OCR timing remain device-dependent.
