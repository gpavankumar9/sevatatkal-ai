import type { InterfaceLanguage } from '../i18n'
import { normalizeIndianDigits, parseIncomeAmount, reconcileAnnualIncome, type IncomeCategory, type IncomeReconciliationResult } from './income-reconciliation'
import { normalizeIncomeWords, normalizePinCodeResult, normalizeRationCardIdentifier, normalizeSpokenAmount, suggestIncomeWords } from './spoken-number'
import { normalizeDateInput, type RegionalDateFormat } from './date-normalization'
import { genderChoiceLabels, normalizeGenderChoice, supportedGenderChoices } from './gender-normalization'
import { sessionCopy } from './session-copy'
import type { CompleteTemplate } from './form-contract'
import { validateValue } from './validation'
import type {
  ApplicationConfirmation,
  CandidateValueProvider,
  ConversationFieldDefinition,
  ConversationFieldState,
  ConversationSession,
  ConversationTemplate,
  OcrCandidateEvidence,
  ValueCandidate,
  ValueProvenance,
  ValueValidation,
} from './session-types'

export type InitialSessionValues = Readonly<Record<string, { value: string; source: ValueProvenance }>>

let sessionSequence = 0

function fieldState(
  value: string | null,
  answered: boolean,
  source: ValueProvenance | null,
  validation: ValueValidation,
  originalTranscript: string | null = null,
): ConversationFieldState {
  return { value, originalTranscript, answered, skipped: false, provenance: source, validation, candidates: [], acceptedCandidate: null }
}

function initialFieldState(): ConversationFieldState {
  return fieldState(null, false, null, { status: 'missing', message: null })
}

export function localizedText(value: ConversationFieldDefinition['label'] | ConversationTemplate['title'], language: InterfaceLanguage): string {
  return value[language] ?? value['en-US'] ?? Object.values(value).find((text): text is string => Boolean(text)) ?? ''
}

function localizeChoiceLabels(
  labels: CompleteTemplate['fields'][number]['choiceLabels'],
): ConversationFieldDefinition['choiceLabels'] {
  const localized: Record<string, Record<string, string>> = {}
  for (const [language, choices] of Object.entries(labels ?? {})) {
    for (const [choice, label] of Object.entries(choices)) {
      localized[choice] = { ...localized[choice], [language]: label }
    }
  }
  return localized
}

export function conversationTemplateFromComplete(template: CompleteTemplate): ConversationTemplate {
  return {
    templateId: template.templateId,
    title: { 'en-US': template.title },
    documentLanguage: template.documentLanguage,
    dateFormat: template.dateFormat,
    currencyCode: template.country.toLowerCase().includes('india')
      ? 'INR'
      : template.country.toLowerCase().includes('united states') ? 'USD' : undefined,
    interactionLanguages: template.interactionLanguages,
    fields: template.fields.map((field) => {
      const isGender = field.documentField === 'gender'
      return {
        id: field.id,
        documentField: field.documentField,
        label: field.label,
        question: field.question,
        help: field.help,
        type: isGender ? 'single-choice' as const : field.type,
        required: field.required,
        classification: field.classification,
        dependencies: field.dependencies,
        conditions: field.conditions,
        choices: isGender ? supportedGenderChoices : field.choices,
        choiceLabels: isGender ? genderChoiceLabels : localizeChoiceLabels(field.choiceLabels),
        dateKind: field.dateKind,
        questionId: field.conversation?.questionId,
        audio: field.conversation?.audio,
        min: field.validation?.min,
        max: field.validation?.max,
        skippable: field.conversation?.skippable,
      }
    }),
    incomeReconciliation: template.incomeReconciliation,
    incomeWordsConsistency: template.incomeWordsConsistency,
    dateAgeConsistency: template.dateAgeConsistency,
  }
}

function dateParts(value: string): { year: number; month: number; day: number } | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/u)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? { year, month, day }
    : null
}

export function calculateAgeOnDate(dateOfBirth: string, onDate: Date): number | null {
  const birth = dateParts(dateOfBirth)
  if (!birth) return null
  const today = { year: onDate.getFullYear(), month: onDate.getMonth() + 1, day: onDate.getDate() }
  if (birth.year > today.year || (birth.year === today.year && birth.month > today.month)
    || (birth.year === today.year && birth.month === today.month && birth.day > today.day)) return null
  return today.year - birth.year - (today.month < birth.month || (today.month === birth.month && today.day < birth.day) ? 1 : 0)
}

interface NormalizedFieldInput {
  value: string
  validation: ValueValidation
}

