import type { InterfaceLanguage } from '../i18n'
import { normalizeIndianDigits, parseIncomeAmount } from './income-reconciliation'

const spokenNumbers: Readonly<Record<string, number>> = {
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
  'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'सात': 7, 'आठ': 8,
  'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16,
  'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'साठ': 60,
  'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'बानवे': 92, 'बानव': 92,
  'సున్నా': 0, 'శూన్యం': 0, 'ఒకటి': 1, 'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6,
  'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'పది': 10, 'పదకొండు': 11, 'పన్నెండు': 12, 'పదమూడు': 13,
  'పద్నాలుగు': 14, 'పదిహేను': 15, 'పదహారు': 16, 'పదిహేడు': 17, 'పద్దెనిమిది': 18, 'పంతొమ్మిది': 19, 'పందొమ్మిది': 19,
  'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50, 'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
}

const scales: Readonly<Record<string, 'hundred' | 'thousand' | 'lakh'>> = {
  hundred: 'hundred',
  thousand: 'thousand',
  lakh: 'lakh',
  lac: 'lakh',
  सौ: 'hundred',
  हजार: 'thousand',
  लाख: 'lakh',
  వంద: 'hundred',
  వందలు: 'hundred',
  వందల: 'hundred',
  వేలు: 'thousand',
  వేల: 'thousand',
  లక్ష: 'lakh',
  లక్షలు: 'lakh',
  లక్షల: 'lakh',
}

const digitValues: Readonly<Record<string, number>> = {
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'सात': 7, 'आठ': 8, 'नौ': 9,
  'సున్నా': 0, 'శూన్యం': 0, 'ఒకటి': 1, 'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఆరు': 6,
  'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9,
}

const currencySuffix = /(?:\s+(?:rupees?|rupee|inr|rs\.?|రూపాయలు|రూపాయి|రూపాయ|रुपये|रुपया|रुपए|only|మాత్రమే|केवल))+$/iu
const noIncomePhrases = new Set([
  'no income',
  'no earnings',
  'ఆదాయం లేదు',
  'ఆదాయము లేదు',
  'आय नहीं',
  'कोई आय नहीं',
])

export type SpokenAmountResult =
  | { status: 'numeric'; value: string }
  | { status: 'unsupported' }

export type IncomeWordsResult =
  | { status: 'numeric'; value: number }
  | { status: 'ambiguous' | 'unsupported' }

const supportedIncomeWordSuggestions: Readonly<Record<InterfaceLanguage, Readonly<Record<number, string>>>> = {
  'en-US': {
    0: 'Zero rupees',
    10000: 'Ten thousand rupees',
    50000: 'Fifty thousand rupees',
    80000: 'Eighty thousand rupees',
    100000: 'One lakh rupees',
    120000: 'One lakh twenty thousand rupees',
    250000: 'Two lakh fifty thousand rupees',
  },
  'hi-IN': {
    0: 'शून्य रुपये',
    10000: 'दस हजार रुपये',
    50000: 'पचास हजार रुपये',
    80000: 'अस्सी हजार रुपये',
    100000: 'एक लाख रुपये',
    120000: 'एक लाख बीस हजार रुपये',
    250000: 'दो लाख पचास हजार रुपये',
  },
  'te-IN': {
    0: 'సున్నా రూపాయలు',
    10000: 'పది వేల రూపాయలు',
    50000: 'యాభై వేల రూపాయలు',
    80000: 'ఎనభై వేల రూపాయలు',
    100000: 'ఒక లక్ష రూపాయలు',
    120000: 'ఒక లక్ష ఇరవై వేల రూపాయలు',
    250000: 'రెండు లక్షల యాభై వేల రూపాయలు',
  },
}

function stripCurrency(input: string): string {
  let cleaned = normalizeIndianDigits(input.normalize('NFKC').trim())
    .replace(/^(?:₹|INR\b|Rs\.?)\s*/iu, '')
    .replace(/[.!?؟]+$/u, '')
    .trim()
  while (currencySuffix.test(cleaned)) cleaned = cleaned.replace(currencySuffix, '').trim()
  return cleaned
}

