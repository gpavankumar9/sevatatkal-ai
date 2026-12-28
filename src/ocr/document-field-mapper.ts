import { normalizeIndianDigits } from '../engine/income-reconciliation'
import { validateConversationFieldValue } from '../engine/application-session'
import type { ConversationFieldDefinition, ConversationTemplate, OcrCandidateEvidence, ValueCandidate } from '../engine/session-types'
import { extractHouseNumber, extractLabeledFields, type DocumentSourceField } from './field-extraction'

export interface MappedDocumentCandidate {
  id: string
  sourceDocumentId: string
  ocrRunId: string
  fieldId: string | null
  sourceField: DocumentSourceField
  originalValue: string
  duplicateOriginalValues: readonly string[]
  normalizedValue: string | null
  validationStatus: 'valid' | 'invalid' | 'ambiguous'
  warning: string | null
  documentConfidence: { scope: 'document'; score: number } | null
}

export interface DocumentMappingResult {
  candidates: readonly MappedDocumentCandidate[]
  unsupportedFields: readonly { sourceField: DocumentSourceField; originalValue: string }[]
  duplicateCount: number
  conflictCount: number
  invalidCount: number
}

function normalizeDate(value: string): string | null {
  const match = value.trim().match(/^(?:(\d{1,2})\/(\d{1,2})\/(\d{4})|(\d{4})-(\d{2})-(\d{2}))$/u)
  if (!match) return null
  const day = Number(match[1] ?? match[6])
  const month = Number(match[2] ?? match[5])
  const year = Number(match[3] ?? match[4])
  if (year < 1900 || year > new Date().getFullYear() || month < 1 || month > 12) return null
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null
  return `${year.toString().padStart(4, '0')}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`
}

function normalizeGender(value: string): string | null {
  const key = value.normalize('NFKC').trim().toLocaleLowerCase()
  const women = new Set(['woman', 'women', 'female', 'महिला', 'स्त्री', 'మహిళ', 'స్త్రీ'])
  const men = new Set(['man', 'men', 'male', 'पुरुष', 'पुरुषों', 'పురుషుడు', 'పురుషులు'])
  if (women.has(key)) return 'Woman'
  if (men.has(key)) return 'Man'
  return null
}

function fieldValue(sourceField: DocumentSourceField, originalValue: string): string | null {
  const value = originalValue.trim()
  if (!value || /[\r\n]/u.test(value)) return null
  if (sourceField === 'dateOfBirth') return normalizeDate(value)
  if (sourceField === 'gender') return normalizeGender(value)
  if (sourceField === 'pinCode') {
    const digits = normalizeIndianDigits(value).replace(/\s/gu, '')
    return /^\d{6}$/u.test(digits) ? digits : null
  }
  if (sourceField === 'houseNumber') {
    const normalized = normalizeIndianDigits(value)
    return /^[A-Za-z0-9]+(?:[-/][A-Za-z0-9]+)*$/u.test(normalized) ? normalized : null
  }
  return value.normalize('NFC')
}

function comparable(value: string): string {
  return value.normalize('NFKC').trim().toLocaleLowerCase()
}

function targetFields(template: ConversationTemplate, sourceField: DocumentSourceField): readonly ConversationFieldDefinition[] {
  if (sourceField === 'address') return template.fields.filter((field) => field.documentField === 'houseNumber')
  return template.fields.filter((field) => field.documentField === sourceField)
}

function warningFor(status: MappedDocumentCandidate['validationStatus'], sourceField: DocumentSourceField, target: ConversationFieldDefinition | null): string | null {
  if (!target) return 'This field is not explicitly supported by the selected application template.'
  if (status === 'ambiguous') return 'Different values were found for this field. Choose one only after checking the document.'
  if (status === 'invalid') return sourceField === 'dateOfBirth'
    ? 'The date could not be validated. Check the document or enter the value manually.'
    : 'This value could not be validated for the selected field.'
  return null
}