const descriptionFieldIds = new Set(['business-description', 'daily-wage-description', 'other-income-description'])
const nonDescriptionAnswers = new Set([
  'no', 'none', 'nil', 'n/a', 'na', 'not applicable', 'not provided', 'no income',
  'नहीं', 'कोई नहीं', 'कुछ नहीं', 'शून्य', 'शून्य रुपये', 'आय नहीं', 'लागू नहीं', 'उपलब्ध नहीं',
  'కాదు', 'లేదు', 'ఏమీ లేదు', 'సున్నా', 'శూన్యం', 'సున్నా రూపాయలు', 'ఆదాయం లేదు', 'వర్తించదు',
])

function isNonDescriptionAnswer(value: string): boolean {
  const normalized = normalizeIndianDigits(value.normalize('NFKC').toLocaleLowerCase().trim())
    .replace(/[.!?؟।॥,;:]+$/u, '')
    .replace(/\s+/gu, ' ')
  if (!normalized || nonDescriptionAnswers.has(normalized)) return true
  if (/^[+-−]?\s*[\p{N}\s,./-]+$/u.test(normalized)) return true
  return normalizeIncomeWords(normalized, ['en-US', 'hi-IN', 'te-IN']).status === 'numeric'
}

function normalizeStructuredSpeechValue(field: ConversationFieldDefinition, value: string): string {
  let normalized = value.normalize('NFKC').trim()
  if (field.documentField === 'houseNumber' || field.id === 'house-number') {
    normalized = normalized.replace(/(\d)[.,]?\s+(?:dash|डैश|డాష్|డ్యాష్)\s+(\d)/giu, '$1-$2')
  }
  if (field.documentField === 'houseNumber' || field.documentField === 'pinCode'
    || ['house-number', 'ration-card-number', 'district', 'locality-landmark', 'mandal', 'ward-village'].includes(field.id)) {
    normalized = normalized.replace(/[\s.!?؟।॥,;:]+$/u, '').trim()
  }
  return normalized
}

function comparableChoice(value: string): string {
  return value.normalize('NFKC').toLocaleLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/gu, '')
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()
}

function normalizeAndValidateField(
  field: ConversationFieldDefinition,
  rawValue: string,
  dateFormat: RegionalDateFormat,
  language: InterfaceLanguage,
  source: ValueProvenance | null = null,
  speechAlternatives: readonly string[] = [],
): NormalizedFieldInput {
  const copy = sessionCopy[language]
  const raw = source === 'voice'
    ? normalizeStructuredSpeechValue(field, rawValue)
    : rawValue.normalize('NFKC').trim()
  if (!raw) {
    const result = validateValue('', { required: field.required !== 'optional', language })
    return { value: '', validation: { status: result.status, message: result.status === 'valid' ? null : result.message } }
  }

  if (field.type === 'currency') {
    const amount = normalizeSpokenAmount(raw, language)
    if (amount.status !== 'numeric') return { value: raw, validation: { status: 'invalid', message: copy.amountUnsupported } }
    const parsed = parseIncomeAmount(amount.value)
    if (parsed.status !== 'valid') return { value: raw, validation: { status: 'invalid', message: copy.amountInvalid } }
    if ((field.min !== undefined && parsed.amount < field.min) || (field.max !== undefined && parsed.amount > field.max)) {
      return { value: raw, validation: { status: 'invalid', message: copy.amountInvalid } }
    }
    return { value: amount.value, validation: { status: 'valid', message: null } }
  }

  if (field.type === 'date') {
    const date = normalizeDateInput(raw, dateFormat)
    if (date.status === 'missing') {
      const result = validateValue('', { required: field.required !== 'optional', language })
      return { value: '', validation: { status: result.status, message: result.status === 'valid' ? null : result.message } }
    }
    if (date.status === 'ambiguous') return { value: raw, validation: { status: 'ambiguous', message: copy.dateAmbiguous } }
    if (date.status === 'invalid') {
      return {
        value: raw,
        validation: { status: 'invalid', message: dateFormat === 'DMY' ? copy.dateInvalid : copy.dateInvalidMdy },
      }
    }
    if (field.dateKind === 'date-of-birth') {
      const age = calculateAgeOnDate(date.iso, new Date())
      if (age === null) return { value: raw, validation: { status: 'invalid', message: copy.futureDate } }
      if (age > 120) return { value: raw, validation: { status: 'invalid', message: copy.ageOutOfRange } }
    }
    return { value: date.iso, validation: { status: 'valid', message: null } }
  }

  if (descriptionFieldIds.has(field.id) && isNonDescriptionAnswer(raw)) {
    return { value: raw, validation: { status: 'invalid', message: copy.incomeDescriptionInvalid } }
  }

  if (field.documentField === 'rationCardNumber') {
    // Older printed ration cards may have a different identifier length. Allow an explicit
    // typed identifier, but do not auto-complete a partial spoken twelve-digit card number.
    const typed = normalizeIndianDigits(raw)
    if (source !== 'voice' && /^\d{6,20}$/u.test(typed)) return { value: typed, validation: { status: 'valid', message: null } }
    const matches = [...new Set([raw, ...speechAlternatives].map(normalizeRationCardIdentifier).filter((value): value is string => value !== null))]
    if (matches.length === 1) return { value: matches[0]!, validation: { status: 'valid', message: null } }
    return { value: raw, validation: { status: matches.length > 1 ? 'ambiguous' : 'invalid', message: language === 'te-IN' ? 'రేషన్ కార్డు నంబర్ మొత్తం చెప్పండి లేదా టైప్ చేయండి.' : 'Say the complete ration card number or type it.' } }
  }
  if (field.documentField === 'pinCode') {
    const results = [raw, ...speechAlternatives].map(normalizePinCodeResult)
    const matches = [...new Set(results.flatMap((result) => result.status === 'valid' ? [result.value] : []))]
    if (matches.length > 1) return { value: raw, validation: { status: 'ambiguous', message: copy.pinAmbiguous } }
    if (matches.length === 1) return { value: matches[0]!, validation: { status: 'valid', message: null } }
    if (results.some((result) => result.status === 'ambiguous')) {
      return { value: raw, validation: { status: 'ambiguous', message: copy.pinAmbiguous } }
    }
    return { value: raw, validation: { status: 'invalid', message: copy.pinInvalid } }
  }

  const value = normalizeIndianDigits(raw)
  const normalizedChoice = field.choices?.find((choice) => {
    const candidates = [choice, ...(field.choiceAliases?.[choice] ?? [])]
    return candidates.some((candidate) => comparableChoice(candidate) === comparableChoice(value))
  })
  const normalizedValue = field.documentField === 'gender'
    ? normalizeGenderChoice(value) ?? value
    : normalizedChoice ?? value
  const result = validateValue(normalizedValue, {
    required: field.required !== 'optional',
    numeric: field.type === 'number',
    min: field.min,
    max: field.max,
    choices: field.choices,
    language,
  })
  return {
    value: result.status === 'valid' ? result.value : normalizedValue,
    validation: { status: result.status, message: result.status === 'valid' ? null : result.message },
  }
}

