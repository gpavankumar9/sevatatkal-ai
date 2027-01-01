# Application QR access

## What is available

The QR registry is defined in `src/qr/qr-service-registry.ts` and is based on the existing form registry:

| Service ID | QR entry | Availability |
| --- | --- | --- |
| `demo` | `/start/demo` | Available fictional sample; continues to `/apply/demo` |
| `telangana-income-certificate-demo` | `/telangana-income-certificate-demo` | Available mock-data, watermarked preview; hosted blank source in the public build |
| `in-telangana-income-certificate` | `/start/in-telangana-income-certificate` | Information-only; guided application unavailable |
| `in-bihar-pension` | `/start/in-bihar-pension` | Information-only; guided application unavailable |
| `us-massachusetts-snap` | `/start/us-massachusetts-snap` | Information-only; guided application unavailable |

Entry links accept only an optional `lang` query parameter and validate it against the service's supported languages. Unknown services, unsupported languages, duplicate language parameters and any other query parameters are rejected. There is no `redirect` parameter or external navigation destination. The QR payload contains only the service route and language preference, never applicant information.

The three official-form registry entries are not verified government workflows. Telangana's information page links to the separate working demo; Bihar and Massachusetts remain coming soon. The Telangana demo uses mock values and a mandatory watermark. The approved deployed preview fetches the verified blank source from the same origin; the default local build may require an optional local source or produce an answer copy. See [deployment](deployment.md). No government submission is available. Opening any QR route does not request camera or microphone access.

## Generate a poster

1. Open `/service-posters` and choose a service and one of its supported languages.
2. Verify the service's availability label and the human-readable destination URL. The Telangana preview poster explains the scan/voice options and mock-data restriction.
3. Use **Copy destination URL** or **Download PNG**, or select **Print A4 poster**.
4. For a localhost destination, do not distribute the poster: the on-screen warning explains that another device cannot open a localhost URL.
5. For a pending government service, retain the information-only preview label and do not imply that guided completion is available.

The `qrcode` package generates the QR PNG in the browser. The application does not send the destination to a QR API. The test suite uses `jsqr` to decode the rendered PNG pixels and compare the decoded URL to the displayed destination.

## Configure an HTTPS deployment origin

The existing Amplify preview is documented in [validation](pr-15-branding-validation.md). For a separately approved deployment:

1. Set `VITE_POSTER_PUBLIC_ORIGIN` in the build environment to the trusted origin, for example `https://example.org` only if that is the actual approved application hostname. Use the scheme and host only: no path, query, credentials or fragment.
2. Build and deploy the SPA with a rewrite to its entry document so `/start/:serviceId` and `/telangana-income-certificate-demo` resolve in the client router.
3. Open `/service-posters` on the deployed site, choose a service and language, and verify that both the visible URL and the QR decode to the configured HTTPS host and intended service route with `lang=...`.
4. Download and print the poster, then scan it with a separate phone. Confirm the selected service, language and availability notice. Verify that pending services remain information-only.
5. Re-run the QR unit and browser tests before distributing posters.

The build-time origin is not user-editable and is not accepted from a QR URL. The current browser origin is used when the variable is absent. Only HTTPS origins and loopback HTTP origins are accepted.

## Manual checks

- Test a direct English link (`/start/demo?lang=en-US`), Telugu link (`/start/demo?lang=te-IN`) and Hindi link (`/start/demo?lang=hi-IN`).
- Confirm the demo presents the existing scan, voice and text choices and does not start speech or request permissions until the user chooses.
- Confirm each government QR route displays its pending status and an internal link to the matching form information page; do not enter a guided workflow.
- Scan the Telangana preview QR, choose English or Telugu, verify the official PDF source information and hosted download or default-mode fallback as applicable, and confirm the fictional-only notice and unmapped-field disclosure remain visible before PDF generation.
- Check unknown service IDs, `lang=fr-FR`, duplicate `lang` values and unexpected query parameters. None should open an external site.
- On the poster page, verify QR decoding with a second device, visible destination URL, copy, PNG download, A4 print output, localhost warning and mobile layout.

## Telangana gate

The QR route does not change the Telangana readiness boundary. Source interpretation, field semantics, the meaning of repeated fields, mapping verification, Telugu rendering and independent visual review remain outstanding. The historical 21 coordinate-bearing proposals now have a candidate inventory of 22 field IDs and 23 rectangles (04a/04b are one field; `income-total` is newly proposed); all remain pending. Do not treat the fictional preview or QR poster as a government application, verification or authorization.
