import type { InterfaceLanguage } from '../i18n'
import { normalizeIndianDigits, parseIncomeAmount } from './income-reconciliation'

const spokenNumbers: Readonly<Record<string, number>> = {
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17,
  eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70,
  eighty: 80, ninety: 90,
  'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8,
  'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16,
  'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'तीस': 30, 'चालीस': 40, 'पचास': 50, 'साठ': 60,
  'इक्कीस': 21, 'बाईस': 22, 'तेईस': 23, 'चौबीस': 24, 'पच्चीस': 25, 'छब्बीस': 26, 'सत्ताईस': 27,
  'अट्ठाईस': 28, 'अट्ठाइस': 28, 'उनतीस': 29, 'इकतीस': 31, 'बत्तीस': 32, 'तैंतीस': 33, 'चौंतीस': 34,
  'पैंतीस': 35, 'छत्तीस': 36, 'सैंतीस': 37, 'अड़तीस': 38, 'उनतालीस': 39, 'इकतालीस': 41, 'बयालीस': 42,
  'तैंतालीस': 43, 'चवालीस': 44, 'पैंतालीस': 45, 'छियालीस': 46, 'सैंतालीस': 47, 'अड़तालीस': 48,
  'उनचास': 49, 'इक्यावन': 51, 'बावन': 52, 'तिरपन': 53, 'चौवन': 54, 'पचपन': 55, 'छप्पन': 56,
  'सत्तावन': 57, 'अट्ठावन': 58, 'अठावन': 58, 'उनसठ': 59, 'इकसठ': 61, 'बासठ': 62, 'तिरसठ': 63,
  'चौंसठ': 64, 'पैंसठ': 65, 'छियासठ': 66, 'सड़सठ': 67, 'अड़सठ': 68, 'उनहत्तर': 69, 'इकहत्तर': 71,
  'बहत्तर': 72, 'तिहत्तर': 73, 'चौहत्तर': 74, 'पचहत्तर': 75, 'छिहत्तर': 76, 'सतहत्तर': 77,
  'अठहत्तर': 78, 'उन्नासी': 79, 'इक्यासी': 81, 'बयासी': 82, 'तिरासी': 83, 'चौरासी': 84, 'पचासी': 85,
  'छियासी': 86, 'सत्तासी': 87, 'अठासी': 88, 'नवासी': 89, 'इक्यानवे': 91, 'तिरानवे': 93, 'चौरानवे': 94,
  'पचानवे': 95, 'छियानवे': 96, 'सत्तानवे': 97, 'अट्ठानवे': 98, 'निन्यानवे': 99,
  'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'बानवे': 92, 'बानव': 92,
  'సున్నా': 0, 'సున్న': 0, 'జీరో': 0, 'శూన్యం': 0, 'ఒకటి': 1, 'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఫైవ్': 5, 'ఆరు': 6,
  'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'వన్': 1, 'టూ': 2, 'త్రీ': 3, 'ఫోర్': 4, 'సిక్స్': 6, 'సెవెన్': 7, 'ఎయిట్': 8, 'నైన్': 9, 'పది': 10, 'పదకొండు': 11, 'పన్నెండు': 12, 'పదమూడు': 13,
  'పద్నాలుగు': 14, 'పదిహేను': 15, 'పదహారు': 16, 'పదిహేడు': 17, 'పద్దెనిమిది': 18, 'పంతొమ్మిది': 19, 'పందొమ్మిది': 19,
  'ఇరవై': 20, 'ముప్పై': 30, 'నలభై': 40, 'యాభై': 50, 'ఏభై': 50, 'యాభయి': 50, 'అరవై': 60, 'డెబ్బై': 70, 'ఎనభై': 80, 'తొంభై': 90,
}

const scales: Readonly<Record<string, 'hundred' | 'thousand' | 'lakh' | 'crore'>> = {
  hundred: 'hundred',
  thousand: 'thousand',
  lakh: 'lakh',
  lakhs: 'lakh',
  lac: 'lakh',
  lacs: 'lakh',
  లాక్: 'lakh',
  లాక్స్: 'lakh',
  crore: 'crore',
  crores: 'crore',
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
  వెయ్యి: 'thousand',
  కోటి: 'crore',
  కోట్లు: 'crore',
  కోట్ల: 'crore',
}

