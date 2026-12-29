# Local conversation audio inventory

## Status

The owner reported that the 20 generated Telugu MP3 files had unnatural pronunciation, inconsistent stress, and abrupt transitions, and that they are unapproved. They have been removed from `public/audio/te-IN/` and are not configured for any question. The native browser Telugu voice is preferred; if it is unavailable, the question remains visible with text entry and tap-to-speak. The reusable local-audio fallback adapter remains available for future owner-approved assets.

Do not restore these withdrawn files or add silent placeholders. Do not download recordings from unofficial Microsoft or Google voice endpoints.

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

No Telugu local recordings are currently configured. All Telugu prompts use browser synthesis when an exact Telugu voice is available; if not, the question stays visible with text entry and tap-to-speak available.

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

Before enabling any future recording, record the exact filename, byte size, duration, language, speaker/recordist consent, license or written permission, source, and review status. Do not mark an asset as approved until its actual file, content, and rights have been checked.

| Asset set | Files retained in public assets | Historical total size | Rights evidence | Status |
|---|---:|---:|---|---|
| Telugu conversational questions | 0 (20 withdrawn) | 841,456 bytes | Owner reports the generated assets are unapproved; no speaker/recordist consent, license, or source record supplied | Withdrawn and removed from public assets |
| Telugu clarification/session prompts | 0 | Not applicable | Not supplied | Not applicable |
| Hindi or English expansions | 0 | Not applicable | Pending localization and rights review | Not applicable |

The per-file measurements below are a historical inventory recorded before removal. Durations are estimates from MPEG audio frame headers, not listening-time measurements. SHA-256 values identify the withdrawn files. Owner manual testing reported the quality issues above; no independent Telugu-language review or separate license/consent evidence is recorded.

| Filename | Bytes | Estimated duration | SHA-256 |
|---|---:|---:|---|
| `q-annual-income-words.mp3` | 51,116 | 6.384 s | `a95323a256c6fdaff4df8ff8192825eb16f1fdb4f7e0d2157db7e0b3a2fbb819` |
| `q-business-description.mp3` | 19,436 | 2.424 s | `6cf62cd5fdafe1a90656840c8bd968fb83a8769a5cc6de904dbb04c64e63551c` |
| `q-business-income-present.mp3` | 51,500 | 6.432 s | `a9b8d399a1fa151f155fa1cc903b12570a845db7f52a493e59f81431d2fe4a29` |
| `q-business-income.mp3` | 42,668 | 5.328 s | `2b5dab632ad3ad875d31b3f1f90955c45cdf67b197f022e9d42e8d9d6d74800a` |
| `q-certificate-purpose.mp3` | 34,028 | 4.248 s | `282bdcfb0c289fa0e05c5b17980c08a375764e1c499e5fdc32dc44e111859823` |
| `q-daily-wage-description.mp3` | 25,580 | 3.192 s | `0d9fe09af183284c6ae38c276d3ccc9e2ee39012fb558ad340e4ae6a55abdd45` |
| `q-daily-wage-income-present.mp3` | 55,340 | 6.912 s | `c4f36ebede7e5a8f0794dfe0d899631b7f91ccbf0fd42c466f0f99707f0fe3e3` |
| `q-daily-wage-income.mp3` | 48,428 | 6.048 s | `80094ceb39b56c2e7601c5798f4e162a93825294d50dbddfe5f93f113c92ac2c` |
| `q-date-of-birth.mp3` | 97,772 | 12.216 s | `8837a6ea4298f386bcf5cd39bee063d33d58c438be20cf93fae2abd5a61b1f8c` |
| `q-district.mp3` | 17,324 | 2.160 s | `04405ae3a2e4bd627bea6df52e86f28cb966c944cfc88a6ae063b884933bc74d` |
| `q-gender.mp3` | 13,676 | 1.704 s | `3e75fe3c78fe5f807d726254fa59cf4f6ef97bc1951a5e4988a751d7fc810b91` |
| `q-land-building-income.mp3` | 45,932 | 5.736 s | `55ec9534ed4c67fd33fda84c8c3d4235093c169c30969bcda68d68510b95286b` |
| `q-locality-landmark.mp3` | 41,516 | 5.184 s | `7a1cf6d78eddd0c6597241b20a20ec4bc320e331f4fed6e6788f3d9f6b43bb97` |
| `q-mandal.mp3` | 20,972 | 2.616 s | `c4882be01cebfae9f70cc72aaa17757c17b82b4bb7ad4fc870442cb25b35a8f5` |
| `q-opening-blank-1.mp3` | 74,348 | 9.288 s | `79b74d29e51e2140647e1ae29c13238624646c78e059d369ee60dcfb9b368c88` |
| `q-opening-blank-2.mp3` | 74,156 | 9.264 s | `cc7204a9dc5f85f5bfd7bf5d6e6aa8252fabae4a80ccac0db5b86d6a79877bde` |
| `q-other-income-description.mp3` | 32,300 | 4.032 s | `4e0be58009503b1ef2111aed62f6c442b3ea06834dc70c3d32a17555369d22d9` |
| `q-other-income.mp3` | 44,012 | 5.496 s | `c85064ae9ff480840c2d78fbaa53d24b6529af0e3e478e249a2b5723edd456f5` |
| `q-pin-code.mp3` | 11,948 | 1.488 s | `9ad148f10f3ab0235c4cf6484fbe4cfcda000fc928af2d3891b427298456199a` |
| `q-salary-income.mp3` | 39,404 | 4.920 s | `c16388e9d7e14c906156e50b50159a5b9cfc699f4cbb9d282c36c2c2c1f2d232` |
| **Total** | **841,456** | **105.072 s** | **20 files** |

## Manual verification before future assets are enabled

1. Obtain owner approval and speaker/recordist consent or licensing, and record the source.
2. Check that each file's script matches the localized prompt and stable ID.
3. Verify language, clarity, pronunciation, stress, transitions, volume, and duration with a Telugu-speaking reviewer.
4. Confirm that native browser synthesis is preferred and local audio starts only for the matching language.
5. Confirm that speech recognition stays inactive until playback ends.
6. Pause, repeat, reset, change language, and navigate away during playback; no stale recording may advance the session.
7. Confirm the selected file plays on supported target browsers and that missing or unsupported files leave text and tap-to-speak usable.
8. Record the measured individual and aggregate byte sizes and retain license/consent evidence before distribution.

No replacement recordings have been supplied. Microsoft Edge is recommended for the hackathon Telugu demo because the available native voice depends on the device and browser.