function validateField(
  field: ConversationFieldDefinition,
  rawValue: string,
  dateFormat: RegionalDateFormat = 'DMY',
  language: InterfaceLanguage = 'en-US',
): ValueValidation {
  return normalizeAndValidateField(field, rawValue, dateFormat, language).validation
}

export function validateConversationFieldValue(
  field: ConversationFieldDefinition,
  rawValue: string,
  options: { dateFormat?: RegionalDateFormat; language?: InterfaceLanguage } = {},
): ValueValidation {
  return validateField(field, rawValue, options.dateFormat, options.language)
}

export function normalizeConversationFieldValue(
  field: ConversationFieldDefinition,
  rawValue: string,
  options: { dateFormat?: RegionalDateFormat; language?: InterfaceLanguage } = {},
): string | null {
  const normalized = normalizeAndValidateField(field, rawValue, options.dateFormat ?? 'DMY', options.language ?? 'en-US')
  return normalized.validation.status === 'valid' ? normalized.value : null
}

function reconcileIncomeWords(
  template: ConversationTemplate,
  states: Readonly<Record<string, ConversationFieldState>>,
): ConversationSession['incomeWordsConsistency'] {
  const config = template.incomeWordsConsistency
  if (!config) return null
  const amountState = states[config.amountFieldId]
  const wordsState = states[config.wordsFieldId]
  if (amountState?.validation.status === 'invalid' || wordsState?.validation.status === 'invalid'
    || amountState?.validation.status === 'ambiguous' || wordsState?.validation.status === 'ambiguous') {
    return { status: 'invalid', matchesAmount: null, parsedAmount: null }
  }
  if (!amountState?.answered || !wordsState?.answered || !amountState.value || !wordsState.value) {
    return { status: 'incomplete', matchesAmount: null, parsedAmount: null }
  }
  const amount = parseIncomeAmount(amountState.value)
  const words = normalizeIncomeWords(wordsState.value, config.languages)
  if (amount.status !== 'valid' || words.status !== 'numeric') {
    return { status: 'invalid', matchesAmount: null, parsedAmount: words.status === 'numeric' ? words.value : null }
  }
  return {
    status: 'ready',
    matchesAmount: amount.amount === words.value,
    parsedAmount: words.value,
  }
}

function isFieldAnswered(state: ConversationFieldState): boolean {
  return state.answered && (state.validation.status === 'valid' || state.skipped)
}

