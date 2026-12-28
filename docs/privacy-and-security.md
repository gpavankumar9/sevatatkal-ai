# Privacy and Security

Use fictional information only. The public application session exists in transient React memory. Do not put applicant data in localStorage, sessionStorage, IndexedDB, URLs, console logs, analytics, backend databases or S3. Refresh and explicit reset clear session data.

Voice recognition begins only after the user starts a voice conversation. Browser recognition can send audio to an external provider; it is not guaranteed to be local. Speech playback and recognition are separate browser capabilities. Provide text entry as a permanent alternative, do not retain recordings, and cancel recognition/playback when changing questions, leaving the page or ending a session.

The typed future candidate interface does not implement OCR, camera capture or document upload. No applicant document is collected in the public demo. QR scanning, OCR, cloud processing and government portal submission are not implemented.

Final confirmation is an in-memory sample review, not a legal signature or government submission. The demo does not generate or submit a government form. Any future generated snapshot must be invalidated after edits and object URLs revoked when no longer needed.

Developer PDF diagnostics operate on explicit local files and fictional test values. Government PDFs belong only in the ignored `local-forms/` directory, are not uploaded by the local source check, and must not be committed without redistribution review. Keep declarations/signatures protected and blank unless a future separately approved design verifies their handling.
