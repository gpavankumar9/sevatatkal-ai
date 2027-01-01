# Telangana Income General Application — verification checklist

## Gate status

**Pending independent human review.** The configured source checksum is
`8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522`.
The source is one page, 612 × 792 points, rotation 0, with no AcroForm fields.
These source identity and geometry checks do not verify field meanings,
requirements, coordinates, Telugu shaping or public readiness.

The historical baseline had 21 coordinate-bearing field proposals. The
current candidate inventory has 22 mapped field IDs and 23 rectangles:
`ward-village` uses segments 04a and 04b, and `income-total` is a new
candidate. All current coordinates and field meanings remain `pending`;
04a/04b replace the prior ward/village candidate rectangles. See the current
[Increment 4A mapping matrix](https://github.com/gpavankumar9/sevatatkal-ai/blob/8cf63d7ba22482dde10b6f261785d9d3d421a658/docs/increment-4a-telangana-income-form.md) for
the current inventory and evidence. `/telangana-income-certificate-demo`
offers a fictional-only, watermarked preview; it is not a government
application and cannot submit anything. Developer diagnostics remain local
development-only. The original PDF must not be committed. The approved competition preview stages the exact blank source only in the build output, following [permission-gated deployment instructions](../deployment.md). A new distributor must establish permission independently. At generation, the preview verifies the configured checksum and structure. In the default non-hosted build it attempts the official browser fetch; the hosted preview fetches from its own origin. On 2026-12-30 the official endpoint returned HTTP 200 and the
configured checksum but no `Access-Control-Allow-Origin` header for a
cross-origin request, so a browser cannot read that response. In the default build, retrieval or verification failure can produce a distinct answer copy and allow an optional verified local blank source without uploading it. Hosted mode fails closed and offers retry instead.

PDF text extraction returns unusable legacy-encoded characters. The Telugu
snippets below are preliminary observations from the existing rendered-page
inventory, not an authoritative transcription. A Telugu-reading reviewer must
compare each item directly with the selected original PDF and correct the
wording before anything is marked verified.

## Reviewer checklist

Every row is **pending**. Proposed interpretations and sample values are
diagnostic aids only. All example values are fictional; no value assigns a
person to either opening name blank.

| Stable ID | Original Telugu wording / transcription state | Proposed interpretation (unverified) | Candidate mapping (PDF points) | Fictional sample for review | Status / reviewer question |
|---|---|---|---|---|---|
| `opening-blank-1` | Opening sentence is not reliably extractable; transcribe exact surrounding Telugu text | First name blank; role unknown | page 0: x=115, y=635, w=170, h=12 | `Fictional A` (no role assigned) | Pending. What person/relationship does this blank represent? |
| `opening-blank-2` | Opening sentence is not reliably extractable; transcribe exact surrounding Telugu text | Second name blank; role unknown | page 0: x=310, y=635, w=125, h=12 | `Fictional B` (no role assigned) | Pending. What person/relationship does this blank represent? |
| `mandal` | `మండలములోని` (preliminary reading) | Mandal | page 0: x=225, y=616, w=145, h=12 | `Example mandal` | Pending. Confirm exact text, role, required status and field bounds. |
| `ward-village` | `వార్డు / గ్రామములో` (preliminary reading) | Ward or village; visible response space appears multiline | page 0: 04a `(445, 616, 55, 12)` and 04b `(111, 596, 60, 12)` | `Example ward` | Pending. Is this one field? What is the full multiline region and overflow behavior? |
| `house-number` | `నెంబరు గల ఇంటిలో` (preliminary reading) | House number | page 0: x=265, y=596, w=135, h=12 | `12-3` | Pending. Confirm label, constraints and placement. |
| `ration-card-number` | `గులాబీ / తెలుపు రేషన్ కార్డు` (preliminary reading) | Ration card number and/or card-type choice are unclear | page 0: x=215, y=576, w=115, h=12 | `TEST-000` | Pending. Is a number requested, a card type, both, or neither? |
| `annual-income-figures` | `ఆదాయము సంవత్సరమునకు` (preliminary reading) | Annual income in figures | page 0: x=395, y=555, w=95, h=12 | `80000` | Pending. Confirm the period, household scope, required status and exact field boundary. |
| `annual-income-words` | `అక్షరాలా` (preliminary reading) | Annual income in words | page 0: x=170, y=536, w=195, h=12 | `ఎనభై వేల రూపాయలు` | Pending. Confirm expected output language, text, amount consistency and fit. |
| `certificate-purpose` | `నిమిత్తము` (preliminary reading) | Purpose for requesting the certificate | page 0: x=165, y=516, w=100, h=12 | `Fictional test purpose` | Pending. Confirm exact question and whether free text is expected. |
| `gender` | `లింగము` (preliminary reading) | Gender | page 0: x=150, y=476, w=65, h=12 | `Woman` | Pending. Confirm choices, wording, whether optional and mapping. |
| `date-of-birth` | `పుట్టిన తేది` (preliminary reading) | Date of birth | page 0: x=275, y=476, w=45, h=12 | `1992-02-14` | Pending. Confirm date format and field width. |
| `locality-landmark` | `లోకాలిటీ / ల్యాండ్ మార్క్` (preliminary reading) | Locality or landmark | page 0: x=425, y=476, w=75, h=12 | `Example locality` | Pending. Confirm whether this is one field or multiple fields. |
| `district` | `జిల్లా` (preliminary reading) | District, not city/town | page 0: x=140, y=452, w=75, h=12 | `Example district` | Pending. Confirm the interpretation and bounds; do not substitute a city. |
| `pin-code` | `పిన్ కోడ్` (preliminary reading) | PIN code | page 0: x=270, y=452, w=65, h=12 | `000000` | Pending. Confirm format and required status. |
| `land-building-income` | `భూముల నుండి మరియు భవనముల నుండి` (preliminary reading) | Income category for land/buildings | page 0: x=375, y=415, w=100, h=12 | `0` (entered explicitly) | Pending. Confirm period, zero/no-income semantics and source wording. |
| `business-description` | `వ్యాపారము రీత్యా` (preliminary reading) | Business activity/source description | page 0: x=120, y=398, w=120, h=12 | `Not applicable in this no-business fixture` | Pending. Confirm whether this field is conditional and its relationship to the amount. |
| `business-income` | `వ్యాపారము రీత్యా` (preliminary reading) | Business income amount | page 0: x=375, y=395, w=100, h=12 | `0` only after an explicit “no” answer | Pending. Confirm period, applicant/household scope and condition. |
| `salary-income` | `భార్యాభర్తలకు కలిపి జీతము రీత్యా` (preliminary reading) | Combined salary income of spouses | page 0: x=375, y=375, w=100, h=12 | `0` (entered explicitly) | Pending. Confirm whose salary is included and how the amount is annualized. |
| `daily-wage-description` | `రోజు కూలి రీత్యా` (preliminary reading) | Daily-wage work/source description | page 0: x=120, y=358, w=115, h=12 | `Not applicable in this no-daily-wage fixture` | Pending. Confirm whether conditional and how the period is determined. |
| `daily-wage-income` | `రోజు కూలి రీత్యా` (preliminary reading) | Daily-wage income amount | page 0: x=375, y=355, w=100, h=12 | `0` only after an explicit “no” answer | Pending. Confirm period, scope and condition. |
| `other-income` | `మరియు ఇతర మార్గముల ద్వారా` (preliminary reading) | Other-source income amount; source description appears to be requested too | page 0: x=375, y=335, w=100, h=12 | `0` (entered explicitly) | Pending. What source detail is required and where does it belong? |
| `other-income-description` | Source wording and blank boundary require direct review | Description associated with other income | No candidate mapping | Not applicable when amount is explicitly `0` | Pending. Identify exact wording, position, line count and conditions. |
| `income-total` | `మొత్తము` (preliminary reading) | Calculated total of income categories | No candidate mapping | `0` derived from the explicit zero-category test fixture | Pending. Confirm formula, scope, printed location and whether automatic calculation is allowed. |
| `declaration` | Full declaration text not reliably transcribed | Applicant declaration; must remain untouched | No candidate mapping | None; do not generate or accept a signature | Pending. Transcribe the full Telugu text and confirm its boundary and interaction. |
| `applicant-signature` | `అభ్యర్థి సంతకము` (preliminary reading) | Applicant signature area | No candidate mapping | None | Pending. Confirm exact boundary; never sign automatically. |
| `guardian-signature` | `తండ్రి / తల్లి / సంరక్షకుని సంతకము` (preliminary reading) | Parent/guardian signature area | No candidate mapping | None | Pending. Confirm exact boundary and any conditions; never sign automatically. |

The sample income values above are deliberately a zero-income test case so
that business and daily-wage controls can be answered explicitly as “no.”
They do not establish the form's requirements. The development-only
conversation adds clearly identified yes/no controls to test conditional
branching; these controls are not claimed to be fields printed on the source
form and are excluded from PDF diagnostics.

## Required owner/reviewer decisions

1. Provide a Telugu-reading reviewer to transcribe each complete printed
   prompt and label, especially the opening sentence and declaration.
2. Identify the roles of the two opening-sentence name blanks. Until then,
   neither OCR nor any automatic mapping may assign a name to them.
3. Determine whether ward/village is one multiline field and measure its full
   printable area.
4. Clarify ration-card number versus card-type semantics, and whether either
   is optional or conditional.
5. Identify where other-income source details belong and whether there is a
   separate field.
6. Confirm the total-income formula and independently locate its output area.
7. Establish required/optional status and conditional business and
   daily-wage questions from authoritative instructions.
8. Mark declaration and signature boundaries as protected.
9. Specify the required PDF output language, date/amount formatting and
   Telugu text-shaping expectations. Verify the resulting PDF visually in
   multiple viewers; image-overlay text is not searchable or screen-reader
   accessible.
10. Independently review every coordinate against the exact checksum-verified
    PDF. Do not promote the existing 21 developer-tested proposals by relying
    on their former `verified` labels.

## Local diagnostic procedure

1. Keep the official PDF only in ignored `local-forms/IncomeGeneralApplicationForm.pdf`.
2. Run `npm run test:telangana-local` and `npm run inspect-pdfs`; these check
   source identity/geometry and report extraction limitations, not field
   semantics.
3. Use `/telangana-income-certificate-demo` for the fictional-only
   watermarked preview. Developer calibration and diagnostic tools are only
   available while running local Vite development (`/dev/readiness`,
   `/dev/telangana-demo`).
4. Compare the original, every red grid line and blue proposed box with a
   Telugu-reading reviewer. Verify that signatures/declaration stay
   untouched. Save reviewer findings outside source control until permissions
   and retention are agreed.
5. Do not create, label or distribute a completed government application
   until every applicable owner question and independent verification gate is
   closed.
