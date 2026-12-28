# Architecture Decisions

## Accepted for Increment 1C

- **One configuration-driven session engine:** language and form differences belong in configuration and localized copy, not duplicated workflows.
- **Separate interface and document languages:** a user's conversation choice never changes the source/output document language.
- **Draft values with provenance:** voice, manual text, OCR suggestion and calculated values have explicit source types. OCR is not implemented.
- **Candidate proposals do not overwrite:** trusted components may propose typed candidates; conflicts remain visible until explicitly resolved.
- **Question selection follows applicability:** prepopulated valid fields are skipped; protected/calculated fields are not asked; conditional questions require configured conditions.
- **Single final review and confirmation:** public demo confirmation is not a legal signature or government submission. Any later edit invalidates confirmation and the generated-PDF snapshot.
- **Separate speech adapters:** recognition and synthesis capabilities are checked independently; final-only recognition, stale-event guards, cancellation and text fallback are required.
- **Transient session lifecycle:** applicant values stay in memory and clear on refresh/reset; there is no persistence, upload or applicant analytics.
- **Real-form routes are gated:** source/meaning/mapping/output review must be complete before public guided completion. Telangana coordinates are preserved but remain developer-test-only.
- **No infrastructure or paid services:** no AWS resources, OCR/QR integrations or paid dependencies are introduced in this increment.