const digitValues: Readonly<Record<string, number>> = {
  zero: 0, oh: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9,
  'సున్నా': 0, 'సున్న': 0, 'జీరో': 0, 'శూన్యం': 0, 'ఒకటి': 1, 'ఒక': 1, 'రెండు': 2, 'మూడు': 3, 'నాలుగు': 4, 'ఐదు': 5, 'ఫైవ్': 5, 'ఆరు': 6,
  'ఏడు': 7, 'ఎనిమిది': 8, 'తొమ్మిది': 9, 'వన్': 1, 'టూ': 2, 'త్రీ': 3, 'ఫోర్': 4, 'సిక్స్': 6, 'సెవెన్': 7, 'ఎయిట్': 8, 'నైన్': 9,
}

const additionalPinDigitZeroes = [
  0x0660, 0x06f0, 0x09e6, 0x0a66, 0x0ae6, 0x0b66, 0x0be6, 0x0ce6, 0x0d66, 0x0de6,
] as const

function normalizePinDigits(input: string): string {
  const normalized = normalizeIndianDigits(input.normalize('NFKC'))
  return Array.from(normalized, (character) => {
    const codePoint = character.codePointAt(0)
    if (codePoint === undefined) return character
    const zero = additionalPinDigitZeroes.find((candidate) => codePoint >= candidate && codePoint <= candidate + 9)
    return zero === undefined ? character : String(codePoint - zero)
  }).join('')
}

const currencySuffix = /(?:\s*₹|\s+(?:rupees?|inr|rs\.?|రూపాయలు|రూపాయల|రూపాయి|రూపాయ|रुपये|रुपयों|रुपया|रुपए|रुपएँ|only|మాత్రమే|కేవలం|केवल))+$/iu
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

const teluguSmallNumbers = [
  'సున్నా', 'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు', 'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది',
  'పది', 'పదకొండు', 'పన్నెండు', 'పదమూడు', 'పద్నాలుగు', 'పదిహేను', 'పదహారు', 'పదిహేడు', 'పద్దెనిమిది', 'పంతొమ్మిది',
]
const teluguTens = ['', '', 'ఇరవై', 'ముప్పై', 'నలభై', 'యాభై', 'అరవై', 'డెబ్బై', 'ఎనభై', 'తొంభై']

function teluguUnderHundred(value: number): string {
  if (value < 20) return teluguSmallNumbers[value]!
  const tens = Math.floor(value / 10)
  const remainder = value % 10
  return remainder ? `${teluguTens[tens]} ${teluguSmallNumbers[remainder]}` : teluguTens[tens]!
}

function teluguUnderThousand(value: number): string {
  const hundreds = Math.floor(value / 100)
  const remainder = value % 100
  const parts: string[] = []
  if (hundreds) parts.push(hundreds === 1 ? 'వంద' : `${teluguUnderHundred(hundreds)} వందల`)
  if (remainder) parts.push(teluguUnderHundred(remainder))
  return parts.join(' ')
}

function teluguIndianGroup(value: number, singular: string, plural: string): string {
  return value === 1 ? `ఒక ${singular}` : `${teluguUnderThousand(value)} ${plural}`
}

function suggestTeluguIncomeWords(amount: number): string | null {
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 999_999_999) return null
  if (amount === 0) return 'సున్నా రూపాయలు'

  let remainder = amount
  const parts: string[] = []
  const crore = Math.floor(remainder / 10_000_000)
  if (crore) {
    parts.push(teluguIndianGroup(crore, 'కోటి', 'కోట్ల'))
    remainder %= 10_000_000
  }
  const lakh = Math.floor(remainder / 100_000)
  if (lakh) {
    parts.push(teluguIndianGroup(lakh, 'లక్ష', 'లక్షల'))
    remainder %= 100_000
  }
  const thousand = Math.floor(remainder / 1_000)
  if (thousand) {
    parts.push(teluguIndianGroup(thousand, 'వెయ్యి', 'వేల'))
    remainder %= 1_000
  }
  if (remainder) parts.push(teluguUnderThousand(remainder))
  return `${parts.join(' ')} రూపాయలు`
}

function stripCurrency(input: string): string {
  let cleaned = normalizeIndianDigits(input.normalize('NFKC').trim())
    .replace(/^(?:₹|INR\b|Rs\.?)\s*/iu, '')
    .replace(/[.!?؟।॥]+$/u, '')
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
  const connectors = new Set(['and', 'और', 'మరియు'])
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
  let previousScale: 'hundred' | 'thousand' | 'lakh' | 'crore' | null = null
  let largestScale = 4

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
      const rank = scale === 'crore' ? 3 : scale === 'lakh' ? 2 : 1
      if (rank >= largestScale) return null
      largestScale = rank
      total += group * (scale === 'crore' ? 10000000n : scale === 'lakh' ? 100000n : 1000n)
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
  const normalized = normalizePinDigits(token).toLocaleLowerCase().trim()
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
  if (language === 'te-IN') return suggestTeluguIncomeWords(amount)
  return supportedIncomeWordSuggestions[language][amount] ?? null
}

