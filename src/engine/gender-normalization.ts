import type { InterfaceLanguage } from '../i18n'

export const supportedGenderChoices = ['Woman', 'Man'] as const

export const genderChoiceLabels: Readonly<Record<(typeof supportedGenderChoices)[number], Partial<Record<InterfaceLanguage, string>>>> = {
  Woman: { 'en-US': 'Woman', 'te-IN': 'మహిళ', 'hi-IN': 'महिला' },
  Man: { 'en-US': 'Man', 'te-IN': 'పురుషుడు', 'hi-IN': 'पुरुष' },
}

const aliases: Readonly<Record<(typeof supportedGenderChoices)[number], readonly string[]>> = {
  Woman: [
    'woman', 'women', 'female', 'females', 'lady', 'ladies', 'i am a woman', "i'm a woman", 'i am female',
    'మహిళ', 'మహిళలు', 'మహిళల', 'మహిళా', 'మహిళను', 'స్త్రీ', 'స్త్రీలు', 'స్త్రీల', 'స్త్రీని', 'ఆడవారు', 'ఆడవాళ్లు',
    'నేను మహిళను', 'నేను స్త్రీని', 'నేను ఆడదాన్ని',
    'महिला', 'महिलाएँ', 'महिलाएं', 'महिलाओं', 'स्त्री', 'स्त्रियाँ', 'स्त्रियां', 'स्त्रियों',
    'औरत', 'औरतें', 'औरतों', 'नारी', 'नारियाँ', 'नारियां', 'मैं महिला हूँ', 'मैं महिला हूं',
    'मैं स्त्री हूँ', 'मैं स्त्री हूं', 'मैं औरत हूँ', 'मैं औरत हूं',
  ],
  Man: [
    'man', 'men', 'male', 'males', 'gentleman', 'gentlemen', 'i am a man', "i'm a man", 'i am male',
    'పురుష', 'పురుషుడు', 'పురుషులు', 'పురుషుల', 'పురుషుడిని', 'మగ', 'మగవారు', 'మగవాళ్లు', 'మగవాడిని',
    'నేను పురుషుడిని', 'నేను మగవాడిని',
    'पुरुष', 'पुरुषों', 'आदमी', 'आदमियों', 'मर्द', 'मर्दों', 'मैं पुरुष हूँ', 'मैं पुरुष हूं',
    'मैं आदमी हूँ', 'मैं आदमी हूं', 'मैं मर्द हूँ', 'मैं मर्द हूं',
  ],
}

function comparableGender(value: string): string {
  return value.normalize('NFKC')
    .toLocaleLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/gu, '')
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

const normalizedAliases = new Map<string, (typeof supportedGenderChoices)[number]>()
for (const choice of supportedGenderChoices) {
  normalizedAliases.set(comparableGender(choice), choice)
  for (const alias of aliases[choice]) normalizedAliases.set(comparableGender(alias), choice)
}

export function normalizeGenderChoice(value: string): (typeof supportedGenderChoices)[number] | null {
  return normalizedAliases.get(comparableGender(value)) ?? null
}
