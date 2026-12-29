# Increment 2D — MVP readiness and regression

Baseline: `08678d5`

## Readiness decision

The fictional `/apply/demo` flow is suitable for a supervised hackathon demonstration with fictional inputs. It supports voice or text, optional browser-local OCR, review before accepting OCR values, and a synthetic summary PDF. It does not submit a government application. Registered government services remain information-only, and the Telangana development flow produces only a synthetic summary.

This is **not ready for an unrestricted Amplify production release**. Hosting configuration and SPA deep-link fallback are absent, and the developer diagnostic routes are directly reachable. No deployment was attempted and no AWS resources, dependencies, or government workflows were added or enabled.

The 21 Telangana coordinate proposals are unchanged from `08678d5`; the local PDF integrity check passes. The reviewed source and proposal data remain pending independent verification.

## Severity-ranked findings

Severity definitions: **P1** blocks unrestricted public release or any real government workflow; **P2** should be addressed before broad public use; **P3** is non-blocking polish.

### P1 — Amplify hosting is not configured; deep-link behavior is unproven on Amplify

There is no `amplify.jsonc` or other Amplify hosting configuration. The app uses React Router `BrowserRouter`; direct visits and refreshes of paths such as `/apply/demo`, `/start/demo`, and `/dev/telangana-demo` require the host to serve `index.html` for SPA routes.

The local Vite production preview returned HTTP 200 for five direct paths, but that only verifies Vite's fallback, not Amplify. Before deployment, configure the Amplify Gen 3 build/output settings (`npm run build`, `dist`) and `spa_fallback: "/index.html"`, then verify direct navigation and refresh on an actual Amplify preview. No AWS app or environment was created for this review.

### P1 — Developer diagnostics are part of the public route table

`/dev/readiness`, `/dev/telangana-demo`, and `/dev/document-intelligence` are registered routes without an authentication or environment gate. The pages are labeled as diagnostics, use fictional or locally selected inputs, and do not submit information; nevertheless, a public static deployment makes their URLs available to anyone.

Before unrestricted public release, decide whether to exclude these routes from the public build or restrict access at the hosting layer. They may remain available for a controlled hackathon demonstration if the fictional-only boundary is kept visible.

### P1 for government use — Official form workflows remain unverified and disabled

The registered government routes are information-only. Form source text quality, requirements, translations, field semantics, and mappings have not been independently approved. All 21 Telangana coordinate proposals remain pending; no proposal was changed in this increment. Do not enable a real government workflow based on the demo or local PDF integrity checks.

### P2 — Localization is complete for the main conversation, not the whole site

The English, Hindi, and Telugu fictional conversation flows are covered by browser tests. Some surrounding content remains English regardless of the selected language, including form-library/detail content, help/about/privacy pages, and several home-page sections. The demo's document output language is English even when the conversation language changes. Clearly scope this limitation in a multilingual presentation or localize those surfaces before claiming full-site localization.

### P2 — QR posters can encode a temporary deployment origin

When `VITE_POSTER_PUBLIC_ORIGIN` is unset, poster URLs use the current browser origin. A poster generated from localhost or an ephemeral preview will therefore encode that origin. Before printing public posters, generate them on the stable HTTPS domain or set the trusted production origin at build time and decode-test the result. QR entry is supported; an in-app camera QR scanner is not.

### P2 — OCR and PDF assets affect mobile delivery size

The production build contains 13 same-origin OCR assets totaling **40,535,358 bytes**; the complete `dist` directory is **47,203,715 bytes**. OCR models load only when OCR is used, but all model assets are included in the deployment output. Vite also reports a **1,130.25 kB** minified rendering chunk (**504.53 kB gzip**) and a **599.37 kB** application chunk (**178.42 kB gzip**). Measure actual first-load and OCR-download performance on mobile networks before broad release.

### P2 — Generated PDF text is not accessible as document text

The fictional summary and diagnostic PDF paths render text overlays as images. The HTML review remains available to assistive technology, but the generated PDF is not searchable or screen-reader accessible. Treat the accessible HTML review as the source of truth; do not present these synthetic PDFs as accessible or official forms.

### P2 — Manual accessibility and real-device speech checks remain

Automated axe checks and responsive tests cover selected routes and states, not every route, locale, browser, or dynamic state. No manual screen-reader, keyboard-only, physical mobile-camera, or real microphone/speech-provider test was performed during this review. Browser speech recognition may use an external provider. Telugu synthesis depends on installed browser/OS voices; use Microsoft Edge for the hackathon Telugu demo and preserve text input when a suitable Telugu voice is unavailable.