function conditionMatches(condition: NonNullable<ConversationFieldDefinition['conditions']>[number], states: Readonly<Record<string, ConversationFieldState>>): boolean {
  const dependency = states[condition.fieldId]
  if (!dependency || dependency.validation.status !== 'valid' || !dependency.answered || dependency.value === null) return false
  const present = dependency.value.trim().length > 0
  if (condition.operator === 'present') return present
  if (condition.operator === 'positive') {
    const amount = parseIncomeAmount(dependency.value)
    return amount.status === 'valid' && amount.amount > 0
  }
  if (condition.operator === 'equals') return dependency.value === condition.value
  return dependency.value !== condition.value
}

export function isFieldApplicable(field: ConversationFieldDefinition, states: Readonly<Record<string, ConversationFieldState>>): boolean {
  if (field.type === 'calculated' || field.classification === 'calculated') return false
  if (field.classification !== 'applicant' && field.classification !== 'conditional') return false
  if (field.classification === 'conditional' && !field.conditions?.length) return false
  return (field.conditions ?? []).every((condition) => conditionMatches(condition, states))
}

function isRequired(field: ConversationFieldDefinition): boolean {
  return field.required !== 'optional'
}

function reconcileTemplateIncome(
  template: ConversationTemplate,
  states: Record<string, ConversationFieldState>,
): IncomeReconciliationResult | null {
  const config = template.incomeReconciliation
  if (!config) return null

  const categoryInputs = Object.fromEntries(Object.entries(config.categoryFieldIds).map(([category, fieldId]) => {
    const field = template.fields.find((item) => item.id === fieldId)
    const state = states[fieldId]
    return [category, {
      applicable: field ? isFieldApplicable(field, states) : true,
      value: state?.answered && state.validation.status === 'valid' ? state.value : null,
    }]
  })) as Record<IncomeCategory, { value: string | null; applicable: boolean }>
  const declared = states[config.declaredFieldId]
  let declaredAmount = declared?.answered && declared.validation.status === 'valid' ? declared.value : null
  const categoriesResult = reconcileAnnualIncome({
    categories: categoryInputs,
    declaredAnnualIncome: declaredAmount,
  })
  if (template.autoCalculateDeclaredIncome && (!declared?.answered || declared.provenance === 'calculated')) {
    if (categoriesResult.calculatedTotal === null) {
      if (declared?.provenance === 'calculated') states[config.declaredFieldId] = initialFieldState()
      declaredAmount = null
    } else {
      declaredAmount = String(categoriesResult.calculatedTotal)
      states[config.declaredFieldId] = fieldState(declaredAmount, true, 'calculated', { status: 'valid', message: null })
    }
  }
  const result = reconcileAnnualIncome({ categories: categoryInputs, declaredAnnualIncome: declaredAmount })

  const totalField = states[config.calculatedTotalFieldId]
  if (totalField) {
    states[config.calculatedTotalFieldId] = result.calculatedTotal === null
      ? initialFieldState()
      : fieldState(String(result.calculatedTotal), true, 'calculated', { status: 'valid', message: null })
  }
  return result
}

function reconcileDateAge(
  template: ConversationTemplate,
  states: Record<string, ConversationFieldState>,
): void {
  const config = template.dateAgeConsistency
  if (!config) return
  const birthDate = states[config.dateOfBirthFieldId]
  const age = states[config.ageFieldId]
  const ageField = template.fields.find((field) => field.id === config.ageFieldId)
  if (!birthDate || !age || !ageField) return

  if (config.mode === 'derive') {
    const value = birthDate.answered && birthDate.validation.status === 'valid' && birthDate.value !== null
      ? calculateAgeOnDate(birthDate.value, new Date())
      : null
    states[config.ageFieldId] = value === null
      ? initialFieldState()
      : fieldState(String(value), true, 'calculated', { status: 'valid', message: null })
    return
  }

  if (!birthDate.answered || birthDate.validation.status !== 'valid' || birthDate.value === null
    || !age.answered || age.value === null) return
  const ageValidation = validateField(ageField, age.value, template.dateFormat)
  if (ageValidation.status !== 'valid') {
    states[config.ageFieldId] = { ...age, validation: ageValidation }
    return
  }
  const expectedAge = calculateAgeOnDate(birthDate.value, new Date())
  states[config.ageFieldId] = {
    ...age,
    validation: expectedAge !== null && Number(age.value) !== expectedAge
      ? { status: 'invalid', message: 'Age does not match the date of birth.' }
      : ageValidation,
  }
}

function deriveIncomeWordsSuggestion(
  template: ConversationTemplate,
  states: Record<string, ConversationFieldState>,
): void {
  const config = template.incomeWordsConsistency
  if (!config) return
  const amount = states[config.amountFieldId]
  const words = states[config.wordsFieldId]
  if (!words) return

  if (amount?.answered && amount.validation.status === 'valid' && amount.value !== null
    && (words.value === null || words.provenance === 'calculated')) {
    const suggestion = suggestIncomeWords(Number(amount.value), template.documentLanguage)
    if (suggestion !== null) {
      states[config.wordsFieldId] = fieldState(suggestion, true, 'calculated', { status: 'valid', message: null })
      return
    }
  }
  if (words.provenance === 'calculated') states[config.wordsFieldId] = initialFieldState()
}

