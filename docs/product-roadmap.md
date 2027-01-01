# Product roadmap

## Delivered demonstration

- English, Telugu and Hindi interface and generic voice/text experience; English/Telugu for the dedicated Telangana demo.
- Application QR entry, optional two-sided ration-card OCR, reviewed suggestions and a shared conversation session.
- Original-layout watermarked draft in the approved hosted preview; typed fallback, editable review and repeat/correction controls.
- Amplify Gen 3 static hosting, automated regression evidence and a published competition demo.

## Before a real-world pilot

- The owner confirmed on 1 January 2027 that both voice and OCR-assisted flows work on a physical mobile device. Before a real-world pilot, validate representative supported devices/browsers and measure completion time, corrections and accessibility with consent. No measured time-saving claim yet.
- Improve repeated-digit browser recognition and OCR latency/robustness; keep alternative phrasing, typing and explicit review.
- Independently verify form semantics, coordinates, Telugu rendering, PDF accessibility and document reuse permissions. Add security/privacy review and evaluate CSP with the actual browser dependencies.
- Validate actual user consent/data handling and service-centre procedures before any real personal data is permitted.

## Expansion opportunities (not implemented)

See the [MVP versus future AWS architecture comparison](architecture-decisions.md#mvp-architecture-versus-future-product) for candidate services and adoption criteria.

- Optional mobile-number/OTP login for citizens who choose to save or resume a draft or retrieve generated PDFs; anonymous use remains available. Evaluate identity, database and private document storage services only after a privacy/security review, with per-user authorization, explicit saving consent, retention/deletion, encryption, SMS abuse controls and cost limits.
- Evaluate managed speech and OCR services only if pilot evidence shows meaningful language, accuracy or accessibility improvements; compare cost, latency and data-handling trade-offs. No AWS AI service is integrated today.

- Hindi and English service-specific templates such as Bihar pension and Massachusetts SNAP; additional Indian and regional languages.
- Other paper workflows, such as bank account opening and withdrawal forms, with verified templates and separate domain/security reviews.
- Additional countries and accessible document formats, subject to language support, source permissions and local requirements.

No government submission integration, production deployment, or applicant database is part of this MVP. See [historical milestones](archive/README.md).
