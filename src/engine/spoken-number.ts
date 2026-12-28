import type { InterfaceLanguage } from '../i18n'
import { parseIncomeAmount } from './income-reconciliation'

const spokenNumbers: Readonly<Record<InterfaceLanguage, Readonly<Record<string, number>>>> = {
  'en-US': {
    zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
    eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
    eighty: 80, ninety: 90,
  },
  'hi-IN': {
    'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'सात': 7, 'आठ': 8,
    'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16,
    'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'साठ': 60,
    'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90,
  },
  'te-IN': {
    'సున్నా': 0, 'శూన్యం': 0, 'ఒకటి': 1, 'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6,
    'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10, 'పదకొండు': 11, 'పన్నెండు': 12, 'పదమూడు': 13,
    'పద్నాలుగు': 14, 'పదిహేను': 15, 'పదహారు': 16, 'పదిహేడు': 17, 'పద్దెనిమిది': 18, 'పంతొమ్మిది': 19,
    'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50, 'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
  },
}

export type SpokenAmountResult =
  | { status: 'numeric'; value: string }
  | { status: 'unsupported' }

export type IncomeWordsResult =
  | { status: 'numeric'; value: number }
  | { status: 'ambiguous' | 'unsupported' }

const scales: Readonly<Record<InterfaceLanguage, Readonly<Record<string, 'hundred' | 'thousand' | 'lakh'>>>> = {
  'en-US': { hundred: 'hundred', thousand: 'thousand', lakh: 'lakh', lac: 'lakh' },
  'hi-IN': { सौ: 'hundred', हजार: 'thousand', लाख: 'lakh' },
  'te-IN': { వంద: 'hundred', వందలు: 'hundred', వేలు: 'thousand', వేల: 'thousand', లక్ష: 'lakh', లక్షలు: 'lakh', లక్షల: 'lakh' },
}

function parseWordsForLanguage(input: string, language: InterfaceLanguage): number | null {
  let cleaned = input.normalize('NFKC').toLocaleLowerCase().trim()
  const suffix = /\s*(?:rupees?|inr|రూపాయలు|రూపాయి|रुपये|रुपया|रुपए|only|మాత్రమే|केवल)$/u
  while (suffix.test(cleaned)) cleaned = cleaned.replace(suffix, '').trim()
  const tokenText = cleaned.replace(/[,.]/gu, ' ')
    .replace(/-/gu, ' ')
    .trim()
  const tokens = tokenText.split(/\s+/u).filter((token) => token && token !== 'and')
  if (!tokens.length || tokens.length > 12) return null

  let total = 0n
  let group = 0n
  let previousNumber: number | null = null
  let previousScale: 'hundred' | 'thousand' | 'lakh' | null = null
  let largestScale = 3
  for (const token of tokens) {
    const number = spokenNumbers[language][token]
    if (number !== undefined) {
      if (number >= 20) {
        if (previousNumber !== null && group % 100n !== 0n) return null
        group += BigInt(number)
      } else {
        if (previousNumber !== null) {
          if (previousNumber < 20 || previousNumber % 10 !== 0 || number > 9) return null
        }
        group += BigInt(number)
      }
      if (group > 999n) return null
      previousNumber = number
      previousScale = null
      continue
    }

    const scale = scales[language][token]
    if (!scale) return null
    if (scale === 'hundred') {
      if (previousScale === 'hundred' || group > 9n) return null
      group = (group || 1n) * 100n
    } else {
      const rank = scale === 'lakh' ? 2 : 1
      if (rank >= largestScale) return null
      largestScale = rank
      total += (group || 1n) * (scale === 'lakh' ? 100000n : 1000n)
      group = 0n
    }
    previousNumber = null
    previousScale = scale
  }

  const amount = total + group
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) return null
  return Number(amount)
}

export function normalizeIncomeWords(input: string, languages?: readonly InterfaceLanguage[]): IncomeWordsResult {
  const digits = parseIncomeAmount(input)
  if (digits.status === 'valid') return { status: 'numeric', value: digits.amount }
  const selectedLanguages = languages ?? Object.keys(spokenNumbers) as InterfaceLanguage[]
  const values = [...new Set(selectedLanguages
    .map((language) => parseWordsForLanguage(input, language))
    .filter((amount): amount is number => amount !== null))]
  if (values.length === 1) return { status: 'numeric', value: values[0] }
  if (values.length > 1) return { status: 'ambiguous' }
  return { status: 'unsupported' }
}

export function normalizeSpokenAmount(input: string, language: InterfaceLanguage): SpokenAmountResult {
  const parsedDigits = parseIncomeAmount(input)
  if (parsedDigits.status === 'valid') return { status: 'numeric', value: String(parsedDigits.amount) }

  const parsedWords = parseWordsForLanguage(input, language)
  if (parsedWords !== null) return { status: 'numeric', value: String(parsedWords) }

  const normalized = input.normalize('NFKC').toLocaleLowerCase().trim()
    .replace(/(?:rupees?|inr|रुपये|रुपया|रुपए|రూపాయలు|రూపాయి)$/u, '')
    .trim()
  const tokens = normalized.split(/\s+/u).filter(Boolean)
  const dictionary = spokenNumbers[language]
  if (!tokens.length || tokens.length > 2 || tokens.some((token) => !Object.hasOwn(dictionary, token))) {
    return { status: 'unsupported' }
  }
  const values = tokens.map((token) => dictionary[token])
  if (values.length === 1) return { status: 'numeric', value: String(values[0]) }
  if (language === 'en-US' && values[0] !== undefined && values[0] >= 20 && values[0] % 10 === 0 && values[1] !== undefined && values[1] > 0 && values[1] < 10) {
    return { status: 'numeric', value: String(values[0] + values[1]) }
  }
  return { status: 'unsupported' }
}