function refreshSession(
  session: Omit<ConversationSession, 'draftAnswers' | 'validation' | 'provenance' | 'missingFieldIds' | 'invalidFieldIds' | 'ambiguousFieldIds' | 'progress' | 'incomeReconciliation' | 'incomeWordsConsistency'>,
  options: { forceQuestionId?: string | null; pendingClarification?: string | null; keepReview?: boolean } = {},
): ConversationSession {
  const states: Record<string, ConversationFieldState> = { ...session.fieldStates }
  const definitions = new Map(session.template.fields.map((field) => [field.id, field]))
  reconcileDateAge(session.template, states)
  const applicable = session.template.fields.filter((field) => isFieldApplicable(field, states))
  const applicableIds = new Set(applicable.map((field) => field.id))

  for (const [id, state] of Object.entries(states)) {
    const field = definitions.get(id)
    if (field && field.classification !== 'calculated' && !applicableIds.has(id) && (state.value !== null || state.candidates.length > 0)) {
      states[id] = initialFieldState()
    }
  }

  const incomeReconciliation = reconcileTemplateIncome(session.template, states)
  deriveIncomeWordsSuggestion(session.template, states)
  const incomeWordsConsistency = reconcileIncomeWords(session.template, states)
  const draftAnswers: Record<string, string> = {}
  const validation: Record<string, ValueValidation> = {}
  const provenance: Record<string, ValueProvenance | null> = {}
  for (const [id, state] of Object.entries(states)) {
    if (state.value !== null) draftAnswers[id] = state.value
    validation[id] = state.validation
    provenance[id] = state.provenance
  }

  const missingFieldIds = applicable
    .filter((field) => isRequired(field) && !isFieldAnswered(states[field.id]))
    .map((field) => field.id)
  const invalidFieldIds = applicable.filter((field) => states[field.id].validation.status === 'invalid').map((field) => field.id)
  const ambiguousFieldIds = applicable.filter((field) => states[field.id].validation.status === 'ambiguous').map((field) => field.id)
  const completed = applicable.filter((field) => isFieldAnswered(states[field.id])).length
  const fieldForQuestion = options.forceQuestionId
    ? applicable.find((field) => field.id === options.forceQuestionId)
    : undefined
  const nextQuestion = fieldForQuestion ?? applicable.find((field) => {
    const state = states[field.id]
    return state.validation.status === 'invalid' || state.validation.status === 'ambiguous' || !isFieldAnswered(state)
  })
  const phase = session.phase === 'confirmed'
    ? 'confirmed'
    : options.keepReview
      ? 'review'
      : nextQuestion ? 'collecting' : 'review'

  return {
    ...session,
    fieldStates: states,
    draftAnswers,
    validation,
    provenance,
    currentQuestionId: phase === 'collecting' ? nextQuestion?.id ?? null : null,
    missingFieldIds,
    invalidFieldIds,
    ambiguousFieldIds,
    progress: { completed, total: applicable.length },
    phase,
    pendingClarification: options.pendingClarification ?? null,
    incomeReconciliation,
    incomeWordsConsistency,
  }
}

export function createApplicationSession(
  template: ConversationTemplate,
  conversationLanguage: InterfaceLanguage,
  initialValues: InitialSessionValues = {},
): ConversationSession {
  if (!template.interactionLanguages.includes(conversationLanguage)) {
    throw new Error(`Template ${template.templateId} does not support ${conversationLanguage}.`)
  }
  const fieldStates: Record<string, ConversationFieldState> = Object.fromEntries(
    template.fields.map((field) => [field.id, initialFieldState()]),
  )

  for (const [fieldId, initial] of Object.entries(initialValues)) {
    const field = template.fields.find((item) => item.id === fieldId)
    if (!field) throw new Error(`Unknown field ${fieldId} in initial session values.`)
    if (field.classification === 'calculated' || field.type === 'calculated') {
      throw new Error(`Calculated field ${fieldId} cannot be initialized from an applicant value.`)
    }
    const normalized = normalizeAndValidateField(field, initial.value, template.dateFormat, conversationLanguage, initial.source)
    fieldStates[fieldId] = fieldState(normalized.value, normalized.validation.status === 'valid', initial.source, normalized.validation)
  }

  return refreshSession({
    sessionId: `demo-session-${++sessionSequence}`,
    selectedTemplateId: template.templateId,
    template,
    conversationLanguage,
    documentLanguage: template.documentLanguage,
    fieldStates,
    currentQuestionId: null,
    phase: 'collecting',
    pendingClarification: null,
    incomeClarificationRequested: false,
    finalConfirmation: null,
    generatedPdfSnapshot: null,
  })
}

