import { describe, expect, it } from 'vitest'
import {
  acceptValueCandidate,
  attachGeneratedPdfSnapshot,
  confirmApplication,
  createApplicationSession,
  isApplicationConfirmable,
  proposeValueCandidates,
  resetApplicationSession,
  submitSessionAnswer,
  switchConversationLanguage,
  updateSessionField,
} from '../../src/engine/application-session'
import { parseIncomeAmount, reconcileAnnualIncome } from '../../src/engine/income-reconciliation'
import type { ConversationTemplate, ValueCandidate } from '../../src/engine/session-types'
import { fictionalDemoTemplate } from '../../src/templates/demo'

function answer(session: ReturnType<typeof createApplicationSession>, value: string) {
  return submitSessionAnswer(session, value, 'manual-text')
}

function conditionalTemplate(): ConversationTemplate {
  return {
    ...fictionalDemoTemplate,
    templateId: 'conditional-test',
    fields: [
      {
        id: 'has-business',
        label: { 'en-US': 'Has business' },
        question: { 'en-US': 'Do you have a business?' },
        help: { 'en-US': 'Choose yes or no.' },
        type: 'single-choice',
        required: 'required',
        classification: 'applicant',
        dependencies: [],
        choices: ['yes', 'no'],
      },
      {
        id: 'business-income',
        label: { 'en-US': 'Business income' },
        question: { 'en-US': 'What is the business income?' },
        help: { 'en-US': 'Enter the amount.' },
        type: 'currency',
        required: 'required',
        classification: 'conditional',
        dependencies: ['has-business'],
        conditions: [{ fieldId: 'has-business', operator: 'equals', value: 'yes' }],
        min: 0,
      },
    ],
  }
}

function incomeTemplate(): ConversationTemplate {
  const field = (id: string, type: 'currency' | 'calculated' = 'currency', classification: 'applicant' | 'calculated' = 'applicant') => ({
    id,
    label: { 'en-US': id },
    question: { 'en-US': `Enter ${id}.` },
    help: { 'en-US': 'Use a non-negative whole number.' },
    type,
    required: 'required' as const,
    classification,
    dependencies: [],
    min: 0,
  })
  return {
    ...fictionalDemoTemplate,
    templateId: 'income-test',
    fields: [
      field('declared'),
      field('land'),
      field('business'),
      field('salary'),
      field('wages'),
      field('other'),
      field('total', 'calculated', 'calculated'),
    ],
    incomeReconciliation: {
      categoryFieldIds: {
        landAndBuildings: 'land',
        business: 'business',
        combinedSalary: 'salary',
        dailyWages: 'wages',
        other: 'other',
      },
      declaredFieldId: 'declared',
      calculatedTotalFieldId: 'total',
    },
  }
}

