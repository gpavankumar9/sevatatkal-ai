# Increment 3C.2 — Natural multilingual conversation and mobile voice reliability

## Status

Increment 3C.2 is committed and deployed to the existing preview; owner acceptance testing remains pending. Automated speech tests use browser API mocks; no new Motorola Edge 70 or desktop Edge test has been performed for this increment.

## Owner-reported findings

The owner reported that the fictional eight-question run took 270.2 seconds and contained six reported errors or conflicts. The defects described for this increment were:

- Gender answers expressed in natural English, Telugu, or Hindi were not consistently mapped to the form's canonical choices.
- Income normalization did not cover common currency prefixes/suffixes and mixed-language number phrases.
- PIN normalization needed to consider browser recognition alternatives, support more cardinal expressions, and distinguish unclear grouped digits from incomplete ungrouped digits without padding.
- Speech recognition could begin before the user was ready after question playback, with no explicit microphone-start confirmation or bounded recovery for a `no-speech` result.
- Enumerated answers were presented as small select controls in the text path, and the active speech state needed to be clearer on mobile.

The reported completion time and issue count are owner observations, not automated measurements reproduced by this change. Applicant information and raw user transcripts are not included in this document.

## Changes

- Added explicit gender aliases for supported `Woman` and `Man` choices in English, Telugu, and Hindi. Punctuation, spacing, case, and listed inflections are normalized; sentence forms are accepted only when they explicitly include a supported gender term. Values remain canonical in the session while voice transcripts remain unchanged for review. Gender is never inferred from names or voice.
- Normalized currency prefixes/suffixes before amount validation. The parser accepts numeric and supported English, Telugu, Hindi, and mixed-language phrases such as `fifty thousand rupees`, `Rs 50000`, `₹50,000`, `యాభై వేల రూపాయలు`, and `पचास हजार रुपये`; unsupported or ambiguous amounts remain rejected.
- Expanded spoken PIN cardinal coverage for Hindi and digit-by-digit input. Recognition alternatives are normalized independently: one distinct valid PIN is accepted; conflicting valid alternatives request clarification. `5,58` is ambiguous, while `558` remains incomplete/invalid. Neither is silently padded, and valid leading zeroes are retained.
- Added recognition `onstart` readiness reporting and a 650 ms preparation interval after actual TTS completion. The interface displays localized speaking, preparing, and listening states. A `no-speech` result receives at most one automatic retry; a second failure offers text recovery.
- Cleared pending handoffs during pause, repeat, cancellation, reset, question changes, and language changes. Repeat cancels the active recognizer before replaying. Late callbacks are ignored by the existing generation/turn guards.
- Replaced the text-path enumerated select control with large, labeled radio choices, retaining an explicit Continue action and the existing final review/correction step. Speech diagnostics remain collapsed by default and do not record applicant data.
- Preserved DD-MM-YYYY date presentation, text input recovery, OCR/QR/PDF functionality, fictional-only safeguards, and the existing 21 Telangana PDF coordinate proposals. No AWS resources, backend services, paid APIs, recordings, or dependencies were added.

## Preview deployment and remote smoke tests

| Item | Result |
|---|---|
| Commit | `0086b02` |
| Environment | Existing Amplify Gen 3 `preview` in `ap-southeast-2` |
| Deployment ID | `tghj2ycj9l` |
| Status | Succeeded |
| Preview URL | [Open preview](https://preview-3yyb--sevatatkal-ai.amplify.app) |

- The existing `npm ci`, `npm run build`, `dist`, and `/index.html` SPA fallback configuration was retained.
- The HTTPS checker passed direct routing for `/`, `/apply/demo`, `/start/demo?lang=te-IN`, and `/privacy`; HSTS and `X-Content-Type-Options: nosniff` were present.
- Missing JS, image, WASM, fixture PDF, local-form PDF, and Telugu audio paths returned non-HTML 404 responses.
- Remote production smoke tests: 4 passed; the diagnostics-only fictional PDF preview test was skipped because production diagnostics remain disabled by default.
- Remote smoke coverage passed QR routing to the deployed HTTPS origin, same-origin OCR worker/WASM, direct SPA routes, production diagnostics restrictions, and browser speech handoff using API mocks.
- No Content-Security-Policy header was present, consistent with the documented limitation for plain static Amplify Gen 3 Vite sites.
- No production deployment or additional AWS resource was created. Physical-device speech retesting remains pending.

## Owner real-device retest

Use only fictional sample values. Retest on Motorola Edge 70 Chrome and desktop Microsoft Edge; Microsoft Edge remains recommended for the hackathon Telugu demo.

1. Start a voice conversation in English, Telugu, and Hindi. Confirm the question finishes before microphone preparation begins, then confirm **Listening** appears only after the browser reports recognition start.
2. Repeat a question while recognition is active. Confirm recognition is cancelled before replay, there is no duplicate playback or overlapping microphone, and a late result from the cancelled turn does not change the answer.
3. Pause during playback and during listening, then resume. Change the conversation language during a turn, reset during the preparing delay, and verify no stale timer activates the microphone afterward.
4. Trigger or wait for a no-speech result. Confirm one bounded retry, then visible text recovery after the second no-speech result.
5. Test explicit gender expressions such as `female`, `నేను మహిళను`, and `मैं पुरुष हूँ`. Confirm the displayed review value is canonical (`Woman` or `Man`) and unsupported phrases remain invalid rather than being inferred.
6. Test income values including `50 thousand`, `Rs 50000`, `₹50,000`, `యాభై వేల రూపాయలు`, and `पचास हजार रुपये`. Confirm each supported expression is reviewed as `50000`; try an unclear phrase and confirm it is not guessed.
7. Test PINs `five lakh fifty-eight`, `5 lakh 58`, `ఐదు లక్షల యాభై ఎనిమిది`, `पाँच लाख अट्ठावन`, and digit-by-digit input in each language. Confirm `000058` retains leading zeroes, `5,58` requests clarification, and `558` is not padded.
8. Use the text path to choose gender and other enumerated answers with the radio controls. Confirm the date prompt still presents DD-MM-YYYY, and the final review still allows correction before confirming the fictional sample.
9. Repeat OCR with a fictional sample, QR entry, and PDF generation smoke checks. Confirm the app remains visibly fictional and does not submit or invoke a government workflow.
10. Expand the speech diagnostics only if needed. Record voice metadata and event/error codes for troubleshooting; do not capture applicant names, answers, or transcripts.

Mock-based automation cannot validate a handset's voice inventory, Telugu pronunciation, microphone permission UX, recognition-provider behavior, or Android user-gesture policy. Owner device retesting is still required before acceptance or redeployment.

## Automated validation

| Command | Result |
|---|---|
| `npm run lint` | PASS; no findings |
| `npm test` | PASS; 147 tests across 17 files |
| `npm run build` | PASS; production build completed with the existing large-chunk advisory |
| `npm run test:e2e` | PASS; 62 browser tests, including OCR, QR, PDF, accessibility, and multilingual conversations |
| `npm run test:e2e:source` | PASS; 4 development-source tests |
| `npm run test:e2e:production` | PASS; 4 production smoke tests; the existing diagnostics-only PDF case was skipped by its production guard |
| `npm run evaluate:ocr` | PASS; 3 OCR evaluation cases |
| `npm run inspect-pdfs` | PASS; PDFs parsed and inspected; source mapping verification remains pending |
| `npm run test:telangana-local` | PASS; checksum, page count, geometry, rotation, and no-AcroForm checks |
| `git diff --check` | PASS |

No Telangana PDF coordinate proposal file was changed. No new real-device validation was performed for this increment. Production was not deployed.
