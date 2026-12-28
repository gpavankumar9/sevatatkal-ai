export const incomeCategories = [
  'landAndBuildings',
  'business',
  'combinedSalary',
  'dailyWages',
  'other',
] as const

export type IncomeCategory = typeof incomeCategories[number]

export type ParsedIncome =
  | { status: 'missing'; amount: null }
  | { status: 'invalid'; amount: null; message: string }
  | { status: 'valid'; amount: number }

export interface IncomeCategoryInput {
  value: string | null | undefined
  applicable: boolean
}

export interface IncomeReconciliationInput {
  categories: Readonly<Record<IncomeCategory, IncomeCategoryInput>>
  declaredAnnualIncome: string | null | undefined
}

export interface IncomeReconciliationResult {
  status: 'incomplete' | 'invalid' | 'ready'
  categories: Readonly<Record<IncomeCategory, ParsedIncome>>
  declaredAnnualIncome: ParsedIncome
  calculatedTotal: number | null
  discrepancy: number | null
  matchesDeclared: boolean | null
}

const digitSets = [
  { first: 0x0966, last: 0x096f },
  { first: 0x0c66, last: 0x0c6f },
] as const

export function normalizeIndianDigits(input: string): string {
  return Array.from(input, (character) => {
    const codePoint = character.codePointAt(0)!
    const digitSet = digitSets.find(({ first, last }) => codePoint >= first && codePoint <= last)
    return digitSet ? String(codePoint - digitSet.first) : character
  }).join('')
}

export function parseIncomeAmount(input: string | null | undefined): ParsedIncome {
  if (input === null || input === undefined || !input.trim()) return { status: 'missing', amount: null }

  const normalized = normalizeIndianDigits(input.trim())
    .replace(/^(?:₹|INR\b|Rs\.?)\s*/iu, '')
    .replace(/\s*(?:INR|rupees?)$/iu, '')
    .trim()

  const validGrouping = /^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})$/u
  if (!validGrouping.test(normalized)) {
    return { status: 'invalid', amount: null, message: 'Enter a non-negative whole-rupee amount with valid digit grouping.' }
  }

  const amount = Number(normalized.replaceAll(',', ''))
  if (!Number.isSafeInteger(amount) || amount < 0) {
    return { status: 'invalid', amount: null, message: 'Enter a non-negative safe whole-rupee amount.' }
  }
  return { status: 'valid', amount }
}

export function reconcileAnnualIncome(input: IncomeReconciliationInput): IncomeReconciliationResult {
  const categories = Object.fromEntries(incomeCategories.map((category) => {
    const item = input.categories[category]
    return [category, item.applicable ? parseIncomeAmount(item.value) : { status: 'valid', amount: 0 }]
  })) as Record<IncomeCategory, ParsedIncome>

  const declaredAnnualIncome = parseIncomeAmount(input.declaredAnnualIncome)
  const categoryValues = incomeCategories.map((category) => categories[category])
  const invalid = [...categoryValues, declaredAnnualIncome].some((value) => value.status === 'invalid')
  const allCategoriesKnown = categoryValues.every((value) => value.status === 'valid')
  const total = allCategoriesKnown
    ? categoryValues.reduce((sum, value) => value.status === 'valid' ? sum + BigInt(value.amount) : sum, 0n)
    : null
  const safeTotal = total !== null && total <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(total) : null
  const totalOverflow = total !== null && safeTotal === null
  const matchesDeclared = safeTotal !== null && declaredAnnualIncome.status === 'valid'
    ? safeTotal === declaredAnnualIncome.amount
    : null

  if (totalOverflow) {
    return {
      status: 'invalid',
      categories,
      declaredAnnualIncome,
      calculatedTotal: null,
      discrepancy: null,
      matchesDeclared: null,
    }
  }

  return {
    status: invalid
      ? 'invalid'
      : allCategoriesKnown && declaredAnnualIncome.status === 'valid'
        ? 'ready'
        : 'incomplete',
    categories,
    declaredAnnualIncome,
    calculatedTotal: safeTotal,
    discrepancy: safeTotal !== null && declaredAnnualIncome.status === 'valid'
      ? safeTotal - declaredAnnualIncome.amount
      : null,
    matchesDeclared,
  }
}
