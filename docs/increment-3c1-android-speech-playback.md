# Increment 3C.1 — Android Chrome speech playback compatibility

## Finding

The playback adapter required a matching explicit voice from `speechSynthesis.getVoices()` before it attempted browser synthesis. If the voice list was empty, delayed, or lacked an exact locale match, the question fell through to local recordings; with no approved recording, playback reported that no voice or recording was available. The adapter listened for `voiceschanged` but did not poll for delayed discovery.

The Motorola Edge 70 report did not include a captured `getVoices()` result, so it does not establish whether that device returned an empty list, populated it later, or exposed only a regional variant. The optional in-app panel now records the voice count and language tags observed during playback so a real-device retest can distinguish these cases.

## Changes

- Voice discovery listens for `voiceschanged` and performs bounded polling. It prefers an exact locale tag, then permits a same-base-language regional voice (for example, `en-IN` or `en-GB` for `en-US`). It never selects a different base language.
- If no same-language voice is found, the adapter still requests native synthesis with the requested `utterance.lang` and leaves `utterance.voice` unset. A known wrong-language voice is not assigned.
- Recoverable synthesis errors receive one retry. If synthesis still fails, the existing local-recording fallback remains available; text entry and tap-to-speak recovery are retained when no recording exists.
- Playback state now guards question transitions: repeat and tap-to-speak are disabled while a question is pending or playing, and recognition starts only after playback completion. Pause, language changes, reset, and effect cleanup cancel active playback.
- The collapsed, keyboard-focusable speech diagnostics panel can be opened on mobile. It shows voice count, available language tags, selected voice or native-language fallback, playback events, and sanitized error codes. It keeps only the latest 20 in-memory events and does not record question text, answers, or transcripts.
- English and Hindi remain supported. No MP3 recordings, AWS services, backend services, paid APIs, or dependencies were added.

## Owner retest instructions

Retest on the Motorola Edge 70 in Chrome and on desktop Microsoft Edge using the deployed preview:

1. Open the fictional demo and choose a voice conversation. Expand **Speech diagnostics** before or during the first question.
2. Record the displayed voice count, language tags, selected voice/fallback, and event sequence. If the first voice list is empty, check whether a later `voices-updated` event shows a populated list; otherwise compare the available tags with the requested language.
3. Confirm the question plays in the requested language. While pending/playing, verify **Repeat question** and **Tap to speak** are unavailable and the microphone does not start.
4. After playback ends, confirm recognition starts in the selected language. Repeat the question, pause and resume, change the conversation language, and reset the demo; confirm cancellation does not trigger a late recognition handoff.
5. If synthesis is unavailable or fails, confirm the visible question and text input remain usable, and tap-to-speak can start recognition after the failure state.
6. Repeat for English, Telugu, and Hindi. In Telugu, note any voice mismatch or device-specific pronunciation. Microsoft Edge remains the recommended browser for the hackathon Telugu demo.

The mock-based tests can verify state transitions and error recovery, but cannot prove Android Chrome's actual voice inventory, user-gesture behavior, or Telugu voice quality. Do not treat this implementation as device-validated until the owner completes the retest.

## Approved preview redeployment

| Item | Result |
|---|---|
| App / region | Existing `sevatatkal-ai` Gen 3 app / `ap-southeast-2` |
| Environment | `preview` only |
| Deployment ID | `qd9a5k0en1` |
| Status | `SUCCEEDED` |
| Stable preview URL | [Open SevaTatkal AI preview](https://preview-3yyb--sevatatkal-ai.amplify.app) |
| Deployment URL | https://qd9a5k0en1--sevatatkal-ai.amplify.app |

No new app or backend was created, the Basic plan was not changed, and production was not deployed.

Post-deployment checks:

- The HTTPS checker passed `/`, `/apply/demo`, `/start/demo?lang=te-IN`, and `/privacy` with HTTPS 200 responses; HSTS and `X-Content-Type-Options: nosniff` were present.
- Missing JS, image, WASM, synthetic PDF, local-form PDF, and Telugu audio paths returned non-HTML 404 responses. No CSP was present, as expected for this static Vite/Gen 3 setup.
- Remote production smoke tests passed direct SPA routes and diagnostic-route restrictions, QR origin/routing, same-origin OCR worker/WASM, and mocked speech-recognition handoff. The diagnostics-enabled PDF test remained skipped by its existing production guard.

## Validation results

| Command | Result |
|---|---|
| `npm run lint` | PASS; no findings |
| `npm run build` | PASS; existing large-chunk advisory remains |
| `npm test` | PASS; 128 tests across 17 files |
| `npm run test:e2e` | PASS; 58 browser tests, including OCR, QR, PDF, accessibility, and multilingual conversation coverage |
| `npm run test:e2e:production` | PASS locally; 4 tests; diagnostics-only PDF test skipped by its existing production guard |
| `PLAYWRIGHT_BASE_URL=https://preview-3yyb--sevatatkal-ai.amplify.app npx playwright test --config playwright.production.config.ts` | PASS remotely; 4 tests; diagnostics-only PDF test skipped |
| `npm run verify:amplify-https -- https://preview-3yyb--sevatatkal-ai.amplify.app` | PASS; required HTTPS routes, headers, and missing-asset 404s |
| `git diff --check` | PASS |

Automated browser speech tests use mocked speech APIs. Motorola Edge 70 Chrome and desktop Edge playback remain owner acceptance retests.