export function normalizeSpokenAmount(input: string, _language: InterfaceLanguage): SpokenAmountResult {
  const amount = parseAmount(input)
  return amount === null ? { status: 'unsupported' } : { status: 'numeric', value: String(amount) }
}

export type PinCodeNormalization =
  | { status: 'valid'; value: string }
  | { status: 'ambiguous' | 'invalid' }

/** Explicit digit groups only; never infer digits from a malformed grouped number. */
export function explicitIdentifierDigits(input: string): string | null {
  const raw = normalizePinDigits(input).toLocaleLowerCase().trim().replace(/[.!?؟]+$/u, '')
  if (/[,،]/u.test(raw) && !/^\d(?:\s*[,،]\s*\d)+$/u.test(raw)) return null
  const cleaned = raw.replace(/[,،]/gu, ' ').trim()
  const tokens = cleaned.split(/\s+/u).filter(Boolean)
  // Speech engines often alternate written digits, digit groups and number words.
  // Expand only explicit digit counts. Never infer a missing zero from a short PIN.
  const repeatCounts: Readonly<Record<string, number>> = {
    double: 2, triple: 3, 'డబుల్': 2, 'ట్రిపుల్': 3, 'डबल': 2, 'ट्रिपल': 3,
  }
  const pluralDigits: Readonly<Record<string, number>> = {
    zeros: 0, zeroes: 0, ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6, sevens: 7, eights: 8, nines: 9,
    'సున్నాలు': 0, 'జీరోలు': 0, 'శూన్యాలు': 0, 'ఒకట్లు': 1, 'రెండులు': 2, 'మూడులు': 3, 'నాలుగులు': 4,
    'ఐదులు': 5, 'ఆరులు': 6, 'ఏడులు': 7, 'ఎనిమిదులు': 8, 'తొమ్మిదులు': 9,
  }
  const parts: string[] = []
  let digitSequence = tokens.length > 0
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index]!
    const following = tokens[index + 1]
    const repeatedDigit = following ? pluralDigits[following] ?? (/^\d['’]?s$/u.test(following) ? Number(following[0]) : undefined) : undefined
    const explicitCount = repeatedDigit !== undefined ? spokenDigitValue(token) : undefined
    if (explicitCount !== undefined && explicitCount >= 2 && explicitCount <= 9) {
      parts.push(String(repeatedDigit).repeat(explicitCount))
      index++
      continue
    }
    const repeat = repeatCounts[token]
    if (repeat !== undefined) {
      const digit = spokenDigitValue(tokens[++index] ?? '')
      if (digit === undefined) { digitSequence = false; break }
      parts.push(String(digit).repeat(repeat))
    } else if (/^\d{1,12}$/u.test(token)) {
      parts.push(token)
    } else {
      const digit = spokenDigitValue(token)
      if (digit === undefined) { digitSequence = false; break }
      parts.push(String(digit))
    }
  }
  return digitSequence ? parts.join('') : null

}

export function normalizePinCodeResult(input: string): PinCodeNormalization {
  const raw = normalizePinDigits(input).toLocaleLowerCase().trim()
  const cleaned = raw
    .replace(/[.!?؟]+$/u, '')
    .replace(/[,،]/gu, ' ')
    .trim()
  const numericDigits = cleaned.replace(/[\s,،]/gu, '')
  if (/^\d{6}$/u.test(numericDigits) && /^[\d\s,،]+$/u.test(cleaned)) return { status: 'valid', value: numericDigits }

  const sequence = explicitIdentifierDigits(input)
  if (sequence !== null) return sequence.length === 6 ? { status: 'valid', value: sequence } : { status: 'invalid' }

  const amount = parseNumberPhrase(cleaned)
  if (amount !== null && amount >= 100000 && amount <= 999999) return { status: 'valid', value: String(amount) }
  return { status: 'invalid' }
}

export function normalizePinCode(input: string): string | null {
  const result = normalizePinCodeResult(input)
  return result.status === 'valid' ? result.value : null
}

/** New Telangana sample cards have twelve digits. Preserve explicit legacy alphanumeric typed IDs. */
export function normalizeRationCardIdentifier(input: string): string | null {
  const digits = explicitIdentifierDigits(input)
  if (digits !== null) return digits.length === 12 ? digits : null
  const typed = normalizeIndianDigits(input.trim())
  return /^[A-Z]{2,}[A-Z0-9-]*[0-9]$/iu.test(typed) ? typed : null
}