### P2 — Application security headers are not configured

No application-level Content Security Policy or anti-framing policy was found, and there is no deployed host from which to verify response headers. Select a supported hosting/header mechanism before public deployment and test it with the same-origin OCR worker/WebAssembly and browser speech behavior; do not assume the unconfigured app already has these protections.

## Journey verification

| Area | Verified behavior | Boundary |
|---|---|---|
| QR entry | Allowlisted service and language resolution; malformed service/language/redirect parameters do not launch external destinations; poster QR generation, decoding, copy, download, and print are covered. | Device camera/QR reader opens the URL; there is no in-app QR scanner. Government entries remain information-only. |
| OCR | Actual same-origin Tesseract browser runs recognize built-in fictional English, Hindi, and Telugu samples. Values remain suggestions until reviewed and accepted; conflicts and invalid values are surfaced. | Synthetic fixtures do not establish accuracy on real documents or photographs. Use fictional samples only. |
| Conversation | English, Hindi, and Telugu question flows; voice/text entry; retry, repeat, pause/resume, cancellation, recognition handoff, correction, and reset have automated coverage. | Browser speech tests mock recognition/synthesis. Device voice quality, microphone permission UX, and external speech-provider behavior require manual testing. |
| Income | Unit and journey coverage checks category totals, zero-income conditions, amount-in-words consistency, discrepancies, and confirmation blocking until reconciled. The English/Telugu Telangana development route supports this category reconciliation. | Hindi's public fictional demo has a single income amount, not the Telangana category reconciliation flow. No eligibility decision is made. |
| PDF | The public demo creates a fictional summary only after review/confirmation. Developer diagnostics generate synthetic output; tests cover confirmed values, overflow rejection, and invalidating stale previews. | No government form is generated or submitted. Indic text overlays may be image-based and require visual review. |

## Consolidated manual regression checklist

Use only fictional information. Do not upload real identity documents or enter real applicant data. Start at `/service-posters` or open the route directly. A successful run must remain a draft/review and must never navigate to a government submission.

### QR and entry

1. Generate a demo poster for English, Hindi, and Telugu. Confirm each QR decodes to the stable intended HTTPS host and `/start/demo?lang=<locale>`.
2. Open each route directly. Expected: the selected language is honored, the page identifies the destination as a fictional demo, and it disclaims permissions/submission.
3. Try an unknown service, unsupported language, duplicate `lang`, extra query parameter, and redirect parameter. Expected: a localized unavailable/error state; no external redirect.
4. Open a registered government entry. Expected: information-only status and a link to service information; no voice, OCR, guided application, or submission flow.

### Fictional conversation, text fallback, and PIN regression

For each locale, choose **Type answers** first to confirm the universal text path works without microphone permission. Use these fictional samples:

| Conversation language | Sample answers (name; DOB; gender; house; district; PIN; city; annual income) | Expected |
|---|---|---|
| English | `Fictional Person`; `14-02-1992`; `Woman`; `17`; `Demo District`; `000000`; `Boston`; `80000` | English questions; six PIN digits retain leading zeroes; age is derived from DOB; income is reviewed as ₹80,000; final action says fictional review, not submission. |
| Hindi | `काल्पनिक व्यक्ति`; `14-02-1992`; `महिला`; `17`; `नमूना जिला`; `000000`; `नमूना नगर`; `80000` | Hindi conversation and choice labels; same six-digit PIN and amount validation; document output remains English; final action is fictional review only. |
| Telugu | `కల్పిత వ్యక్తి`; `14-02-1992`; `మహిళ`; `17`; `నమూనా జిల్లా`; `000000`; `నమూనా నగరం`; `80000` | Telugu conversation and choice labels; same six-digit PIN and amount validation; document output remains English; final action is fictional review only. |

For speech, explicitly start voice and test the PIN field in English and Telugu:

| Spoken input | Expected normalized PIN |
|---|---|
| English cardinal: `five lakh fifty-eight` | `500058` |
| Telugu cardinal: `ఐదు లక్షల యాభై ఎనిమిది` | `500058` |
| English digits: `five zero zero zero five eight` | `500058` |
| Telugu digits: `ఐదు సున్నా సున్నా సున్నా ఐదు ఎనిమిది` | `500058` |
| English leading-zero sample: `zero zero zero zero zero five` | `000005` |
| Telugu leading-zero sample: `సున్నా సున్నా సున్నా సున్నా సున్నా ఐదు` | `000005` |
| Incomplete input: `five eight` | Reject/ask for correction; never pad or guess. Use the localized retry message and spoken example. |

