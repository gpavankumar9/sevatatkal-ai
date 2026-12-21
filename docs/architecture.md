# Architecture

```mermaid
flowchart LR
  UI[Accessible React UI] --> Speech[Browser Speech Adapter]
  UI --> Engine[Configuration-Driven Form Engine]
  Engine --> Templates[Template Registry]
  Engine --> Validation[Zod and Deterministic Validation]
  Engine --> Pdf[PDF Inspection and Filling]
  Pdf --> Review[Accessible Answer Review]
  Review --> Download[Unsigned PDF Download]
```

The browser is the trust boundary for applicant data. Increment 0 uses no backend, database, authentication, or document storage.

## Increment 0.2 presentation architecture

React Router provides public and diagnostics routes. The header, footer, form cards, progress indicators and status messages are reusable components. The form registry remains the source of truth for template metadata. Interface language and original document language are separate concerns.

For AWS Amplify hosting, configure an SPA rewrite so every route is returned to `index.html` for client-side routing.

The preliminary Increment 1A contract, session types, deterministic validation and PDF source/fill modules are separate from React. They are not yet integrated with a public application workflow; the Telangana mapping lab checks a locally selected source and permits an incomplete fictional draft using only its 21 developer-reviewed positions. Independent user review and remaining mappings are pending.
