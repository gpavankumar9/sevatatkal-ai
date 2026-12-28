# Privacy and Security

Use fictional information only. The public application session exists in transient React memory. Do not put applicant data in localStorage, sessionStorage, IndexedDB, URLs, console logs, analytics, backend databases or S3. Refresh and explicit reset clear session data.

Voice recognition begins only after the user starts a voice conversation. Browser recognition can send audio to an external provider; it is not guaranteed to be local. Speech playback and recognition are separate browser capabilities. Provide text entry as a permanent alternative, do not retain recordings, and cancel recognition/playback when changing questions, leaving the page or ending a session.

The public demo does not collect applicant documents. The developer-only Document Intelligence Lab accepts fictional samples or user-selected JPEG/PNG images, but displays a prominent fictional-only warning and does not send files or extracted text to an OCR service. OCR is performed in a same-origin Web Worker; language data is not cached in IndexedDB. Image previews use temporary object URLs, OCR output remains in component memory, and clear, refresh or navigation releases the worker and preview URLs. Automated network checks verify that OCR requests remain same-origin and have no request body. This diagnostics route does not populate public application fields.

Browser speech has separate privacy considerations and may use an external provider. The OCR lab does not initialize speech recognition or request microphone access. QR scanning, cloud OCR and government portal submission are not implemented.

Final confirmation is an in-memory sample review, not a legal signature or government submission. The demo does not generate or submit a government form. Any future generated snapshot must be invalidated after edits and object URLs revoked when no longer needed.

Developer PDF diagnostics operate on explicit local files and fictional test values. Government PDFs belong only in the ignored `local-forms/` directory, are not uploaded by the local source check, and must not be committed without redistribution review. Keep declarations/signatures protected and blank unless a future separately approved design verifies their handling.
