import type { InterfaceLanguage } from '../i18n'
import type { IncomeCategory, IncomeReconciliationResult } from './income-reconciliation'
import type { RegionalDateFormat } from './date-normalization'

export type ValueProvenance = 'voice' | 'manual-text' | 'ocr' | 'calculated'
export type ValidationStatus = 'missing' | 'valid' | 'invalid' | 'ambiguous'
export type SessionClassification = 'applicant' | 'conditional' | 'calculated' | 'declaration' | 'signature' | 'official' | 'outside-mvp'
export type LocalizedText = Partial<Record<InterfaceLanguage, string>>

export interface FieldCondition {
  fieldId: string
  operator: 'equals' | 'not-equals' | 'present' | 'positive'
  value?: string
}

export interface ConversationFieldDefinition {
  id: string
  documentField?: 'name' | 'dateOfBirth' | 'gender' | 'houseNumber' | 'district' | 'pinCode' | 'mandal' | 'village' | 'rationCardNumber' | 'familyHeadName'
  label: LocalizedText
  question: LocalizedText
  help: LocalizedText
  type: 'text' | 'number' | 'currency' | 'date' | 'boolean' | 'single-choice' | 'multiple-choice' | 'address' | 'phone' | 'email' | 'calculated'
  required: 'required' | 'optional' | 'unknown'
  classification: SessionClassification
  dependencies: readonly string[]
  conditions?: readonly FieldCondition[]
  choices?: readonly string[]
  choiceLabels?: Readonly<Record<string, LocalizedText>>
  choiceAliases?: Readonly<Record<string, readonly string[]>>
  dateKind?: 'date-of-birth'
  questionId?: string
  audio?: Partial<Record<InterfaceLanguage, string>>
  min?: number
  max?: number
  skippable?: 'yes' | 'no' | 'unknown'
}

export interface IncomeReconciliationConfig {
  categoryFieldIds: Readonly<Record<IncomeCategory, string>>
  declaredFieldId: string
  calculatedTotalFieldId: string
}

export interface IncomeWordsConsistencyConfig {
  amountFieldId: string
  wordsFieldId: string
  languages?: readonly InterfaceLanguage[]
}

export interface IncomeWordsConsistencyResult {
  status: 'incomplete' | 'invalid' | 'ready'
  matchesAmount: boolean | null
  parsedAmount: number | null
}

export interface DateAgeConsistencyConfig {
  dateOfBirthFieldId: string
  ageFieldId: string
  mode: 'derive' | 'validate'
}

export interface ConversationTemplate {
  templateId: string
  title: LocalizedText
  documentLanguage: InterfaceLanguage
  dateFormat: RegionalDateFormat
  currencyCode?: string
  autoCalculateDeclaredIncome?: boolean
  interactionLanguages: readonly InterfaceLanguage[]
  fields: readonly ConversationFieldDefinition[]
  incomeReconciliation?: IncomeReconciliationConfig
  incomeWordsConsistency?: IncomeWordsConsistencyConfig
  dateAgeConsistency?: DateAgeConsistencyConfig
}

export interface ValueValidation {
  status: ValidationStatus
  message: string | null
}

export interface OcrCandidateEvidence {
  sourceType: 'ocr'
  originalValue: string
  normalizedValue: string
  sourceDocumentId: string
  ocrRunId: string
  validationStatus: ValidationStatus
  documentConfidence: { scope: 'document'; score: number } | null
  editedByUser: boolean
}

export interface ValueCandidate {
  id: string
  fieldId: string
  value: string
  source: ValueProvenance
  confidence?: number
  evidence?: OcrCandidateEvidence
}

export interface ConversationFieldState {
  value: string | null
  originalTranscript: string | null
  answered: boolean
  skipped: boolean
  validation: ValueValidation
  provenance: ValueProvenance | null
  candidates: readonly ValueCandidate[]
  acceptedCandidate: ValueCandidate | null
}

export interface CandidateValueContext {
  template: ConversationTemplate
  session: Readonly<ConversationSession>
}

export interface CandidateValueProvider {
  propose(context: CandidateValueContext): readonly ValueCandidate[] | Promise<readonly ValueCandidate[]>
}

export interface ApplicationConfirmation {
  readonly status: 'confirmed'
  readonly answers: Readonly<Record<string, string>>
  readonly provenance: Readonly<Record<string, ValueProvenance | null>>
  readonly documentEvidence: Readonly<Record<string, OcrCandidateEvidence | null>>
}

export interface ConversationSession {
  readonly sessionId: string
  readonly selectedTemplateId: string
  readonly template: ConversationTemplate
  readonly conversationLanguage: InterfaceLanguage
  readonly documentLanguage: InterfaceLanguage
  readonly fieldStates: Readonly<Record<string, ConversationFieldState>>
  readonly draftAnswers: Readonly<Record<string, string>>
  readonly validation: Readonly<Record<string, ValueValidation>>
  readonly provenance: Readonly<Record<string, ValueProvenance | null>>
  readonly currentQuestionId: string | null
  readonly missingFieldIds: readonly string[]
  readonly invalidFieldIds: readonly string[]
  readonly ambiguousFieldIds: readonly string[]
  readonly progress: Readonly<{ completed: number; total: number }>
  readonly phase: 'collecting' | 'review' | 'confirmed'
  readonly pendingClarification: string | null
  readonly incomeReconciliation: IncomeReconciliationResult | null
  readonly incomeWordsConsistency: IncomeWordsConsistencyResult | null
  readonly incomeClarificationRequested: boolean
  readonly finalConfirmation: ApplicationConfirmation | null
  readonly generatedPdfSnapshot: Uint8Array | null
}

export interface ConfirmedPdfAnswers {
  readonly status: 'confirmed'
  readonly answers: Readonly<Record<string, string>>
}

export function confirmPdfAnswers(answers: Readonly<Record<string, string>>): ConfirmedPdfAnswers {
  return Object.freeze({ status: 'confirmed', answers: Object.freeze({ ...answers }) })
}
