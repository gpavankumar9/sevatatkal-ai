# Form Inventory

| Template ID | Country | Authority | Official source | Local filename | Current status |
|---|---|---|---|---|---|
| in-telangana-income-certificate | India - Telangana | Telangana CCLA / MeeSeva | https://ccla.telangana.gov.in/pdf/downloadForms/7.Income%20General%20Application%20Form.pdf | IncomeGeneralApplicationForm.pdf | 1 page; 612 x 792 pt; rotation 0; SHA-256 8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522; no AcroForm fields detected; coordinate placement required |
| in-bihar-pension | India - Bihar | Bihar Social Welfare Department | https://state.bihar.gov.in/socialwelfare/cache/39/Forms/Pension-Form.pdf | Pension-Form-Hindi.pdf | 2 pages; 595.32 x 841.92 pt; rotation 0; SHA-256 e218c21784ffad73601b4040b944f6222aa36c5ffcb8c6746680f870e6dcbea3; no AcroForm fields detected; coordinate placement required; current acceptance not verified |
| us-massachusetts-snap | United States - Massachusetts | Massachusetts DTA | https://www.mass.gov/files/documents/2026/08/28/snap_app_seniors_english_7.2026-complete.pdf | snap_app_seniors_english_7.2026-complete.pdf | 23 pages; 612 x 792 pt; rotation 0; SHA-256 1169687a0025ce26dc408710d2445b57c581a8d2e3c31f79277c4b290a4210e0; no AcroForm fields detected; coordinate placement required |

No PDF fields or coordinates should be treated as verified until `npm run inspect-pdfs` output and independent manual review are complete. Historical baseline: 21 coordinate-bearing proposals. Current Telangana candidate inventory: 22 mapped field IDs / 23 rectangles, with `ward-village` split into segments 04a and 04b and a new `income-total` candidate; all remain pending. The original PDF is not bundled.

All real government application and submission workflows remain disabled. The public `/telangana-income-certificate-demo` is only a fictional, watermarked preview; it requires selecting the local original PDF and cannot submit to a government service. Increment 1C's session-level income reconciliation is not a verified PDF mapping or eligibility calculation.

Telangana's actual printed document is Telugu. Its extracted PDF text uses an unreliable legacy encoding, and visual mapping is still pending. Developer diagnostics remain disabled in hosted builds. See the [Telangana reviewer checklist](forms/telangana-income-certificate.md), [Increment 4A mapping matrix](increment-4a-telangana-income-form.md), and [Increment 4C preview documentation](increment-4c-income-certificate-preview.md).
