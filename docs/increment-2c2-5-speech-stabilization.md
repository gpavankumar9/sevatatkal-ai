# Increment 2C.2.5 — Final Speech Stabilization

## Owner-reported findings

1. Owner manual testing reported a spoken PIN such as “five lakh fifty-eight” (or its Telugu equivalent) appearing as `558` instead of `500058`. The application retains the recognition transcript separately from its normalized field value. Exact English/Telugu cardinal phrases are covered as `500058`; an actual transcript representing only `558` remains invalid rather than being guessed or padded. Invalid answers preserve the transcript and now show a localized retry prompt with a six-digit spoken example.
2. Owner manual testing reported unnatural pronunciation, inconsistent stress, and abrupt transitions in the 20 generated Telugu MP3 recordings. The owner identified these assets as unapproved. All 20 were removed from the public audio folder and no Telugu prompt config references a recording.

## Behavior and safety

- Native browser speech synthesis remains the first choice for Telugu. No English voice is substituted for Telugu.
- If no Telugu synthesis voice is available, the question remains visible with text entry and tap-to-speak recovery. Microsoft Edge is recommended for the hackathon Telugu demo; voice availability depends on the device and browser.
- The local audio adapter and playback controller remain reusable for a future owner-approved recording set, but the withdrawn MP3s are not shipped or selected.
- English and Hindi speech behavior is unchanged. PIN normalization preserves leading zeroes, accepts supported English and Telugu cardinal or digit-by-digit input, and rejects incomplete values without padding.
- This remains a fictional developer workflow. Government activation, AWS resources, and paid APIs are not introduced. The 21 pending Telangana PDF coordinate proposals are unchanged.

The prior file measurements and hashes remain in the [audio inventory](audio-recording-inventory.md) as historical identification only. They are not approval or a license to reuse the files.

## Validation results

| Command | Result |
|---|---|
| `npm run lint` | PASS; no findings |
| `npm run build` | PASS; existing large-chunk advisory remains |
| `npm test` | PASS; 118 tests across 16 files |
| `npm run test:e2e` | PASS; 57 browser tests |
| `npm run evaluate:ocr` | PASS; 3 evaluation tests |
| `npm run inspect-pdfs` | PASS; existing PDF font-parser warnings; source/mapping verification remains pending |
| `npm run test:telangana-local` | PASS; checksum, page count, geometry, rotation, and no-AcroForm-field checks |
| `git diff --check` | PASS |

Automated speech tests use mocked browser APIs; they do not establish device voice quality. Owner/manual review is still needed for a real Edge Telugu demonstration.