function invalidateConfirmation(): Pick<ConversationSession, 'finalConfirmation' | 'generatedPdfSnapshot' | 'phase'> {
  return { finalConfirmation: null, generatedPdfSnapshot: null, phase: 'collecting' }
}

function triggerIncomeClarification(session: ConversationSession): ConversationSession {
  const config = session.template.incomeReconciliation
  if (!config || session.incomeClarificationRequested || session.incomeReconciliation?.matchesDeclared !== false) return session
  return refreshSession({
    ...session,
    incomeClarificationRequested: true,
    ...invalidateConfirmation(),
  }, {
    forceQuestionId: config.declaredFieldId,
    pendingClarification: 'income-discrepancy',
  })
}

export function submitSessionAnswer(
  session: ConversationSession,
  value: string,
  source: 'voice' | 'manual-text',
  options: { alternatives?: readonly string[] } = {},
): ConversationSession {
  if (session.phase !== 'collecting' || !session.currentQuestionId) return session
  const field = session.template.fields.find((item) => item.id === session.currentQuestionId)
  if (!field) throw new Error(`Unknown current question ${session.currentQuestionId}.`)

  const normalized = normalizeAndValidateField(
    field,
    value,
    session.template.dateFormat,
    session.conversationLanguage,
    source,
    source === 'voice' ? options.alternatives : [],
  )
  const validation = normalized.validation
  const state = fieldState(
    normalized.value,
    validation.status === 'valid',
    validation.status === 'valid' && normalized.value ? source : null,
    validation,
    source === 'voice' ? value : null,
  )
  const next = refreshSession({
    ...session,
    fieldStates: { ...session.fieldStates, [field.id]: state },
    ...invalidateConfirmation(),
  }, {
    pendingClarification: validation.status === 'valid' ? null : field.id,
  })
  return triggerIncomeClarification(next)
}

export function skipCurrentQuestion(session: ConversationSession): ConversationSession {
  const field = session.template.fields.find((item) => item.id === session.currentQuestionId)
  if (!field || (field.required === 'required' && field.skippable !== 'yes')) return session
  const skipped: ConversationFieldState = {
    value: '',
    originalTranscript: null,
    answered: true,
    skipped: true,
    validation: { status: 'valid', message: null },
    provenance: null,
    candidates: [],
    acceptedCandidate: null,
  }
  return refreshSession({
    ...session,
    fieldStates: { ...session.fieldStates, [field.id]: skipped },
    ...invalidateConfirmation(),
  })
}

export function updateSessionField(session: ConversationSession, fieldId: string, value: string): ConversationSession {
  const field = session.template.fields.find((item) => item.id === fieldId)
  if (!field || !isFieldApplicable(field, session.fieldStates)) throw new Error(`Field ${fieldId} is not editable in this session.`)
  const normalized = normalizeAndValidateField(field, value, session.template.dateFormat, session.conversationLanguage)
  const normalizedValue = normalized.value
  const validation = normalized.validation
  const previous = session.fieldStates[fieldId]
  const state: ConversationFieldState = {
    value: normalizedValue,
    originalTranscript: null,
    answered: validation.status === 'valid',
    skipped: false,
    validation,
    provenance: normalizedValue ? 'manual-text' : null,
    candidates: [],
    acceptedCandidate: null,
  }
  if (previous.validation.status === 'ambiguous' && !value.trim()) state.answered = false
  const next = refreshSession({
    ...session,
    fieldStates: { ...session.fieldStates, [fieldId]: state },
    ...invalidateConfirmation(),
  }, { keepReview: session.phase === 'review' || session.phase === 'confirmed' })
  return triggerIncomeClarification(next)
}

export function switchConversationLanguage(session: ConversationSession, language: InterfaceLanguage): ConversationSession {
  if (!session.template.interactionLanguages.includes(language)) throw new Error(`Template ${session.selectedTemplateId} does not support ${language}.`)
  if (session.conversationLanguage === language) return session
  if (session.phase === 'confirmed') {
    return {
      ...session,
      conversationLanguage: language,
      phase: 'review',
      finalConfirmation: null,
      generatedPdfSnapshot: null,
    }
  }
  return { ...session, conversationLanguage: language }
}

export function selectSessionQuestion(session: ConversationSession, fieldId: string): ConversationSession {
  if (session.phase === 'confirmed') return session
  const field = session.template.fields.find((item) => item.id === fieldId)
  if (!field || !isFieldApplicable(field, session.fieldStates)) throw new Error(`Field ${fieldId} is not an applicable question.`)
  return { ...session, phase: 'collecting', currentQuestionId: fieldId, pendingClarification: null }
}