Also test repeat, stop/cancel, pause/resume, playback failure, microphone denial, and speech recognition ending before handoff. Expected: the current question and transcript remain recoverable; no stale answer is accepted; text entry remains available. If Telugu synthesis is missing, verify it does not silently substitute English speech.

### OCR review

1. In `/apply/demo`, select the built-in English, Hindi, and Telugu fictional cards and match the OCR language to the document, not merely the conversation language.
2. Expected on the English card: reviewed suggestions include `Woman`, DOB `14-02-1992`, district `Demo District`, PIN `000000`, and house `17`.
3. On the bilingual Telugu/Hindi Telangana fixtures, expect the known district disagreement to be shown as a conflict; the measured runs accepted four unambiguous fields (gender, DOB, PIN, and house) and left the district for user input.
4. Confirm no value enters the conversation before explicit review/acceptance. Edit or exclude a candidate, then cancel/reset or choose **Continue without document**. Expected: existing answers are preserved, stale OCR results are ignored, and the session can continue with text.
5. Treat fixture results as regression examples only; do not infer real-document OCR accuracy from them.

### Income reconciliation and PDF output

On `/dev/telangana-demo`, explicitly accept the fictional-only consent. The workflow supports English and Telugu, not Hindi. Enter declared income `30000`; income-in-words `thirty thousand rupees` (English) or `ముప్పై వేల రూపాయలు` (Telugu); land/buildings `5000`; business `no`; salary `20000`; daily wages `no`; other sources `5000`.

- Expected: calculated total is ₹30,000, it matches the declared amount, and confirmation is available only after required answers are reviewed.
- Repeat with declared income `31000`. Expected: a discrepancy clarification appears and confirmation remains blocked until the values reconcile.
- Confirm the fictional record and inspect the generated PDF. Expected: synthetic/fictional labeling, no signature or government-form claim, and no submission. Edit an answer and reset; expected: confirmation/output controls are invalidated and temporary previews are cleared.

For `/apply/demo`, finish the public sample, review each answer, confirm the fictional sample, and inspect its generated summary. It must not be a government PDF or be described as a completed application.

### Mobile and accessibility

- Repeat the English, Hindi, and Telugu text flows at 360–390 px widths; test poster controls, OCR review, and final review without horizontal scrolling.
- Keyboard-test skip link, language selector, all form controls, candidate radio groups, status/errors, and modal/preview controls. Confirm focus remains visible and announced status matches the selected interface language.
- Manually test at least one screen reader and one real mobile browser. Automated axe/layout checks are not a WCAG conformance claim.

## Validation results

All existing validation scripts completed successfully against the working source:

| Command | Result |
|---|---|
| `npm run lint` | PASS |
| `npm run build` | PASS; Vite emitted chunk-size advisories recorded above. |
| `npm test` | PASS — 118 tests across 16 files. |
| `npm run test:e2e` | PASS — 57 browser tests, including actual browser OCR-to-session flows. |
| `npm run evaluate:ocr` | PASS — 3 real-browser OCR evaluation tests. |
| `npm run inspect-pdfs` | PASS — all three registered PDFs parsed; extracted text quality and mapping remain unverified. The parser emitted non-fatal font warnings for the Massachusetts PDF. |
| `npm run test:telangana-local` | PASS — checksum, page count, geometry, rotation, and absence of AcroForm fields. Mapping verification remains pending. |

Additional production-preview checks:

- Direct HTTP requests to `/`, `/apply/demo`, `/start/demo?lang=te-IN`, `/forms/in-telangana-income-certificate`, and `/dev/telangana-demo` all returned 200 from local Vite preview.
- The browser suite against the production preview passed 55/57 tests. The two failures are dev-only test assumptions that dynamically import source paths (`/src/pdf/rendering.ts` and `/src/diagnostics/pdf.ts`) that are not present in the built bundle. The standard development-server suite passed all 57 tests. This preview check is not an Amplify deployment test.

The updated `index.html` social descriptions now accurately identify the fictional demo, browser-local OCR, text/voice options, and device-scanned QR links; the previous metadata incorrectly described OCR as unimplemented.

## Owner-reported speech findings carried forward

The reported spoken-PIN normalization issue was addressed in 2C.2.5: English and Telugu cardinal and digit-by-digit PINs are covered, leading zeroes are preserved, and incomplete values are rejected rather than padded. The unapproved Telugu MP3 recordings were withdrawn; native browser Telugu synthesis is preferred, the reusable local audio fallback remains available for future approved recordings, and text recovery remains available. Automated tests use mocked speech; the owner should still verify pronunciation and handoff on the target demo device.