describe('application session engine', () => {
  it('initializes with separate conversation and document languages and skips prepopulated fields', () => {
    const session = createApplicationSession(fictionalDemoTemplate, 'te-IN', {
      name: { value: 'కల్పిత పేరు', source: 'manual-text' },
    })
    expect(session.selectedTemplateId).toBe('fictional-demo')
    expect(session.conversationLanguage).toBe('te-IN')
    expect(session.documentLanguage).toBe('en-US')
    expect(session.currentQuestionId).toBe('location')
    expect(session.progress).toEqual({ completed: 1, total: 4 })
    const switched = switchConversationLanguage(session, 'hi-IN')
    expect(switched.conversationLanguage).toBe('hi-IN')
    expect(switched.documentLanguage).toBe('en-US')
    expect(switched.draftAnswers.name).toBe('కల్పిత పేరు')
  })

  it('validates input and automatically selects the next unanswered question', () => {
    let session = createApplicationSession(fictionalDemoTemplate, 'en-US')
    session = answer(session, 'Fictional Person')
    expect(session.currentQuestionId).toBe('location')
    session = answer(session, 'Hyderabad')
    expect(session.currentQuestionId).toBe('age')
    session = answer(session, '१२')
    expect(session.draftAnswers.age).toBe('१२')
    expect(session.currentQuestionId).toBe('income')
    session = answer(session, '-1')
    expect(session.currentQuestionId).toBe('income')
    expect(session.invalidFieldIds).toContain('income')
    session = answer(session, '0')
    expect(session.phase).toBe('review')
    expect(session.progress).toEqual({ completed: 4, total: 4 })
  })

  it('asks conditional questions only when their condition is met', () => {
    let session = createApplicationSession(conditionalTemplate(), 'en-US')
    session = answer(session, 'no')
    expect(session.phase).toBe('review')
    expect(session.progress).toEqual({ completed: 1, total: 1 })

    session = createApplicationSession(conditionalTemplate(), 'en-US')
    session = answer(session, 'yes')
    expect(session.currentQuestionId).toBe('business-income')
    session = answer(session, '0')
    expect(session.phase).toBe('review')
    session = updateSessionField(session, 'has-business', 'no')
    expect(session.fieldStates['business-income']?.value).toBeNull()
    expect(session.progress.total).toBe(1)
  })

  it('keeps conflicting candidate values as proposals until explicitly resolved', () => {
    let session = createApplicationSession(fictionalDemoTemplate, 'en-US', {
      name: { value: 'Alice Example', source: 'manual-text' },
    })
    const proposals: ValueCandidate[] = [
      { id: 'candidate-name', fieldId: 'name', value: 'Bob Example', source: 'ocr', confidence: 0.9 },
    ]
    session = proposeValueCandidates(session, proposals)
    expect(session.draftAnswers.name).toBe('Alice Example')
    expect(session.ambiguousFieldIds).toContain('name')
    session = acceptValueCandidate(session, 'candidate-name')
    expect(session.draftAnswers.name).toBe('Bob Example')
    expect(session.provenance.name).toBe('ocr')
  })

  it('allows corrections after confirmation and invalidates confirmation and PDF bytes', () => {
    let session = createApplicationSession(fictionalDemoTemplate, 'en-US')
    for (const value of ['Alice Example', 'Boston', '45', '0']) session = answer(session, value)
    session = confirmApplication(session)
    session = attachGeneratedPdfSnapshot(session, new Uint8Array([1, 2, 3]))
    expect(session.generatedPdfSnapshot).toEqual(new Uint8Array([1, 2, 3]))
    session = updateSessionField(session, 'name', 'Updated Example')
    expect(session.phase).toBe('review')
    expect(session.finalConfirmation).toBeNull()
    expect(session.generatedPdfSnapshot).toBeNull()
    expect(isApplicationConfirmable(session)).toBe(true)
  })

  it('requires review completion and resets all applicant values in memory', () => {
    let session = createApplicationSession(fictionalDemoTemplate, 'hi-IN')
    expect(isApplicationConfirmable(session)).toBe(false)
    session = answer(session, 'नमूना नाम')
    session = resetApplicationSession(session)
    expect(session.conversationLanguage).toBe('hi-IN')
    expect(session.draftAnswers).toEqual({})
    expect(session.currentQuestionId).toBe('name')
  })
})

describe('income reconciliation', () => {
  it('distinguishes missing from explicit zero and normalizes Indian digit groupings', () => {
    expect(parseIncomeAmount('')).toEqual({ status: 'missing', amount: null })
    expect(parseIncomeAmount('०')).toEqual({ status: 'valid', amount: 0 })
    expect(parseIncomeAmount('౧,౨౩,౪౫౬')).toEqual({ status: 'valid', amount: 123456 })
    expect(parseIncomeAmount('₹ 1,23,456')).toEqual({ status: 'valid', amount: 123456 })
    expect(parseIncomeAmount('-1').status).toBe('invalid')
    expect(parseIncomeAmount('1,2,34').status).toBe('invalid')
    expect(parseIncomeAmount('9007199254740992').status).toBe('invalid')
  })

  it('calculates only when all applicable categories are known and compares without overwriting', () => {
    const categories = {
      landAndBuildings: { value: '200', applicable: true },
      business: { value: '0', applicable: true },
      combinedSalary: { value: '500', applicable: true },
      dailyWages: { value: null, applicable: false },
      other: { value: '100', applicable: true },
    }
    const result = reconcileAnnualIncome({ categories, declaredAnnualIncome: '900' })
    expect(result.calculatedTotal).toBe(800)
    expect(result.matchesDeclared).toBe(false)
    expect(result.discrepancy).toBe(-100)
    expect(reconcileAnnualIncome({ categories: { ...categories, other: { value: null, applicable: true } }, declaredAnnualIncome: '900' }).calculatedTotal).toBeNull()
  })

  it('asks once to clarify a declared-income discrepancy and blocks confirmation until reconciled', () => {
    let session = createApplicationSession(incomeTemplate(), 'en-US')
    for (const value of ['1000', '200', '0', '500', '100', '100']) session = answer(session, value)
    expect(session.currentQuestionId).toBe('declared')
    expect(session.pendingClarification).toBe('income-discrepancy')
    expect(session.fieldStates.declared?.value).toBe('1000')
    expect(session.incomeReconciliation?.calculatedTotal).toBe(900)
    session = answer(session, '1000')
    expect(session.phase).toBe('review')
    expect(isApplicationConfirmable(session)).toBe(false)
    session = updateSessionField(session, 'other', '200')
    expect(session.incomeReconciliation?.matchesDeclared).toBe(true)
    expect(isApplicationConfirmable(session)).toBe(true)
  })
})