export function mapDocumentText(
  text: string,
  template: ConversationTemplate,
  source: { documentId: string; runId: string; engineConfidence: number | null },
): DocumentMappingResult {
  const rawOccurrences = extractLabeledFields(text).flatMap((occurrence) => {
    if (occurrence.field !== 'address') return [occurrence]
    const houseNumber = extractHouseNumber(occurrence.originalValue)
    return houseNumber
      ? [{ ...occurrence, field: 'houseNumber' as const, originalValue: houseNumber }]
      : []
  })

  const unsupportedFields: { sourceField: DocumentSourceField; originalValue: string }[] = []
  const grouped = new Map<string, {
    target: ConversationFieldDefinition
    sourceField: DocumentSourceField
    occurrences: { originalValue: string; normalizedValue: string | null }[]
  }>()
  for (const occurrence of rawOccurrences) {
    const targets = targetFields(template, occurrence.field)
    if (!targets.length) {
      unsupportedFields.push({ sourceField: occurrence.field, originalValue: occurrence.originalValue })
      continue
    }
    for (const target of targets) {
      const key = `${target.id}\u0000${comparable(fieldValue(occurrence.field, occurrence.originalValue) ?? occurrence.originalValue)}`
      const group = grouped.get(key)
      const normalizedValue = fieldValue(occurrence.field, occurrence.originalValue)
      if (group) group.occurrences.push({ originalValue: occurrence.originalValue, normalizedValue })
      else grouped.set(key, {
        target,
        sourceField: occurrence.field,
        occurrences: [{ originalValue: occurrence.originalValue, normalizedValue }],
      })
    }
  }

  const byTarget = new Map<string, Array<{
    target: ConversationFieldDefinition
    sourceField: DocumentSourceField
    occurrences: { originalValue: string; normalizedValue: string | null }[]
  }>>()
  for (const group of grouped.values()) {
    const groups = byTarget.get(group.target.id) ?? []
    groups.push(group)
    byTarget.set(group.target.id, groups)
  }

  let duplicateCount = 0
  let conflictCount = 0
  let invalidCount = 0
  let candidateIndex = 0
  const candidates: MappedDocumentCandidate[] = []
  for (const [fieldId, groups] of byTarget) {
    const validValueKeys = new Set(groups.flatMap((group) => group.occurrences[0]?.normalizedValue
      ? [comparable(group.occurrences[0].normalizedValue)]
      : []))
    const hasConflict = validValueKeys.size > 1
    if (hasConflict) conflictCount++
    for (const group of groups) {
      const first = group.occurrences[0]
      if (!first) continue
      const valid = first.normalizedValue !== null
        && validateConversationFieldValue(group.target, first.normalizedValue).status === 'valid'
      const validationStatus = !valid ? 'invalid' : hasConflict ? 'ambiguous' : 'valid'
      if (!valid) invalidCount++
      duplicateCount += Math.max(0, group.occurrences.length - 1)
      candidates.push({
        id: `${source.runId}-${fieldId}-${++candidateIndex}`,
        sourceDocumentId: source.documentId,
        ocrRunId: source.runId,
        fieldId,
        sourceField: group.sourceField,
        originalValue: first.originalValue,
        duplicateOriginalValues: group.occurrences.slice(1).map((item) => item.originalValue),
        normalizedValue: valid ? first.normalizedValue : null,
        validationStatus,
        warning: warningFor(validationStatus, group.sourceField, group.target),
        documentConfidence: source.engineConfidence === null
          ? null
          : { scope: 'document', score: source.engineConfidence },
      })
    }
  }
  for (const unsupported of unsupportedFields) {
    candidates.push({
      id: `${source.runId}-unsupported-${++candidateIndex}`,
      sourceDocumentId: source.documentId,
      ocrRunId: source.runId,
      fieldId: null,
      sourceField: unsupported.sourceField,
      originalValue: unsupported.originalValue,
      duplicateOriginalValues: [],
      normalizedValue: null,
      validationStatus: 'invalid',
      warning: warningFor('invalid', unsupported.sourceField, null),
      documentConfidence: source.engineConfidence === null
        ? null
        : { scope: 'document', score: source.engineConfidence },
    })
  }

  return { candidates, unsupportedFields, duplicateCount, conflictCount, invalidCount }
}

export function validateMappedDocumentValue(
  candidate: MappedDocumentCandidate,
  field: ConversationFieldDefinition | undefined,
  proposedValue: string,
): { valid: boolean; normalizedValue: string | null; warning: string | null } {
  if (!field) return { valid: false, normalizedValue: null, warning: warningFor('invalid', candidate.sourceField, null) }
  const normalized = fieldValue(candidate.sourceField, proposedValue)
  if (!normalized || validateConversationFieldValue(field, normalized).status !== 'valid') {
    return { valid: false, normalizedValue: null, warning: warningFor('invalid', candidate.sourceField, field) }
  }
  return { valid: true, normalizedValue: normalized, warning: null }
}

export function toValueCandidate(
  candidate: MappedDocumentCandidate,
  field: ConversationFieldDefinition,
  value: string,
  engineConfidence: number | null,
  editedByUser: boolean,
): ValueCandidate {
  if (candidate.fieldId !== field.id || !candidate.normalizedValue && !value.trim()) {
    throw new Error('The reviewed candidate does not match the selected template field.')
  }
  const normalized = validateMappedDocumentValue(candidate, field, value)
  if (!normalized.valid || !normalized.normalizedValue) throw new Error(normalized.warning ?? 'The reviewed value is invalid.')
  const evidence: OcrCandidateEvidence = {
    sourceType: 'ocr',
    originalValue: candidate.originalValue,
    normalizedValue: normalized.normalizedValue,
    sourceDocumentId: candidate.sourceDocumentId,
    ocrRunId: candidate.ocrRunId,
    validationStatus: 'valid',
    documentConfidence: engineConfidence === null ? null : { scope: 'document', score: engineConfidence },
    editedByUser,
  }
  return {
    id: candidate.id,
    fieldId: field.id,
    value: normalized.normalizedValue,
    source: 'ocr',
    evidence,
  }
}
