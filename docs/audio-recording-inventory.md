# Local conversation audio inventory

## Status

No local conversation recordings are currently supplied. There is no `public/audio/` asset directory, and the application must not describe a recording as available until the corresponding owner-provided or explicitly licensed file is present and verified. Do not add silent placeholders or download recordings from unofficial Microsoft or Google voice endpoints.

The browser speech adapter remains the primary playback method. A matching local recording is attempted only after browser synthesis reports that the requested-language voice is unavailable or playback fails after its bounded retry. If neither source can play, the question remains visible and text entry and tap-to-speak remain available.

## Folder and file convention

Use one file per stable question ID and language:

```text
public/audio/<language>/<question-id>.<extension>
```

Supported extensions are `.mp3`, `.m4a`, `.ogg`, `.wav`, and `.webm`. The template's `conversation.audio` entry must use a relative same-origin path such as `audio/te-IN/q-date-of-birth.mp3`; the runtime rejects external origins, mismatched language folders, and filenames that do not match the stable question ID. Audio elements use `preload="none"` and are created only when playback is requested.

## Telugu recordings to supply first

These are the current Telangana fictional diagnostic journey's conversational question IDs. Provide a natural Telugu recording for each applicable question. Questions shown conditionally only need to be recorded if the corresponding branch is retained in the journey.

| Stable question ID | Prompt |
| --- | --- |
| `q-gender` | Gender |
| `q-date-of-birth` | Date of birth |
| `q-locality-landmark` | Locality or nearby landmark |
| `q-district` | District |
| `q-pin-code` | PIN code |
| `q-opening-blank-1` | First opening blank; role is unverified and the prompt must preserve its skip option |
| `q-opening-blank-2` | Second opening blank; role is unverified and the prompt must preserve its skip option |
| `q-mandal` | Mandal |
| `q-ward-village` | Ward or village |
| `q-house-number` | House number |
| `q-ration-card-number` | Ration card number |
| `q-annual-income-figures` | Annual income in figures |
| `q-annual-income-words` | Annual income in words |
| `q-certificate-purpose` | Purpose of certificate |
| `q-land-building-income` | Income from land or buildings |
| `q-business-income-present` | Whether the person received business income |
| `q-business-description` | Business description; conditional |
| `q-business-income` | Business income amount; conditional |
| `q-salary-income` | Combined salary income |
| `q-daily-wage-income-present` | Whether the person received daily-wage income |
| `q-daily-wage-description` | Daily-wage work description; conditional |
| `q-daily-wage-income` | Daily-wage income amount; conditional |
| `q-other-income` | Income from other sources |
| `q-other-income-description` | Other-income source description; conditional |

Expected filenames follow the stable IDs, for example `public/audio/te-IN/q-date-of-birth.mp3`. Telangana's government-form workflow remains pending verification; these files would support only the fictional diagnostic journey and must not imply that the government form has been verified.

## Shared clarification and session prompts

Also prepare and owner-review Telugu recordings for these reusable prompt IDs:

| Stable prompt ID | Intended use |
| --- | --- |
| `clarify-date` | Ask for the date again with day, month, and year spoken distinctly |
| `clarify-pin` | Ask for six PIN digits, with a pause between digits |
| `clarify-income-amount` | Ask the speaker to repeat an unclear rupee amount without suggesting a guessed value |
| `review-instructions` | Explain how to review, correct, or skip answers |
| `completion-instructions` | Explain that the prototype preparation is complete, not submitted |

These are inventory items only; the conversation UI does not currently request these additional prompt IDs through `conversation.audio`.

## Language expansion

The playback adapter accepts the same stable IDs for any `InterfaceLanguage`. Do not add Hindi or English recordings to this Telangana inventory until that journey's language coverage and localized scripts are approved. For another verified-language template, record a separate locale-specific asset at `public/audio/<language>/<question-id>.<extension>` and configure it only for that language.

## Asset review manifest

For every submitted recording, record the exact filename, byte size, duration, language, speaker/recordist consent, license or written permission, source, and review status. Keep this manifest with the owner-approved assets; do not mark any asset as verified until its actual file and rights have been checked.

| Asset set | Files supplied | Total size | Rights evidence | Playback verification |
| --- | ---: | ---: | --- | --- |
| Telugu conversational questions | 0 | Not applicable | Pending | Pending |
| Telugu clarification/session prompts | 0 | Not applicable | Pending | Pending |
| Hindi or English expansions | 0 | Not applicable | Pending localization and rights review | Pending |

## Manual verification after assets are supplied

1. Check that each file's script matches the localized prompt and stable ID.
2. Verify language, clarity, pronunciation, volume, and duration with a Telugu-speaking reviewer.
3. Confirm that voice synthesis is attempted first and local audio starts only for the matching language.
4. Confirm that speech recognition stays inactive until the recording ends.
5. Pause, repeat, reset, change language, and navigate away during playback; no stale recording may advance the session.
6. Confirm the selected file plays on supported target browsers and that missing or unsupported files leave text and tap-to-speak usable.
7. Record the measured individual and aggregate byte sizes and retain the license/consent evidence before distribution.

No real-device audio verification has been performed because no recordings have been supplied.