export function endApplicationConversation(session: ConversationSession): ConversationSession {
  if (session.phase === 'confirmed') return session
  return { ...session, phase: 'review', currentQuestionId: null, pendingClarification: null }
}

export function reopenApplicationReview(session: ConversationSession): ConversationSession {
  if (session.phase !== 'confirmed') return session
  return { ...session, phase: 'review', finalConfirmation: null, generatedPdfSnapshot: null }
}

export function proposeValueCandidates(session: ConversationSession, proposals: readonly ValueCandidate[]): ConversationSession {
  let states = { ...session.fieldStates }
  const candidateIds = new Set(Object.values(states).flatMap((state) => state.candidates.map((candidate) => candidate.id)))
  for (const proposal of proposals) {
    if (candidateIds.has(proposal.id)) throw new Error(`Duplicate value candidate ID ${proposal.id}.`)
    candidateIds.add(proposal.id)
    const field = session.template.fields.find((item) => item.id === proposal.fieldId)
    if (!field || !isFieldApplicable(field, states)) throw new Error(`Candidate field ${proposal.fieldId} is not applicable.`)
    const normalized = normalizeAndValidateField(field, proposal.value, session.template.dateFormat, session.conversationLanguage)
    if (normalized.validation.status !== 'valid') throw new Error(`Candidate ${proposal.id} is invalid for ${proposal.fieldId}.`)
    if (proposal.evidence && proposal.evidence.validationStatus !== 'valid') {
      throw new Error(`Candidate ${proposal.id} has unresolved document validation.`)
    }
    const normalizedProposal: ValueCandidate = {
      ...proposal,
      value: normalized.value,
      evidence: proposal.evidence
        ? { ...proposal.evidence, normalizedValue: normalized.value }
        : undefined,
    }
    const state = states[field.id]
    const candidates = [...state.candidates, normalizedProposal]
    const conflictingValues = new Set(candidates.map((candidate) => candidate.value.trim()))
    const conflictsWithAnswer = state.value !== null && state.value.trim() !== normalized.value.trim()
    const hasConflict = conflictingValues.size > 1 || conflictsWithAnswer
    states = {
      ...states,
      [field.id]: {
        ...state,
        candidates,
        validation: hasConflict ? { status: 'ambiguous', message: null } : state.validation,
      },
    }
  }
  const conflictFieldId = Object.entries(states).find(([, state]) => state.validation.status === 'ambiguous')?.[0] ?? null
  return refreshSession({ ...session, fieldStates: states, ...invalidateConfirmation() }, {
    forceQuestionId: conflictFieldId,
    pendingClarification: conflictFieldId,
  })
}

export function acceptValueCandidate(session: ConversationSession, candidateId: string): ConversationSession {
  const entry = Object.entries(session.fieldStates).find(([, state]) => state.candidates.some((candidate) => candidate.id === candidateId))
  if (!entry) throw new Error(`Unknown value candidate ${candidateId}.`)
  const [fieldId, state] = entry
  const candidate = state.candidates.find((item) => item.id === candidateId)!
  const field = session.template.fields.find((item) => item.id === fieldId)!
  const normalized = normalizeAndValidateField(field, candidate.value, session.template.dateFormat, session.conversationLanguage)
  const validation = normalized.validation
  const acceptedCandidate: ValueCandidate = {
    ...candidate,
    value: normalized.value,
    evidence: candidate.evidence
      ? { ...candidate.evidence, normalizedValue: normalized.value }
      : undefined,
  }
  const accepted: ConversationFieldState = {
    value: normalized.value,
    originalTranscript: null,
    answered: validation.status === 'valid',
    skipped: false,
    validation,
    provenance: candidate.source,
    candidates: [],
    acceptedCandidate,
  }
  return triggerIncomeClarification(refreshSession({
    ...session,
    fieldStates: { ...session.fieldStates, [fieldId]: accepted },
    ...invalidateConfirmation(),
  }))
}

