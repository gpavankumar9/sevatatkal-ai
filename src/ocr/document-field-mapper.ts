import { normalizeIndianDigits } from '../engine/income-reconciliation'
import { validateConversationFieldValue } from '../engine/application-session'
import { normalizeDateInput, type RegionalDateFormat } from '../engine/date-normalization'
import { normalizePinCode } from '../engine/spoken-number'
import type { ConversationFieldDefinition, ConversationTemplate, OcrCandidateEvidence, ValueCandidate } from '../engine/session-types'
import { extractHouseNumber, extractLabeledFields, plausibleCardPlace, stripCardPlaceEdgeNoise, type DocumentSourceField } from './field-extraction'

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

function normalizeGender(value: string): string | null {
  const key = value.normalize('NFKC').trim().toLocaleLowerCase()
  const women = new Set(['woman', 'women', 'female', 'महिला', 'स्त्री', 'మహిళ', 'స్త్రీ'])
  const men = new Set(['man', 'men', 'male', 'पुरुष', 'पुरुषों', 'పురుషుడు', 'పురుషులు'])
  if (women.has(key)) return 'Woman'
  if (men.has(key)) return 'Man'
  return null
}

function fieldValue(sourceField: DocumentSourceField, originalValue: string, dateFormat: RegionalDateFormat): string | null {
  const value = originalValue.trim()
  if (!value || /[\r\n]/u.test(value)) return null
  if (sourceField === 'dateOfBirth') {
    const date = normalizeDateInput(value, dateFormat)
    return date.status === 'valid' ? date.iso : null
  }
  if (sourceField === 'gender') return normalizeGender(value)
  if (sourceField === 'pinCode') return normalizePinCode(value)
  if (sourceField === 'rationCardNumber') {
    const digits = normalizeIndianDigits(value)
    // A clearly delimited numbered callout (e.g. "2)") after a 12-digit identifier
    // is not part of the number. Otherwise require the complete exact run of digits.
    const normalized = digits.replace(/^(\d{12})\s+\d{1,2}\)$/u, '$1').replace(/\s+/gu, '')
    return /^\d{12}$/u.test(normalized) ? normalized : null
  }
  if (sourceField === 'familyHeadName') {
    const cleaned = value.replace(/\s*\|+\s*$/u, '').trim()
    return /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,90}$/u.test(cleaned) ? cleaned.normalize('NFC') : null
  }
  if (['district', 'mandal', 'village'].includes(sourceField)) return plausibleCardPlace(value) ? value.normalize('NFC') : null
  if (sourceField === 'houseNumber') {
    const normalized = normalizeIndianDigits(value)
    return /^[A-Za-z0-9]+(?:[-/][A-Za-z0-9]+)*$/u.test(normalized) ? normalized : null
  }
  return value.normalize('NFC')
}

function comparable(value: string): string {
  return value.normalize('NFKC').trim().toLocaleLowerCase()
}

// Corroboration must stay within a labeled field, even if two fields have the
// same name on a particular card. Never infer a missing place from another.
function isCardPlace(field: DocumentSourceField): boolean {
  return field === 'district' || field === 'mandal' || field === 'village'
}

