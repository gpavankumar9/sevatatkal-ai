import { normalizeIndianDigits } from './income-reconciliation'
import { parseSpokenCardinalNumber } from './spoken-number'

export type RegionalDateFormat = 'DMY' | 'MDY'

export type DateNormalizationResult =
  | { status: 'valid'; iso: string }
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'ambiguous' }

const monthNumbers: Readonly<Record<string, number>> = {
  january: 1, jan: 1, 'जनवरी': 1, 'జనవరి': 1,
  february: 2, feb: 2, 'फरवरी': 2, 'फ़रवरी': 2, 'ఫిబ్రవరి': 2,
  march: 3, mar: 3, 'मार्च': 3, 'మార్చి': 3,
  april: 4, apr: 4, 'अप्रैल': 4, 'ఏప్రిల్': 4,
  may: 5, 'मई': 5, 'మే': 5,
  june: 6, jun: 6, 'जून': 6, 'జూన్': 6,
  july: 7, jul: 7, 'जुलाई': 7, 'జూలై': 7,
  august: 8, aug: 8, 'अगस्त': 8, 'ఆగస్టు': 8,
  september: 9, sep: 9, sept: 9, 'सितंबर': 9, 'సెప్టెంబర్': 9,
  october: 10, oct: 10, 'अक्टूबर': 10, 'అక్టోబర్': 10,
  november: 11, nov: 11, 'नवंबर': 11, 'నవంబర్': 11,
  december: 12, dec: 12, 'दिसंबर': 12, 'డిసెంబర్': 12,
}

const englishDateOrdinals: Readonly<Record<string, number>> = {
  first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10,
  eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17,
  eighteenth: 18, nineteenth: 19, twentieth: 20, 'twenty-first': 21, 'twenty-second': 22, 'twenty-third': 23,
  'twenty-fourth': 24, 'twenty-fifth': 25, 'twenty-sixth': 26, 'twenty-seventh': 27, 'twenty-eighth': 28,
  'twenty-ninth': 29, thirtieth: 30, 'thirty-first': 31,
}

function validParts(day: number, month: number, year: number): string | null {
  if (!Number.isInteger(year) || year < 1 || year > 9999
    || !Number.isInteger(month) || month < 1 || month > 12
    || !Number.isInteger(day) || day < 1 || day > 31) return null
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function parseYearWords(input: string): number | null {
  const normalized = normalizeIndianDigits(input.normalize('NFKC').toLocaleLowerCase().trim())
  const direct = /^\d{4}$/u.test(normalized) ? Number(normalized) : parseSpokenCardinalNumber(normalized)
  if (direct !== null) return direct
  const words = normalized.split(/\s+/u)
  if (words.length < 2 || words.length > 4) return null
  return parseSpokenCardinalNumber(`${words[0]} hundred ${words.slice(1).join(' ')}`)
}

function parseCalendarNumber(input: string): number | null {
  const ordinal = input.toLocaleLowerCase().replace(/[,،]$/u, '')
  if (englishDateOrdinals[ordinal] !== undefined) return englishDateOrdinals[ordinal]!
  const numericOrdinal = ordinal.match(/^(\d{1,2})(?:st|nd|rd|th)$/u)
  if (numericOrdinal) return Number(numericOrdinal[1])
  if (/^\d{1,4}$/u.test(input)) return Number(input)
  return parseSpokenCardinalNumber(input)
}

export function normalizeDateInput(input: string, format: RegionalDateFormat): DateNormalizationResult {
  const normalized = normalizeIndianDigits(input.normalize('NFKC').trim())
    .replace(/[.!?؟]+$/u, '')
    .trim()
  if (!normalized) return { status: 'missing' }

  const iso = normalized.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/u)
  if (iso) {
    const result = validParts(Number(iso[3]), Number(iso[2]), Number(iso[1]))
    return result ? { status: 'valid', iso: result } : { status: 'invalid' }
  }

  const numeric = normalized.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/u)
  if (numeric) {
    const first = Number(numeric[1])
    const second = Number(numeric[2])
    const day = format === 'DMY' ? first : second
    const month = format === 'DMY' ? second : first
    const result = validParts(day, month, Number(numeric[3]))
    return result ? { status: 'valid', iso: result } : { status: 'invalid' }
  }

  const tokens = normalized.toLocaleLowerCase().split(/\s+/u)
  const monthIndex = tokens.findIndex((token) => Object.hasOwn(monthNumbers, token.replace(/[,:،]/gu, '')))
  if (monthIndex < 0) return { status: 'invalid' }
  const month = monthNumbers[tokens[monthIndex]!.replace(/[,:،]/gu, '')]
  const before = tokens.slice(0, monthIndex).filter((token) => token !== ',' && token !== '،')
  const after = tokens.slice(monthIndex + 1).filter((token) => token !== 'నెల' && token !== 'माह')
  let dayText: string
  let yearText: string
  if (before.length) {
    dayText = before.join(' ')
    yearText = after.join(' ')
  } else {
    const commaIndex = after.findIndex((token) => token === ',' || token === '،' || token.endsWith(',') || token.endsWith('،'))
    if (commaIndex >= 0) {
      dayText = after.slice(0, commaIndex + 1).join(' ').replace(/[,،]/gu, '').trim()
      yearText = after.slice(commaIndex + 1).join(' ')
    } else {
      dayText = after[0] ?? ''
      yearText = after.slice(1).join(' ')
    }
  }

  const day = parseCalendarNumber(dayText.replace(/[,،]/gu, '').trim())
  const year = parseYearWords(yearText.replace(/[,،]/gu, '').trim())
  if (day === null || year === null) return { status: 'ambiguous' }
  const result = validParts(day, month, year)
  return result ? { status: 'valid', iso: result } : { status: 'invalid' }
}

export function formatDateForDisplay(value: string, format: RegionalDateFormat): string {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/u)
  if (!match) return value
  return format === 'DMY'
    ? `${match[3]}-${match[2]}-${match[1]}`
    : `${match[2]}/${match[3]}/${match[1]}`
}
