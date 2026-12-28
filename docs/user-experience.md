# User Experience

## Public routes

- `/`: product homepage
- `/forms` and `/forms/:id`: form library and availability status
- `/apply/demo`: fictional sample conversation
- `/apply/:id`: gated known forms or unavailable unknown IDs
- `/review`, `/complete`, `/help`, `/about`, `/privacy`
- `/dev/readiness`: developer-only speech and PDF diagnostics

Only the fictional demo is available for guided completion. QR entry and OCR are roadmap items, not current features.

## Conversation

The user explicitly starts voice before the app speaks. After playback, supported browsers listen using the selected conversation language; only a final, non-empty transcription is accepted. Applicable unanswered questions progress automatically. Permission denial, unsupported APIs, missing matching voices, recognition errors and interrupted sessions leave text entry available; tap-to-speak is available where automatic continuation is unsupported.

English (`en-US`), Telugu (`te-IN`) and Hindi (`hi-IN`) share one session engine. Changing conversation language does not reset answers or change the document output language. The fictional demo's output is fixed to English.

The user may pause/resume, repeat, correct a previous answer, end the session or switch to text. The consolidated review shows editable values, provenance, missing information and validation warnings. Review can be read aloud when a matching speech voice is available. One explicit confirmation marks the fictional sample reviewed; it does not sign, generate a government application or submit anything.

## Accessibility and honest availability

Questions, actions, validation and review copy are localized in all three supported languages. The interface language updates the document `lang`; fields expose labels and help text, progress and recognition status use accessible semantics, and controls support keyboard/touch use. Automated axe checks and responsive tests are included, but do not replace manual assistive-technology/device review.

The form library must distinguish known but gated forms from unknown application IDs. Do not silently open the fictional demo for a different ID.
