import type { InterfaceLanguage } from '../i18n'
import { normalizeIndianDigits, parseIncomeAmount, reconcileAnnualIncome, type IncomeCategory, type IncomeReconciliationResult } from './income-reconciliation'
import type { CompleteTemplate } from './form-contract'
import { validateValue } from './validation'
import type {
  ApplicationConfirmation,
  CandidateValueProvider,
  ConversationFieldDefinition,
  ConversationFieldState,
  ConversationSession,
  ConversationTemplate,
  ValueCandidate,
  ValueProvenance,
  ValueValidation,
} from './session-types'

export type InitialSessionValues = Readonly<Record<string, { value: string; source: ValueProvenance }>>

function fieldState(value: string | null, answered: boolean, source: ValueProvenance | null, validation: ValueValidation): ConversationFieldState {
  return { value, answered, skipped: false, provenance: source, validation, candidates: [] }
}

function initialFieldState(): ConversationFieldState {
  return fieldState(null, false, null, { status: 'missing', message: null })
}

export function localizedText(value: ConversationFieldDefinition['label'] | ConversationTemplate['title'], language: InterfaceLanguage): string {
  return value[language] ?? value['en-US'] ?? Object.values(value).find((text): text is string => Boolean(text)) ?? ''
}

export function conversationTemplateFromComplete(template: CompleteTemplate): ConversationTemplate {
  return {
    templateId: template.templateId,
    title: { 'en-US': template.title },
    documentLanguage: template.documentLanguage,
    interactionLanguages: template.interactionLanguages,
    fields: template.fields.map((field) => ({
      id: field.id,
      label: field.label,
      question: field.question,
      help: field.help,
      type: field.type,
      required: field.required,
      classification: field.classification,
      dependencies: field.dependencies,
      conditions: field.conditions,
      choices: field.choices,
      min: field.validation?.min,
      max: field.validation?.max,
      skippable: field.conversation?.skippable,
    })),
    incomeReconciliation: template.incomeReconciliation,
  }
}

function validateField(field: ConversationFieldDefinition, rawValue: string): ValueValidation {
  const value = normalizeIndianDigits(rawValue.trim())
  if (field.type === 'currency') {
    const parsed = parseIncomeAmount(value)
    if (parsed.status === 'missing') return field.required === 'optional'
      ? { status: 'valid', message: null }
      : { status: 'missing', message: null }
    if (parsed.status === 'invalid') return { status: 'invalid', message: parsed.message }
    if ((field.min !== undefined && parsed.amount < field.min) || (field.max !== undefined && parsed.amount > field.max)) {
      return { status: 'invalid', message: 'Amount is outside the permitted range.' }
    }
    return { status: 'valid', message: null }
  }
  const result = validateValue(value, {
    required: field.required !== 'optional',
    numeric: field.type === 'number',
    min: field.min,
    max: field.max,
    choices: field.choices,
  })
  return { status: result.status, message: result.status === 'valid' ? null : result.message }
}

function isFieldAnswered(state: ConversationFieldState): boolean {
  return state.answered && (state.validation.status === 'valid' || state.skipped)
}

function conditionMatches(condition: NonNullable<ConversationFieldDefinition['conditions']>[number], states: Readonly<Record<string, ConversationFieldState>>): boolean {
  const dependency = states[condition.fieldId]
  if (!dependency || dependency.validation.status !== 'valid' || !dependency.answered || dependency.value === null) return false
  const present = dependency.value.trim().length > 0
  if (condition.operator === 'present') return present
  if (condition.operator === 'equals') return dependency.value === condition.value
  return dependency.value !== condition.value
}

export function isFieldApplicable(field: ConversationFieldDefinition, states: Readonly<Record<string, ConversationFieldState>>): boolean {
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
  const result = reconcileAnnualIncome({
    categories: categoryInputs,
    declaredAnnualIncome: declared?.answered && declared.validation.status === 'valid' ? declared.value : null,
  })

  const totalField = states[config.calculatedTotalFieldId]
  if (totalField) {
    states[config.calculatedTotalFieldId] = result.calculatedTotal === null
      ? initialFieldState()
      : fieldState(String(result.calculatedTotal), true, 'calculated', { status: 'valid', message: null })
  }
  return result
}

