# Telangana Income General Application — preliminary visual inventory

The local PDF checksum matches `8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`. It is one 612 × 792 point page, rotation 0, with no detected AcroForm fields. The printed language is **Telugu**. PDF text extraction returns character items, but the encoding does not yield reliable Unicode Telugu; this inventory is based on the rendered page, not those extracted strings.

**Status:** preliminary, not a complete or legally validated transcription. Every field's mandatory status, role, translation and output-language requirements remain unknown until independently reviewed. Twenty-one positions were visually inspected in rendered calibration documents with fictional Latin values and are marked verified for developer testing only. They are not independently reviewed or approved for real applicants; the user's own visual review is pending.

| Item | Stable ID | Observed label or context | Preliminary classification |
|---|---|---|---|
| 1 | `opening-blank-1` | Opening sentence, first name blank | Applicant-entered: role unknown |
| 2 | `opening-blank-2` | Opening sentence, second name blank | Applicant-entered: role unknown |
| 3 | `mandal` | మండలములోని (mandal) | Applicant |
| 4 | `ward-village` | వార్డు / గ్రామములో (ward / village) | Applicant |
| 5 | `house-number` | నెంబరు గల ఇంటిలో (house number) | Applicant |
| 6 | `ration-card-number` | గులాబీ / తెలుపు రేషన్ కార్డు | Applicant |
| 7 | `annual-income-figures` | Annual income in figures | Applicant |
| 8 | `annual-income-words` | Annual income in words | Applicant |
| 9 | `certificate-purpose` | Certificate purpose blank | Applicant |
| 10 | `gender` | లింగము (gender) | Applicant |
| 11 | `date-of-birth` | పుట్టిన తేది (date of birth) | Applicant |
| 12 | `locality-landmark` | లోకాలిటీ / ల్యాండ్ మార్క్ | Applicant |
| 13 | `district` | జిల్లా (district) | Applicant |
| 14 | `pin-code` | పిన్ కోడ్ (PIN code) | Applicant |
| 15 | `land-building-income` | Income from land / buildings | Applicant |
| 16 | `business-description` | Business description | Conditional |
| 17 | `business-income` | Business income | Conditional |
| 18 | `salary-income` | Salary-related income | Applicant |
| 19 | `daily-wage-description` | Daily wage description | Conditional |
| 20 | `daily-wage-income` | Daily wage income | Conditional |
| 21 | `other-income` | Other sources, amount; printed instruction also asks for source details | Applicant |
| 22 | `income-total` | మొత్తం (total), rupee amount | Calculated |
| 23 | `declaration` | Truthfulness declaration | Protected: declaration |
| 24 | `applicant-signature` | అభ్యర్థి సంతకము | Protected: signature |
| 25 | `guardian-signature` | తండ్రి / తల్లి / సంరక్షకుని సంతకము | Protected: signature |

These are **25 preliminary visual items**, including 22 possible data items and three protected areas; actual field count and grouping require a Telugu-reading reviewer. No checkbox, official-use section, date field beyond date of birth, or supporting-document list was identified visually; absence is not a verified government requirement.

The preliminary typed configuration contains 25 visual entries. Twenty-one have developer-reviewed coordinate mappings; the other four entries have no mappings. The roles of the first two opening name blanks remain unknown even though their positions are mapped. Translations, classifications, conditional dependencies and questions for all entries are tentative. Original-label transcriptions require independent verification; the opening blanks and declaration still lack complete transcriptions. No entry is ready for public use.

All required statuses and output languages are unknown; all entries require conversion review. Questions, help and types are in the typed template, but the prompts do not establish meaning or requirements. No conditional rules or numeric limits are inferred from the source. Unmapped items have no coordinates or alignment. The mappings below are on page index 0, use left alignment and an 8-point font; dimensions are in points. They are **verified for developer testing only**, using rendered Latin samples:

| ID | X | Y | Width | Height |
|---|---:|---:|---:|---:|
| `opening-blank-1` | 115 | 635 | 170 | 12 |
| `opening-blank-2` | 310 | 635 | 125 | 12 |
| `gender` | 150 | 476 | 65 | 12 |
| `date-of-birth` | 275 | 476 | 45 | 12 |
| `locality-landmark` | 425 | 476 | 75 | 12 |
| `district` | 140 | 452 | 75 | 12 |
| `pin-code` | 270 | 452 | 65 | 12 |
| `mandal` | 225 | 616 | 145 | 12 |
| `ward-village` | 445 | 616 | 50 | 12 |
| `house-number` | 265 | 596 | 135 | 12 |
| `ration-card-number` | 215 | 576 | 115 | 12 |
| `annual-income-figures` | 395 | 555 | 95 | 12 |
| `annual-income-words` | 170 | 536 | 195 | 12 |
| `certificate-purpose` | 165 | 516 | 100 | 12 |
| `land-building-income` | 375 | 415 | 100 | 12 |
| `business-description` | 120 | 398 | 120 | 12 |
| `business-income` | 375 | 395 | 100 | 12 |
| `salary-income` | 375 | 375 | 100 | 12 |
| `daily-wage-description` | 120 | 358 | 115 | 12 |
| `daily-wage-income` | 375 | 355 | 100 | 12 |
| `other-income` | 375 | 335 | 100 | 12 |

The ward/village blank continues onto the next line, but the current mapping uses only its first 50-point segment. Longer values are rejected rather than truncated. The form asks for details of other income sources; only the amount is mapped. The income total, declaration and signatures are not filled. The PDF mappings do not cross-check the income figures against manually entered words or write a calculated total. The two opening name roles are not verified; their test inputs must not be interpreted as assigning applicant or relative roles.

Increment 1C adds a reusable integer-safe income reconciliation engine and a preliminary category configuration for this template. It does not activate the Telangana workflow, independently verify the category semantics, or map the calculated total to the PDF. The existing 21 coordinates remain unchanged and are still developer-test-only. Follow the [Increment 1C manual verification checklist](../increment-1c-validation.md) before considering any field or output verified.

## Manual mapping verification

1. Open `/dev/readiness` and use **Telangana mapping readiness** to select the local original PDF; verify the displayed checksum result.
2. With a Telugu-reading reviewer, compare each printed field and protected area against this inventory and independently determine applicable requirements.
3. Optionally select **Load fictional test data**, review it and choose **Confirm test values**. Choose **Create calibration PDF**, then open or download the separate grid document. Blue rectangles indicate the developer-reviewed positions. The grid document is not a completed form and must not be submitted.
4. Choose **Generate actual government draft**, then open or download it. In a standard PDF viewer, inspect all values, all original text and the untouched declaration and signature areas. The four unmapped items are not filled. Verify the roles of the two names and Indic shaping separately. Do not submit a diagnostic document.
