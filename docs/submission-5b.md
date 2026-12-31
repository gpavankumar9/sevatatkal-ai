# SevaTatkal AI | Telangana income certificate walkthrough

> Historical Increment 5B walkthrough. For the current hosted-template preview and judge instructions, see [Hackathon submission](hackathon-submission.md) and [Increment 5H](increment-5h-place-ocr-final-acceptance.md).

## What the demo shows

A visitor at a service counter scans a poster, chooses Telugu or English and prepares an income certificate draft on their phone. People who prefer speaking can answer one question at a time. A document photo can save typing, and every suggestion remains editable. The visitor checks the income total and reviews the draft before downloading it. No account is needed.

This is an independent prototype for fictional data. It cannot identify real documents automatically. Do not use actual IDs or personal details. No eligibility decision, signature, submission or certificate issuance occurs.

## Demonstrate on Android Chrome

Use a fresh session for each route. Record the deployed commit, preview deployment ID, device, browser version and language. Keep screenshots free of notifications and personal data.

| Step | Action | Evidence to capture |
| --- | --- | --- |
| 1 | Open [Service posters](https://preview-3yyb--sevatatkal-ai.amplify.app/service-posters) on a laptop. Verify there is one Telangana option and choose Telugu. Scan its QR with the phone. | Mobile landing page with the right service and language. No PDF prompt at entry. |
| 2 | Accept the demo notice and choose voice. Allow the microphone if prompted. | A short screen recording with the greeting, first question and visible choices. Check that a tapped choice survives a late voice result. |
| 3 | Say “ఆగస్టు ఐదు పంతొమ్మిది వందల తొంభై” for DOB. Try “ఐదు లక్షల యాభై ఎనిమిది” for PIN. | Review shows 5 August 1990 and 500058. If digits drop, record the retry. A shortened PIN must never be padded. |
| 4 | Use annual amounts of ₹20,000 from property, ₹15,000 from business, ₹30,000 salary, ₹15,000 wages and ₹5,000 other. Supply invented descriptions when asked. | Review shows ₹85,000 and ఎనభై ఐదు వేల రూపాయలు. Edit one amount, check reconciliation and restore it. |
| 5 | Confirm the answers, tap Generate PDF and download without choosing a file. | Capture the output type, watermark and ₹85,000 total. If the form is unavailable, expect a printable answer copy. To check the original layout separately, expand the optional form section, select the verified blank and regenerate. Check names, ward/village wrapping, amounts and blank signatures at actual size. |
| 6 | Start again. Choose scan, download the ration card sample to a laptop or print it, then photograph it using the phone camera. Select the parent and extract. | Capture the preview and three extracted values: house number 17, Hyderabad district, PIN 500058. Correct or deselect a suggestion if needed. Tap Confirm details and continue by voice. Verify accepted fields are skipped and both names are asked separately. |
| 7 | Repeat with the beneficiary selected. No parent address values should be offered. Continue by typing or speaking. | Verify the parent’s fields remain unfilled. Reset and confirm that previous answers and draft disappear. |

## Architecture and evidence

[Architecture diagram](architecture.md) · [PR #1](https://github.com/gpavankumar9/sevatatkal-ai/pull/1) · [Telugu preview](https://preview-3yyb--sevatatkal-ai.amplify.app/telangana-income-certificate-demo?lang=te-IN)

AWS Amplify Gen 3 hosts the static Vite build. In-browser Tesseract OCR reads JPEG/PNG images. Browser speech may use an external provider. Rules validate answers and calculate totals. The app requests the blank source without sending answers, checks it and renders either the verified layout or a clearly labelled answer copy locally. A saved download remains on the device. All 22 candidate fields and 23 rectangles still need independent verification.

For submission, attach evidence of the AWS Amplify skill actually being invoked and used, the preview deployment result, HTTPS checks, and owner-recorded phone results. Redact account identifiers and credentials. Report observed results separately from expected behavior. Measure first-attempt answers, corrections, accepted OCR fields, skipped questions and completion time for each run. Avoid claims of measured time savings until comparable trials exist.

## Validation scope before deployment

The connector-based source snapshot built successfully. Four focused Chromium tests passed using simulated speech or text, including the Telugu QR-to-review journey. Four original-PDF-dependent tests skipped. The blank PDF, physical microphone, camera, generated document and printed alignment still require local or device checks. The preview link serves the previously deployed build until redeployment is verified.

The Phase 4 sample is a mock ration card, not a government document. Actual ration cards, Aadhaar and previous income applications require format-specific validation before production use. The public journey intentionally uses only sample data for testing and does not verify identity.

### Phase 4 OCR validation
The production build and changed-file lint passed, along with 18 available PIN unit tests. Three focused Chromium tests passed: actual OCR of a downloaded sample through the native camera file input, English/Telugu sample review and voice-mode entry, and non-assignment of beneficiary document data to parent fields. All three address values (17, Hyderabad, 500058) were verified in the OCR review. This was a browser file-picker simulation, not physical camera or microphone testing. The checkout available for this review was a partial source snapshot, so the complete repository unit/E2E suites and original-PDF checks must be rerun before preview redeployment.
