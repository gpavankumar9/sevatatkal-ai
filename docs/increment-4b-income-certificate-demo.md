# Increment 4B — Telangana Income Certificate Demonstration Journey

## Scope and safety

This increment added the explicitly gated development demonstration at `/dev/telangana-income-certificate-demo`. Increment 4C adds a separate public-facing fictional preview at `/telangana-income-certificate-demo`; it reuses the same camera/gallery document capture, local OCR, multilingual conversation, review, and watermarked PDF rendering. Neither route is a government application or submission workflow, and neither automates declaration/signature areas.

Developer diagnostic routes are available only in local Vite development and remain hidden in hosted builds regardless of environment variables. The public route is limited to the fictional preview. No AWS resources, backend services, paid APIs, or dependencies were added.

The original PDF is ignored local input at `local-forms\IncomeGeneralApplicationForm.pdf`; it is not bundled. Before proceeding, the browser checks the selected file against the template SHA-256, page count, dimensions, rotation, and AcroForm field count. OCR is browser-local. The initial consent explains that browser speech recognition may use an external provider. Use fictional values only and do not enter real applicant or identity information.

The local source validation confirmed SHA-256 `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`, one 612 × 792 point page, 0° rotation, and no AcroForm fields. The original source file was not modified.

## Journey

1. Select the Telangana Income Certificate demonstration and English or Telugu.
2. Select the local original PDF and wait for its source verification.
3. Accept the fictional-only and privacy notice.
4. Optionally scan/upload an existing fictional sample or skip OCR.
5. Before extracting, explicitly identify whether the supporting document belongs to the declaring parent, beneficiary, or an uncertain person. Only a declared-parent selection enables supported OCR associations. Names are never mapped from OCR to either person; beneficiary/uncertain selections suppress document-field associations.
6. Review OCR suggestions, then answer only applicable unanswered questions by voice or text. Gender and date of birth are asked separately because their subject is unresolved in the form review.
7. Review and correct the answers. The five configured income categories are reconciled; when all applicable category values are known, the total and Telugu amount words are suggested and remain editable. A mismatch blocks confirmation until corrected.
8. Review the fields that will be included and the fields that will be omitted. Candidate coordinates remain unverified. A separate acknowledgement permits candidate placements in this fictional output only.
9. Generate and download a clean copy of the original PDF with the mandatory `DEMONSTRATION DRAFT — NOT FOR SUBMISSION` watermark. The source declaration/signature areas remain unchanged and unsigned.

Telugu choice labels and spoken aliases are normalized to their canonical values before validation (for example, `గులాబీ` → `pink`). Conversation language remains separate from the source PDF's Telugu output language.

## Mapping and calculation limitations

- The historical baseline had 21 coordinate-bearing field proposals. The current candidate inventory contains 22 mapped field IDs and 23 rectangles because `ward-village` has segments 04a and 04b and `income-total` is a new candidate. Every current candidate remains pending owner verification; no mapping is upgraded to verified.
- Ration-card type and other-income source description have no verified coordinate and are omitted. Unanswered mapped fields are disclosed as omitted at final review.
- The declaring-parent and beneficiary opening blanks are asked separately; OCR names are not assigned to either person.
- Gender and date-of-birth subject, label interpretation, requiredness, and official rules remain unresolved.
- The five income categories, their person/household scope, time period, zero semantics, total formula, Telugu amount words, and conditional prompts are demonstration calculations—not confirmed government rules. The printed total coordinate is still a candidate.
- No government submission, automated signature, database, authentication, payment, or public government application workflow exists.

## Local retest

1. Ensure the ignored original PDF is present at `local-forms\IncomeGeneralApplicationForm.pdf`.
2. Run `npm run dev`, then open `http://localhost:5173/dev/telangana-income-certificate-demo` for the developer route or `http://localhost:5173/telangana-income-certificate-demo` for the public-preview experience.
3. Select a language and the service, choose the local PDF, and confirm the source verification message.
4. Test both skipped-OCR/text entry and a fictional sample OCR flow. For OCR, verify that extraction is blocked until document ownership is selected; repeat with beneficiary or uncertain ownership and check that no fields are associated.
5. Complete all five category answers in a fictional run; verify the total and Telugu words, edit the total to create a mismatch, then correct it.
6. Review included/omitted fields, acknowledge pending coordinates, and generate/download the demonstration PDF. Check its watermark and verify that no engineering grid/numbered boxes or generated signatures appear.
7. Try invalid currency input and an overlong name; verify actionable validation and that overflow prevents a download.
8. For mobile acceptance, repeat on Android Chrome using native camera capture and gallery upload, check the OCR review and text fallback, and confirm that the original file stays local.

## Validation results

The following checks were run for this increment:

| Check | Result |
|---|---|
| `npm run lint` | Passed |
| `npm run build` | Passed; the existing large-chunk advisory remains |
| `npm test` | Passed: 19 files, 162 tests |
| `npm run test:e2e -- --workers=1` | Passed: 79 tests, including parent/beneficiary OCR association, text-only/mobile, English voice-only, Telugu voice-only, and income validation/overflow journeys; existing OCR, QR, PDF, speech, camera, privacy, and public-route checks also passed |
| `npm run evaluate:ocr` | Passed: 3 real-OCR evaluation tests |
| `npm run test:e2e:production` | Historical Increment 4B result: 5 production-default smoke tests passed; the opt-in diagnostics-preview test was skipped. Current hosted-route validation is recorded in the Increment 4C document. |
| `npm run test:telangana-local` | Passed checksum, page count, page dimensions, rotation, and no-AcroForm checks; coordinate/semantic verification remains pending |
| `git diff --check` | Passed |

Automated browser speech and camera scenarios use controlled mocks/file-return events. Owner acceptance testing on physical Android Chrome is still required; follow the local retest steps above. No production deployment or real government workflow was exercised.
