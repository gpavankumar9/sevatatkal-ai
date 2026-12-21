# Increment 0 Readiness

| Criterion | Status | Evidence |
|---|---|---|
| Project foundation | PASS | Build, lint, unit tests, and Playwright/axe pass |
| PDF inspection | PASS | `npm run inspect-pdfs` completed for all three available PDFs |
| Three form inventory | PENDING | Metadata recorded; field mapping and acceptance status require verification |
| Speech lab | PASS (automated only) | Recognition controls, permission errors, timeout and language selection exercised with mocked browser APIs; typing remains available |
| Speech recognition manual devices | PENDING | Windows/Android manual testing remains required |
| PDF Unicode rendering | PENDING | Coordinate-based synthetic PDF generation is automated; visual checks of Telugu and Hindi shaping remain required |
| Privacy controls | PASS | No application-owned persistence or upload is implemented |
| Accessibility automated check | PENDING | Run Playwright and axe |
| AWS deployment | PENDING | Requires explicit approval |
| Product experience routes | PASS | Public shell and Increment 0.2 routes implemented |
| Responsive layout | PENDING | Automated overflow checks and screenshot inspection required |

Manual PDF visual verification and real-device speech testing are not claimed as passing.

## Speech-to-PDF diagnostics (Increment 0.2.2)

Open `http://127.0.0.1:5173/dev/readiness` while the Vite development server is running.

1. Select English, Telugu or Hindi. Fields and the transcript start blank on initial load and after refresh; changing language does not populate or erase them. To load fictional examples deliberately, select **Load sample data**.
2. Select **Tap to speak** and allow the microphone, or type fictional information into the transcription field. Stop recognition and review the unconfirmed text. Browser recognition can send audio to an external provider.
3. Select **Extract draft fields**, correct the editable fields, and confirm each value. Existing answers are not replaced automatically; review proposed changes and confirm any replacement.
4. Generate, open and download the synthetic PDF. It contains only confirmed values; an incomplete-draft warning appears whenever fields are unconfirmed.
5. Check the page size, instructions, values, positioning, vowel signs, combined characters and blank signature manually in a PDF viewer. Canvas overlays are images, not searchable or screen-reader-accessible text; the editable fields are the accessible review.
6. Select **Clear all** to stop recognition and playback, revoke the preview, and clear the transcript, drafts and confirmations. The session is held in React memory and is not restored after refresh.

### Deterministic extraction patterns

The local provider recognizes explicit phrases, for example:

| Language | Name and city | Age and annual income |
|---|---|---|
| English | `My name is Alice Brown. I live in New York.` | `My age is 42. My annual income is 80,000.` |
| Hindi | `मेरा नाम सीमा देवी है। मैं पटना में रहती हूँ।` | `मेरी उम्र 35 है। मेरी वार्षिक आय 50000 है।` |
| Telugu | `నా పేరు రమ్య. నేను వరంగల్‌లో ఉంటున్నాను.` | `నా వయస్సు 40. నా వార్షిక ఆదాయం 50000.` |

Age and income patterns currently accept only explicit Western digits; correctly grouped comma separators are removed. Name and city patterns accept up to five words and a small set of recognition variations, including Hindi `माय` for `मैं`. Spoken number words, arbitrary wording, corrections implied by context, and many grammatical variations are unsupported. Conflicting or ambiguous matches within one input are not applied. The rules can misinterpret unexpected text: always review each draft. No values are inferred for missing fields.

The typed `ExtractionProvider` interface allows a different asynchronous provider in a future increment; the current implementation is local and deterministic and does not call Bedrock or another paid API.

The fixture is generated in memory and populated at fixed coordinates. The previous static PDF link opened an English AcroForm already populated by `scripts/generate-synthetic-pdf.mjs`; it did not generate multilingual output.
Real microphone recognition, voice quality, screen-reader use, and visual rendering are **pending** manual testing. No government PDF mappings, cloud resources, or paid services are used.

The local Noto Sans, Noto Sans Telugu and Noto Sans Devanagari fonts are from [Google Fonts](https://github.com/google/fonts) and distributed under the SIL Open Font License. Their respective notices are in `public/fonts/OFL.txt`, `public/fonts/OFL-Telugu.txt` and `public/fonts/OFL-Devanagari.txt`.
