# User Experience

## Public routes

- `/`: product homepage
- `/forms`: supported form library
- `/forms/:id`: form scope and official source
- `/apply/:id`: fictional sample or unavailable application state
- `/review`: review guidance
- `/complete`: sample completion state
- `/help`: user guidance
- `/about`: product information
- `/privacy`: privacy disclosure
- `/dev/readiness`: developer-only technical diagnostics

The interface language is independent of the original government document language.

The intended future workflow is conversational, with automatic progression, optional voice or text, corrections, review and one final confirmation. No public conversational state machine is implemented in Increment 1A.

## Core sample flow

One question is shown at a time. Voice and text answers remain drafts until the user confirms them. Previous and next controls preserve the current answer. The final review screen shows every answer before the sample is marked complete.

## Honest availability

Real form start controls are disabled until field inventory and PDF mappings are verified. The synthetic PDF is labelled clearly as fictional. Browser voice recognition is capability-detected and never starts automatically.
