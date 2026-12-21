# Architecture Decisions

- Browser-first processing minimizes transmission and retention.
- Zod and TypeScript define template and field contracts.
- Core logic is configuration-driven rather than form-specific.
- Speech recognition output is always an editable, unconfirmed draft.
- PDF AcroForms are preferred when verified; coordinates require separate manual review.
- Indic font shaping and PDF visual output require manual verification.
- AWS infrastructure is not provisioned until explicit approval.
- Government source identity must match the configured checksum and geometry; unverified mappings and protected fields cannot be filled.
- Future conversational collection uses drafts and a single final application confirmation; diagnostic controls do not prescribe the public UX.
