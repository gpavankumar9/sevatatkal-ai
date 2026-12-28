import type { ConversationSession, ValueCandidate } from './session-types'

function isAnswered(session: ConversationSession, fieldId: string): boolean {
  const state = session.fieldStates[fieldId]
  return Boolean(state?.answered && (state.validation.status === 'valid' || state.skipped))
}

export function measureAcceptedOcrFields(
  candidates: readonly ValueCandidate[],
  previous: ConversationSession,
  next: ConversationSession,
  previouslyCompletedFieldIds: readonly string[],
): { newlyCompletedFieldIds: string[]; questionsAvoided: number } {
  const uniqueCandidateFieldIds = [...new Set(candidates.map((candidate) => candidate.fieldId))]
  const completed = new Set(previouslyCompletedFieldIds)
  const newlyCompletedFieldIds = uniqueCandidateFieldIds.filter((fieldId) => !completed.has(fieldId))
  const questionsAvoided = uniqueCandidateFieldIds.filter((fieldId) => {
    const field = previous.template.fields.find((item) => item.id === fieldId)
    return field?.required !== 'optional' && !isAnswered(previous, fieldId) && isAnswered(next, fieldId)
  }).length
  return { newlyCompletedFieldIds, questionsAvoided }
}