function parseNumberPhrase(input: string): number | null {
  const normalized = normalizeIndianDigits(input.normalize('NFKC').toLocaleLowerCase()).trim()
  if (/(?:^|\s)[+−–—-](?:\s|$)/u.test(normalized)) return null
  const cleaned = normalized
    .replace(/(?<=\p{L})-(?=\p{L})/gu, ' ')
    .replace(/[,.،]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
  const rawTokens = cleaned.split(' ').filter(Boolean)
  const connectors = new Set(['and', 'మరియు'])
  if (rawTokens.some((token, index) => connectors.has(token)
    && (index === 0 || index === rawTokens.length - 1 || connectors.has(rawTokens[index - 1]!) || connectors.has(rawTokens[index + 1]!)))) {
    return null
  }
  const tokens = rawTokens.filter((token) => !connectors.has(token))
  if (!tokens.length || tokens.length > 12) return null
  if (tokens.length > 1 && tokens.some((token) => {
    const wordValue = spokenNumbers[token]
    return wordValue === 0 || /^\d+$/u.test(token) && Number(token) === 0
  })) return null

  let total = 0n
  let group = 0n
  let previousNumber: number | null = null
  let previousScale: 'hundred' | 'thousand' | 'lakh' | null = null
  let largestScale = 3

  for (const token of tokens) {
    const wordValue = spokenNumbers[token]
    const numericValue = /^\d{1,15}$/u.test(token) ? Number(token) : undefined
    const number = wordValue ?? numericValue
    if (number !== undefined) {
      if (!Number.isSafeInteger(number) || number < 0) return null
      if (number >= 20) {
        if (previousNumber !== null && group % 100n !== 0n) return null
        group += BigInt(number)
      } else {
        if (previousNumber !== null) {
          if (previousNumber < 20 || previousNumber % 10 !== 0 || number > 9) return null
        }
        group += BigInt(number)
      }
      if (group > 9999n) return null
      previousNumber = number
      previousScale = null
      continue
    }

    const scale = scales[token]
    if (!scale) return null
    if (group === 0n) return null
    if (scale === 'hundred') {
      if (previousScale === 'hundred' || group > 99n) return null
      group *= 100n
    } else {
      const rank = scale === 'lakh' ? 2 : 1
      if (rank >= largestScale) return null
      largestScale = rank
      total += group * (scale === 'lakh' ? 100000n : 1000n)
      group = 0n
    }
    previousNumber = null
    previousScale = scale
  }

  const amount = total + group
  if (amount > BigInt(Number.MAX_SAFE_INTEGER)) return null
  return Number(amount)
}

export function parseSpokenCardinalNumber(input: string): number | null {
  return parseNumberPhrase(input.replace(/[.!?؟]+$/u, ''))
}

export function spokenDigitValue(token: string): number | undefined {
  const normalized = normalizeIndianDigits(token.normalize('NFKC').toLocaleLowerCase().trim())
  if (/^\d$/u.test(normalized)) return Number(normalized)
  return digitValues[normalized]
}

function parseAmount(input: string): number | null {
  const cleaned = stripCurrency(input)
  const normalized = normalizeIndianDigits(cleaned)
  if (!normalized || /^[-−]/u.test(normalized) || /[+-]\s*\d/u.test(normalized)) return null
  if (noIncomePhrases.has(normalized.toLocaleLowerCase())) return 0

  const direct = parseIncomeAmount(normalized)
  if (direct.status === 'valid') return direct.amount

  if (/^\d(?:\s+\d){1,14}$/u.test(normalized)) {
    const joined = parseIncomeAmount(normalized.replace(/\s+/gu, ''))
    return joined.status === 'valid' ? joined.amount : null
  }
  if (/\d[,.]\d/u.test(normalized) || /\d\s+\d/u.test(normalized) && !/\b(?:lakh|lac|thousand|hundred)\b|వేలు|వేల|లక్ష|వంద|हजार|लाख|सौ/iu.test(normalized)) {
    return null
  }
  return parseNumberPhrase(normalized)
}

export function normalizeIncomeWords(input: string, _languages?: readonly InterfaceLanguage[]): IncomeWordsResult {
  const amount = parseAmount(input)
  return amount === null ? { status: 'unsupported' } : { status: 'numeric', value: amount }
}

export function suggestIncomeWords(amount: number, language: InterfaceLanguage): string | null {
  return supportedIncomeWordSuggestions[language][amount] ?? null
}

export function normalizeSpokenAmount(input: string, _language: InterfaceLanguage): SpokenAmountResult {
  const amount = parseAmount(input)
  return amount === null ? { status: 'unsupported' } : { status: 'numeric', value: String(amount) }
}

export function normalizePinCode(input: string): string | null {
  const cleaned = normalizeIndianDigits(input.normalize('NFKC').toLocaleLowerCase().trim())
    .replace(/[.!?؟]+$/u, '')
    .replace(/[,،]/gu, ' ')
    .trim()
  const numericDigits = cleaned.replace(/\s+/gu, '')
  if (/^\d{6}$/u.test(numericDigits) && /^\d(?:[\s,،]*\d){5}$/u.test(cleaned)) return numericDigits

  const tokens = cleaned.split(/\s+/u).filter(Boolean)
  if (tokens.length === 6) {
    const digits = tokens.map(spokenDigitValue)
    if (digits.every((digit) => digit !== undefined)) return digits.join('')
  }

  const amount = parseNumberPhrase(cleaned)
  if (amount !== null && amount >= 100000 && amount <= 999999) return String(amount)
  return null
}
