# Increment 2C.2.1 — Speech reliability and manual retest

## Scope and baseline

Baseline: `5e5ac83`. This increment addresses the reported integrated Telugu
voice failure, post-confirmation review lifecycle, and OCR review UX defects.
It does not activate a government workflow, add a speech service, or change
the 21 pending Telangana PDF coordinate proposals.

The prior manual observations reported Edge detecting Microsoft Shruti Online
Natural Telugu (`te-IN`, remote), a first playback failure followed by
successful manual replay, and a valid Telugu speech transcription. These are
owner-reported baseline observations, not measurements reproduced by the
automated suite.

## Changes

- Speech synthesis waits for `voiceschanged` and a bounded 1.5-second voice
  discovery window. It matches the selected BCP-47 language or its language
  subtag only; it never substitutes an English voice for Telugu.
- Voice detection, playback start, retry, completion and failure are distinct
  adapter events. Start and playback completion have bounded timeouts. One
  retry is allowed for `synthesis-failed`, `audio-busy`, `network` and playback
  timeout errors. Cancellation, interruption, missing voice and other
  non-recoverable failures are not retried.
- New, stopped or disposed playback invalidates callbacks and timers. An
  identical active utterance is not queued twice. Playback failure leaves the
  current question and earlier answers intact, and keeps text entry and
  tap-to-speak available. Recognition remains a separate adapter and can run
  when synthesis is unavailable.
- Telugu spoken income supports `ఎనభై వేల రూపాయలు` (80,000), `పది వేల
  రూపాయలు` (10,000), `ఒక లక్ష రూపాయలు` (100,000) and `సున్నా` (0). Unknown
  phrases remain invalid and request clarification.
- Changing conversation language after confirmation reopens review and clears
  the confirmed snapshot. Editing, reset and document-flow entry clear the
  parent confirmation state so stale calibration-output controls disappear.
- Successful OCR now reports completion instead of idle messages, and only
  one “Continue without document” action is shown during review. Repeated
  fictional-workflow disclaimers were reduced while retaining the privacy and
  prototype warnings.

## Automated coverage and limitations

The unit suite mocks the Web Speech API and verifies delayed voice discovery,
language matching, one retry, permanent failure, no Telugu-to-English voice
fallback, playback timeout, cancellation during retry, duplicate suppression,
and spoken-amount normalization.

Playwright speech tests also use mocked recognition and synthesis events. They
verify retry-to-listening, text/tap-to-speak recovery, and progression across
questions. They are **not** tests of physical speakers, microphones, voice
quality, Windows voice installation, or Edge/Chrome provider behavior.

The existing document integration tests use actual browser-local Tesseract
OCR on fictional English, Telugu and Hindi fixtures; those remain distinct
from the mocked speech tests. PDF regression checks remain calibration-only.

## Manual retest checklist — Microsoft Edge and Google Chrome

Use fictional values only. Browser speech recognition may send audio to an
external provider. Do not enter real applicant or identity information.

For each browser:

1. Open `/apply/demo`, select Telugu as the conversation language, and choose
   **Start voice conversation**. Confirm that the Telugu question remains
   visible while the matching voice is discovered and that it is not read by
   an English voice.
2. Confirm the question plays, then that listening begins automatically.
   Answer a question in Telugu and verify that the answer is validated and the
   next question is spoken automatically.
3. If playback fails, wait for the single automatic retry. If it still fails,
   verify the same question remains, prior answers remain, and both **Tap to
   speak** and text input work. Explicitly retry playback and verify no
   question is skipped.
4. Switch languages while playback is pending, pause/resume, and reset while
   playback is pending. Confirm late audio events do not start recognition or
   alter the new question/session.
5. In `/dev/readiness`, inspect the Speech Lab's matching voice name and
   locality where exposed; try a language without an installed voice and
   verify recognition and typing still work.
6. In `/dev/telangana-demo`, confirm a fictional record, edit it, change
   language, and reset. Verify each operation clears old calibration-output
   controls and requires a fresh final confirmation.
7. In document review, verify the completion message is not followed by
   “models not loaded” or “no recognition run,” and that only one
   “Continue without document” control is present.

## Validation results

| Command | Result |
|---|---|
| `npm run lint` | PASS (exit 0); one `react(set-state-in-effect)` warning remains in `ConversationalApplication.tsx`. |
| `npm run build` | PASS; Vite reports the existing large-chunk advisory for the 1,129.87 kB rendering chunk. |
| `npm run test` | PASS — 87 tests across 14 files. |
| `npm run test:e2e` | PASS — 53 tests. Speech automation uses mocked Web Speech APIs; English, Hindi and Telugu document integration uses real browser-local OCR on fictional samples. |
| `npm run evaluate:ocr` | PASS — 3 evaluation tests. With the selected `best-int`, `auto`, original-color, 1x configuration and relevant language models, English and Hindi fixtures each measured 100% character similarity and 100% field accuracy/coverage; Telugu measured 99.3% character similarity and 100% field accuracy/coverage. The rotated Telugu holdout measured 98.1% character similarity with 6/6 exact fields. |
| `npm run inspect-pdfs` | PASS — all inspected PDFs parsed; text encoding and manual mapping remain unverified. The parser emitted font-function warnings for the 23-page reference PDF. |
| `npm run test:telangana-local` | PASS — source checksum, page count, geometry, rotation and absence of AcroForm fields match; mapping verification remains pending. |

Actual OCR-to-session browser results from this run:

| Conversation / document language | Accepted OCR fields | Questions avoided | Conflicts or invalid values detected |
|---|---:|---:|---:|
| English | 5 | 5 | 0 |
| Telugu | 4 | 4 | 1 |
| Hindi | 4 | 4 | 1 |

Real Edge and Chrome retesting remains an owner/manual verification gate.