export function acceptValueCandidates(
  session: ConversationSession,
  proposals: readonly ValueCandidate[],
  replaceExistingFieldIds: readonly string[] = [],
): ConversationSession {
  if (!proposals.length) return session
  const candidateIds = new Set<string>()
  const fieldIds = new Set<string>()
  const replaceExisting = new Set(replaceExistingFieldIds)
  const normalizedProposals = proposals.map((proposal) => {
    const field = session.template.fields.find((item) => item.id === proposal.fieldId)
    if (!field || !isFieldApplicable(field, session.fieldStates)) throw new Error(`Candidate field ${proposal.fieldId} is not applicable.`)
    const normalized = normalizeAndValidateField(field, proposal.value, session.template.dateFormat, session.conversationLanguage)
    if (normalized.validation.status !== 'valid') throw new Error(`Candidate ${proposal.id} is invalid for ${proposal.fieldId}.`)
    return {
      ...proposal,
      value: normalized.value,
      evidence: proposal.evidence
        ? { ...proposal.evidence, normalizedValue: normalized.value }
        : undefined,
    }
  })
  for (const proposal of normalizedProposals) {
    if (candidateIds.has(proposal.id)) throw new Error(`Duplicate value candidate ID ${proposal.id}.`)
    if (fieldIds.has(proposal.fieldId)) throw new Error(`Bulk acceptance requires one selected candidate per field: ${proposal.fieldId}.`)
    candidateIds.add(proposal.id)
    fieldIds.add(proposal.fieldId)
    const state = session.fieldStates[proposal.fieldId]
    if (state?.value !== null && state?.value !== undefined && state.value.trim() !== proposal.value.trim() && !replaceExisting.has(proposal.fieldId)) {
      throw new Error(`Explicit replacement approval is required for ${proposal.fieldId}.`)
    }
  }
  if ([...replaceExisting].some((fieldId) => !fieldIds.has(fieldId))) {
    throw new Error('Replacement approval must target a selected candidate field.')
  }

  let next = proposeValueCandidates(session, normalizedProposals)
  for (const proposal of normalizedProposals) {
    const existing = session.fieldStates[proposal.fieldId]
    if (existing?.value !== null && existing?.value !== undefined && existing.value.trim() === proposal.value.trim()) continue
    next = acceptValueCandidate(next, proposal.id)
  }

  const cleanedStates: Record<string, ConversationFieldState> = { ...next.fieldStates }
  for (const [fieldId, state] of Object.entries(cleanedStates)) {
    if (!state.candidates.length) continue
    const field = session.template.fields.find((item) => item.id === fieldId)
    cleanedStates[fieldId] = {
      ...state,
      candidates: [],
      validation: state.value !== null && field
        ? validateField(field, state.value, session.template.dateFormat, session.conversationLanguage)
        : state.validation.status === 'ambiguous'
          ? { status: 'missing', message: null }
          : state.validation,
    }
  }
  return refreshSession({
    ...next,
    fieldStates: cleanedStates,
    ...invalidateConfirmation(),
  })
}

export async function collectValueCandidates(
  session: ConversationSession,
  provider: CandidateValueProvider,
  getCurrentSession: () => ConversationSession,
): Promise<ConversationSession> {
  const candidates = await provider.propose({ template: session.template, session })
  const current = getCurrentSession()
  if (current.sessionId !== session.sessionId || current !== session) return current
  return proposeValueCandidates(current, candidates)
}

export function isApplicationConfirmable(session: ConversationSession): boolean {
  return session.phase === 'review'
    && session.missingFieldIds.length === 0
    && session.invalidFieldIds.length === 0
    && session.ambiguousFieldIds.length === 0
    && (session.incomeReconciliation === null
      || (session.incomeReconciliation.status === 'ready' && session.incomeReconciliation.matchesDeclared === true))
    && (session.incomeWordsConsistency === null
      || (session.incomeWordsConsistency.status === 'ready' && session.incomeWordsConsistency.matchesAmount === true))
}

export function confirmApplication(session: ConversationSession): ConversationSession {
  if (!isApplicationConfirmable(session)) throw new Error('Resolve missing, invalid, ambiguous, or unreconciled fields before final confirmation.')
  const answers: Record<string, string> = {}
  const provenance: Record<string, ValueProvenance | null> = {}
  const documentEvidence: Record<string, OcrCandidateEvidence | null> = {}
  for (const field of session.template.fields) {
    const state = session.fieldStates[field.id]
    if (state?.answered && state.validation.status === 'valid' && state.value !== null) {
      answers[field.id] = state.value
      provenance[field.id] = state.provenance
      documentEvidence[field.id] = state.acceptedCandidate?.evidence ?? null
    }
  }
  const finalConfirmation: ApplicationConfirmation = Object.freeze({
    status: 'confirmed',
    answers: Object.freeze(answers),
    provenance: Object.freeze(provenance),
    documentEvidence: Object.freeze(documentEvidence),
  })
  return { ...session, phase: 'confirmed', currentQuestionId: null, pendingClarification: null, finalConfirmation }
}

export function attachGeneratedPdfSnapshot(session: ConversationSession, bytes: Uint8Array): ConversationSession {
  if (session.phase !== 'confirmed' || !session.finalConfirmation) throw new Error('Confirm the application before creating a PDF snapshot.')
  return { ...session, generatedPdfSnapshot: new Uint8Array(bytes) }
}

export function resetApplicationSession(session: ConversationSession): ConversationSession {
  return createApplicationSession(session.template, session.conversationLanguage)
}
