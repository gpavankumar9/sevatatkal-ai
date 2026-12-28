# Privacy and Security

Use fictional information only. The public application session exists in transient React memory. Do not put applicant data in localStorage, sessionStorage, IndexedDB, URLs, console logs, analytics, backend databases or S3. Refresh and explicit reset clear session data.

Voice recognition begins only after the user starts a voice conversation. Browser recognition can send audio to an external provider; it is not guaranteed to be local. Speech playback and recognition are separate browser capabilities. Provide text entry as a permanent alternative, do not retain recordings, and cancel recognition/playback when changing questions, leaving the page or ending a session.

The public fictional demo optionally accepts a generated sample or selected JPEG/PNG image. Before camera or upload controls, it warns: "Use fictional sample documents only. Do not upload real Aadhaar cards or sensitive personal documents. OCR processing takes place in this browser." The developer-only Document Intelligence Lab has the same fictional-only boundary. Neither sends image bytes or extracted text to an OCR service: Tesseract runs in a same-origin Web Worker, and only same-origin worker/WASM/model assets are fetched. Language data is not cached in IndexedDB.

Image previews use temporary object URLs only after file signatures and encoded dimensions pass validation. OCR text, candidate values and provenance remain in transient component/session memory. Clear, refresh, reset, cancellation or route exit invalidates pending work, terminates workers and revokes temporary preview URLs. No applicant information is placed in browser storage, URLs, analytics, logs or network request bodies. The user must explicitly review and bulk-accept selected valid document values; conflict, validation and field applicability checks remain active.

Browser speech has separate privacy considerations and may use an external provider. Document capture does not initialize speech recognition or request microphone access. Starting voice interaction is a separate explicit choice and browser speech may use an external provider. QR scanning, cloud OCR and government portal submission are not implemented.

Final confirmation is an in-memory sample review, not a legal signature or government submission. The demo does not generate or submit a government form. Any future generated snapshot must be invalidated after edits and object URLs revoked when no longer needed.

Developer PDF diagnostics operate on explicit local files and fictional test values. Government PDFs belong only in the ignored `local-forms/` directory, are not uploaded by the local source check, and must not be committed without redistribution review. Keep declarations/signatures protected and blank unless a future separately approved design verifies their handling.