function isLatinCardPlace(value: string): boolean {
  return /^[\p{Script=Latin}\p{M} .'-]+$/u.test(value) && plausibleCardPlace(value)
}

function cardPlaceOcrValue(raw: string, anchors: ReadonlyMap<string, string>): string | null {
  const clean = stripCardPlaceEdgeNoise(raw)
  if (isLatinCardPlace(clean) || (/^[\p{Script=Telugu}\p{M} .'-]+$/u.test(clean) && plausibleCardPlace(clean))) return clean.normalize('NFC')

  // Mixed-script border debris can surround a Latin name. Resolve only if the
  // same full Latin name was independently found in another occurrence of the same labeled field
  // occurrence, with at most one isolated Telugu grapheme on either edge.
  const match = clean.match(/[\p{Script=Latin}\p{M}][\p{Script=Latin}\p{M} .'-]*/u)
  if (!match || match.index === undefined) return null
  const latin = stripCardPlaceEdgeNoise(match[0])
  const prefix = stripCardPlaceEdgeNoise(clean.slice(0, match.index))
  const suffix = stripCardPlaceEdgeNoise(clean.slice(match.index + match[0].length))
  const isolatedGlyph = (value: string) => !value || (
    /^[\p{Script=Telugu}\p{M}]+$/u.test(value)
    && [...new Intl.Segmenter('te', { granularity: 'grapheme' }).segment(value)].length === 1
  )
  return isolatedGlyph(prefix) && isolatedGlyph(suffix) ? anchors.get(comparable(latin)) ?? null : null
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
  const rawOccurrences = extractLabeledFields(text, template.templateId === 'telangana-income-certificate-demo').flatMap((occurrence) => {
    if (occurrence.field !== 'address' && occurrence.field !== 'residentialAddress') return [occurrence]
    const houseNumber = extractHouseNumber(occurrence.originalValue)
    const fields = houseNumber && (occurrence.field !== 'residentialAddress' || /\d/u.test(houseNumber))
      ? [{ ...occurrence, field: 'houseNumber' as DocumentSourceField, originalValue: houseNumber }]
      : []
    if (occurrence.field === 'residentialAddress') {
      const pin = normalizeIndianDigits(occurrence.originalValue).match(/(?:,\s*|\s)(\d{6})[.,;]?$/u)?.[1]
      if (pin && /[\p{L}]/u.test(occurrence.originalValue)) fields.push({ ...occurrence, field: 'pinCode', originalValue: pin })
    }
    return fields
  })

  const rationLayout = template.templateId === 'telangana-income-certificate-demo'
  const placeAnchors = new Map<DocumentSourceField, Map<string, string>>()
  if (rationLayout) {
    for (const occurrence of rawOccurrences) {
      if (!isCardPlace(occurrence.field)) continue
      const clean = stripCardPlaceEdgeNoise(occurrence.originalValue)
      if (isLatinCardPlace(clean)) {
        const anchors = placeAnchors.get(occurrence.field) ?? new Map<string, string>()
        anchors.set(comparable(clean), clean.normalize('NFC'))
        placeAnchors.set(occurrence.field, anchors)
      }
    }
  }

  const unsupportedFields: { sourceField: DocumentSourceField; originalValue: string }[] = []
  const grouped = new Map<string, {
    target: ConversationFieldDefinition
    sourceField: DocumentSourceField
    occurrences: { originalValue: string; normalizedValue: string | null }[]
  }>()
  for (const occurrence of rawOccurrences) {
    const cardPlace = rationLayout && isCardPlace(occurrence.field)
    // A punctuation-only separator is not an alternative location. The OCR
    // diagnostics still retain the full original text.
    if (cardPlace && !stripCardPlaceEdgeNoise(occurrence.originalValue)) continue
    const targets = targetFields(template, occurrence.field)
    if (!targets.length) {
      unsupportedFields.push({ sourceField: occurrence.field, originalValue: occurrence.originalValue })
      continue
    }
    for (const target of targets) {
      const normalizedValue = cardPlace
        ? cardPlaceOcrValue(occurrence.originalValue, placeAnchors.get(occurrence.field) ?? new Map())
        : fieldValue(occurrence.field, occurrence.originalValue, template.dateFormat)
      const key = `${target.id}\u0000${comparable(normalizedValue ?? occurrence.originalValue)}`
      const group = grouped.get(key)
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
        && validateConversationFieldValue(group.target, first.normalizedValue, {
          dateFormat: template.dateFormat,
          language: template.documentLanguage,
        }).status === 'valid'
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
  dateFormat: RegionalDateFormat = 'DMY',
): { valid: boolean; normalizedValue: string | null; warning: string | null } {
  if (!field) return { valid: false, normalizedValue: null, warning: warningFor('invalid', candidate.sourceField, null) }
  const normalized = fieldValue(candidate.sourceField, proposedValue, dateFormat)
  if (!normalized || validateConversationFieldValue(field, normalized, { dateFormat }).status !== 'valid') {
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
  dateFormat: RegionalDateFormat = 'DMY',
): ValueCandidate {
  if (candidate.fieldId !== field.id || !candidate.normalizedValue && !value.trim()) {
    throw new Error('The reviewed candidate does not match the selected template field.')
  }
  const normalized = validateMappedDocumentValue(candidate, field, value, dateFormat)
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
