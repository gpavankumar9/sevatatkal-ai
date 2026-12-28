import { describe, expect, it } from 'vitest'
import { acceptValueCandidates, createApplicationSession } from '../../src/engine/application-session'
import { measureAcceptedOcrFields } from '../../src/engine/session-metrics'
import { fictionalDemoTemplate } from '../../src/templates/demo'

describe('OCR impact metrics', () => {
  it('counts unique completed fields and avoided questions separately from replacements', () => {
    const initial = createApplicationSession(fictionalDemoTemplate, 'en-US')
    const firstCandidate = { id: 'ocr-name-1', fieldId: 'name', value: 'Fictional Name', source: 'ocr' as const }
    const firstAccepted = acceptValueCandidates(initial, [firstCandidate])
    const firstImpact = measureAcceptedOcrFields([firstCandidate], initial, firstAccepted, [])
    expect(firstImpact).toEqual({ newlyCompletedFieldIds: ['name'], questionsAvoided: 1 })

    const replacement = { id: 'ocr-name-2', fieldId: 'name', value: 'Updated Fictional Name', source: 'ocr' as const }
    const replaced = acceptValueCandidates(firstAccepted, [replacement], ['name'])
    const replacementImpact = measureAcceptedOcrFields([replacement], firstAccepted, replaced, firstImpact.newlyCompletedFieldIds)
    expect(replacementImpact).toEqual({ newlyCompletedFieldIds: [], questionsAvoided: 0 })
  })
})