function refreshSession(
  session: Omit<ConversationSession, 'draftAnswers' | 'validation' | 'provenance' | 'missingFieldIds' | 'invalidFieldIds' | 'ambiguousFieldIds' | 'progress' | 'incomeReconciliation'>,
  options: { forceQuestionId?: string | null; pendingClarification?: string | null; keepReview?: boolean } = {},
): ConversationSession {
  const states: Record<string, ConversationFieldState> = { ...session.fieldStates }
  const definitions = new Map(session.template.fields.map((field) => [field.id, field]))
  const applicable = session.template.fields.filter((field) => isFieldApplicable(field, states))
  const applicableIds = new Set(applicable.map((field) => field.id))

  for (const [id, state] of Object.entries(states)) {
    const field = definitions.get(id)
    if (field && field.classification !== 'calculated' && !applicableIds.has(id) && (state.value !== null || state.candidates.length > 0)) {
      states[id] = initialFieldState()
    }
  }

  const incomeReconciliation = reconcileTemplateIncome(session.template, states)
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
    const validation = validateField(field, initial.value)
    fieldStates[fieldId] = fieldState(initial.value, validation.status === 'valid', initial.source, validation)
  }

  return refreshSession({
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

export function submitSessionAnswer(session: ConversationSession, value: string, source: 'voice' | 'manual-text'): ConversationSession {
  if (session.phase !== 'collecting' || !session.currentQuestionId) return session
  const field = session.template.fields.find((item) => item.id === session.currentQuestionId)
  if (!field) throw new Error(`Unknown current question ${session.currentQuestionId}.`)

  const validation = validateField(field, value)
  const state = fieldState(validation.status === 'valid' ? value.trim() : value, validation.status === 'valid', validation.status === 'valid' && value.trim() ? source : null, validation)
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
    answered: true,
    skipped: true,
    validation: { status: 'valid', message: null },
    provenance: null,
    candidates: [],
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
  const validation = validateField(field, value)
  const previous = session.fieldStates[fieldId]
  const state: ConversationFieldState = {
    value: value.trim(),
    answered: validation.status === 'valid',
    skipped: false,
    validation,
    provenance: value.trim() ? 'manual-text' : null,
    candidates: [],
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
  if (session.phase === 'confirmed' || session.conversationLanguage === language) return session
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
  for (const proposal of proposals) {
    const field = session.template.fields.find((item) => item.id === proposal.fieldId)
    if (!field || !isFieldApplicable(field, states)) throw new Error(`Candidate field ${proposal.fieldId} is not applicable.`)
    const validation = validateField(field, proposal.value)
    if (validation.status !== 'valid') throw new Error(`Candidate ${proposal.id} is invalid for ${proposal.fieldId}.`)
    const state = states[field.id]
    const candidates = [...state.candidates, proposal]
    const conflictingValues = new Set(candidates.map((candidate) => candidate.value.trim()))
    const conflictsWithAnswer = state.answered && state.value !== proposal.value.trim()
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
  const validation = validateField(field, candidate.value)
  const accepted: ConversationFieldState = {
    value: candidate.value.trim(),
    answered: validation.status === 'valid',
    skipped: false,
    validation,
    provenance: candidate.source,
    candidates: [],
  }
  return triggerIncomeClarification(refreshSession({
    ...session,
    fieldStates: { ...session.fieldStates, [fieldId]: accepted },
    ...invalidateConfirmation(),
  }))
}

export async function collectValueCandidates(session: ConversationSession, provider: CandidateValueProvider): Promise<ConversationSession> {
  const candidates = await provider.propose({ template: session.template, session })
  return proposeValueCandidates(session, candidates)
}

export function isApplicationConfirmable(session: ConversationSession): boolean {
  return session.phase === 'review'
    && session.missingFieldIds.length === 0
    && session.invalidFieldIds.length === 0
    && session.ambiguousFieldIds.length === 0
    && session.incomeReconciliation?.matchesDeclared !== false
}

export function confirmApplication(session: ConversationSession): ConversationSession {
  if (!isApplicationConfirmable(session)) throw new Error('Resolve missing, invalid, ambiguous, or unreconciled fields before final confirmation.')
  const answers: Record<string, string> = {}
  const provenance: Record<string, ValueProvenance | null> = {}
  for (const field of session.template.fields) {
    const state = session.fieldStates[field.id]
    if (state?.answered && state.validation.status === 'valid' && state.value !== null) {
      answers[field.id] = state.value
      provenance[field.id] = state.provenance
    }
  }
  const finalConfirmation: ApplicationConfirmation = Object.freeze({
    status: 'confirmed',
    answers: Object.freeze(answers),
    provenance: Object.freeze(provenance),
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
