export interface ConversationSession {
  currentQuestionId: string | null
  draftAnswers: Record<string, string>
  validation: Record<string, 'missing' | 'valid' | 'invalid' | 'ambiguous'>
  pendingClarification: string | null
  progress: { completed: number; total: number }
  review: 'collecting' | 'review' | 'confirmed'
  confirmedSnapshot: Readonly<Record<string, string>> | null
}

export interface ConfirmedPdfAnswers {
  readonly status: 'confirmed'
  readonly answers: Readonly<Record<string, string>>
}

export function confirmPdfAnswers(answers: Readonly<Record<string, string>>): ConfirmedPdfAnswers {
  return Object.freeze({ status: 'confirmed', answers: Object.freeze({ ...answers }) })
}
