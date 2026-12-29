import { formatDateForDisplay, normalizeDateInput, type RegionalDateFormat } from '../engine/date-normalization'
import type { CompleteTemplate } from '../engine/form-contract'
import { reconcileAnnualIncome, type IncomeCategory } from '../engine/income-reconciliation'
import { genderChoiceLabels, normalizeGenderChoice } from '../engine/gender-normalization'
import { normalizeIncomeWords } from '../engine/spoken-number'

export type CompleteField = CompleteTemplate['fields'][number]
export type TextCoordinateSegment = Extract<NonNullable<CompleteField['mapping']>, { kind: 'coordinate' }> | Extract<NonNullable<CompleteField['mapping']>, { kind: 'coordinate-multiline' }>['segments'][number]

export function textCoordinateSegments(mapping: NonNullable<CompleteField['mapping']>): TextCoordinateSegment[] {
  if (mapping.kind === 'coordinate') return [mapping]
  if (mapping.kind === 'coordinate-multiline') return [...mapping.segments]
  return []
}

export function formatPdfOutputValue(
  field: CompleteField,
  value: string,
  documentLanguage: CompleteTemplate['documentLanguage'],
  dateFormat: RegionalDateFormat,
  formatAsCurrency = field.type === 'currency',
): string {
  if (formatAsCurrency) {
    if (!/^\d+$/u.test(value)) throw new Error(`Invalid whole-rupee amount for ${field.id}.`)
    const amount = Number(value)
    if (!Number.isSafeInteger(amount)) throw new Error(`Invalid whole-rupee amount for ${field.id}.`)
    return new Intl.NumberFormat('en-IN', { useGrouping: true, maximumFractionDigits: 0 }).format(amount)
  }
  if (field.documentField === 'dateOfBirth' && documentLanguage === 'te-IN') {
    const date = normalizeDateInput(value, dateFormat)
    if (date.status !== 'valid') throw new Error(`Invalid date of birth for ${field.id}.`)
    return formatDateForDisplay(date.iso, 'DMY')
  }
  if (field.documentField === 'gender' && documentLanguage === 'te-IN') {
    const gender = normalizeGenderChoice(value)
    if (!gender) throw new Error(`Unrecognized gender value for ${field.id}.`)
    return genderChoiceLabels[gender]['te-IN'] ?? gender
  }
  return value
}

export function hasIncomePdfData(template: CompleteTemplate, answers: Readonly<Record<string, string>>): boolean {
  const config = template.incomeReconciliation
  if (!config) return false
  const fields = [
    config.declaredFieldId,
    ...Object.values(config.categoryFieldIds),
    config.calculatedTotalFieldId,
    template.incomeWordsConsistency?.wordsFieldId,
  ]
  return fields.some((id) => id !== undefined && answers[id] !== undefined)
}

export function reconcilePdfIncome(
  template: CompleteTemplate,
  answers: Readonly<Record<string, string>>,
): Record<string, string> {
  const config = template.incomeReconciliation
  if (!config) return { ...answers }
  const categories: Record<IncomeCategory, { value: string | null; applicable: boolean }> = {
    landAndBuildings: { value: answers[config.categoryFieldIds.landAndBuildings] ?? null, applicable: true },
    business: { value: answers[config.categoryFieldIds.business] ?? null, applicable: true },
    combinedSalary: { value: answers[config.categoryFieldIds.combinedSalary] ?? null, applicable: true },
    dailyWages: { value: answers[config.categoryFieldIds.dailyWages] ?? null, applicable: true },
    other: { value: answers[config.categoryFieldIds.other] ?? null, applicable: true },
  }
  const result = reconcileAnnualIncome({
    categories,
    declaredAnnualIncome: answers[config.declaredFieldId],
  })
  if (result.status !== 'ready' || result.matchesDeclared !== true || result.calculatedTotal === null) {
    throw new Error('Income categories must be complete and match the declared annual amount before PDF output.')
  }
  const wordsConfig = template.incomeWordsConsistency
  if (wordsConfig) {
    const words = answers[wordsConfig.wordsFieldId]
    const normalizedWords = words ? normalizeIncomeWords(words, wordsConfig.languages) : { status: 'unsupported' as const }
    if (normalizedWords.status !== 'numeric' || normalizedWords.value !== result.calculatedTotal) {
      throw new Error('Annual income words must be confirmed and match the calculated total before PDF output.')
    }
  }
  return { ...answers, [config.calculatedTotalFieldId]: String(result.calculatedTotal) }
}
