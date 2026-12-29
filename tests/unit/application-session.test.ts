import { describe, expect, it } from 'vitest'
import {
  acceptValueCandidate,
  acceptValueCandidates,
  attachGeneratedPdfSnapshot,
  calculateAgeOnDate,
  collectValueCandidates,
  confirmApplication,
  createApplicationSession,
  isFieldApplicable,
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
import { createTelanganaConversationDemoTemplate, createTelanganaIncomeJourneyTemplate } from '../../src/templates/telangana/conversation-demo'
import { telanganaIncomeTemplate } from '../../src/templates/telangana/income-certificate'

const telanganaConversationDemoTemplate = createTelanganaConversationDemoTemplate(telanganaIncomeTemplate)

function answer(session: ReturnType<typeof createApplicationSession>, value: string) {
  return submitSessionAnswer(session, value, 'manual-text')
}

function completeDemo(session: ReturnType<typeof createApplicationSession>) {
  for (const value of ['Alice Example', '1992-02-14', 'Woman', '17', 'Demo District', '000000', 'Boston', '0']) {
    session = answer(session, value)
  }
  return session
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
  it('does not configure owner-withdrawn Telugu recordings', () => {
    expect(telanganaConversationDemoTemplate.fields.every((field) => field.audio?.['te-IN'] === undefined)).toBe(true)
  })

  it('initializes with separate conversation and document languages and skips prepopulated fields', () => {
    const session = createApplicationSession(fictionalDemoTemplate, 'te-IN', {
      name: { value: 'కల్పిత పేరు', source: 'manual-text' },
    })
    expect(session.selectedTemplateId).toBe('fictional-demo')
    expect(session.conversationLanguage).toBe('te-IN')
    expect(session.documentLanguage).toBe('en-US')
    expect(session.currentQuestionId).toBe('dateOfBirth')
    expect(session.progress).toEqual({ completed: 1, total: 8 })
    const switched = switchConversationLanguage(session, 'hi-IN')
    expect(switched.conversationLanguage).toBe('hi-IN')
    expect(switched.documentLanguage).toBe('en-US')
    expect(switched.draftAnswers.name).toBe('కల్పిత పేరు')
  })

  it('validates input and automatically selects the next unanswered question', () => {
    let session = createApplicationSession(fictionalDemoTemplate, 'en-US')
    session = answer(session, 'Fictional Person')
    expect(session.currentQuestionId).toBe('dateOfBirth')
    session = answer(session, '1992-02-14')
    expect(session.currentQuestionId).toBe('gender')
    session = answer(session, 'Woman')
    session = answer(session, '17')
    session = answer(session, 'Demo District')
    session = answer(session, '000000')
    session = answer(session, 'Hyderabad')
    expect(session.currentQuestionId).toBe('income')
    session = answer(session, '-1')
    expect(session.currentQuestionId).toBe('income')
    expect(session.invalidFieldIds).toContain('income')
    session = answer(session, '0')
    expect(session.phase).toBe('review')
    expect(session.progress).toEqual({ completed: 8, total: 8 })
  })

  it('rejects future birth dates and derives a read-only age from a valid date', () => {
    const birthDate = '2000-01-01'
    const session = createApplicationSession(fictionalDemoTemplate, 'en-US', {
      dateOfBirth: { value: birthDate, source: 'manual-text' },
    })
    expect(session.draftAnswers.age).toBe(String(calculateAgeOnDate(birthDate, new Date())))
    expect(session.provenance.age).toBe('calculated')
    expect(session.progress.total).toBe(8)
    expect(() => updateSessionField(session, 'age', '25')).toThrow('not editable')

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const futureBirthDate = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
    const invalid = createApplicationSession(fictionalDemoTemplate, 'en-US', {
      dateOfBirth: { value: futureBirthDate, source: 'manual-text' },
    })
    expect(invalid.validation.dateOfBirth).toMatchObject({ status: 'invalid' })
    expect(invalid.missingFieldIds).toContain('dateOfBirth')
    expect(invalid.draftAnswers.age).toBeUndefined()
  })

  it('normalizes regional DOB and spoken PIN values while retaining the original voice transcript', () => {
    const fields = telanganaConversationDemoTemplate.fields.filter((field) => ['date-of-birth', 'pin-code'].includes(field.id))
    const template: ConversationTemplate = { ...telanganaConversationDemoTemplate, templateId: 'regional-input-test', fields }
    let session = createApplicationSession(template, 'te-IN')
    session = submitSessionAnswer(session, '14 February 1992', 'voice')
    expect(session.draftAnswers['date-of-birth']).toBe('1992-02-14')
    expect(session.fieldStates['date-of-birth']?.originalTranscript).toBe('14 February 1992')
    expect(session.currentQuestionId).toBe('pin-code')

    session = submitSessionAnswer(session, 'ఐదు సున్నా సున్నా సున్నా ఐదు ఎనిమిది', 'voice')
    expect(session.draftAnswers['pin-code']).toBe('500058')
    expect(session.fieldStates['pin-code']?.originalTranscript).toBe('ఐదు సున్నా సున్నా సున్నా ఐదు ఎనిమిది')
    expect(session.phase).toBe('review')

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const futureValue = `${String(tomorrow.getDate()).padStart(2, '0')}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${tomorrow.getFullYear()}`
    const future = submitSessionAnswer(createApplicationSession(template, 'te-IN'), futureValue, 'manual-text')
    expect(future.validation['date-of-birth']).toMatchObject({ status: 'invalid' })
  })

  it.each([
    ['en-US', 'five lakh fifty-eight'],
    ['te-IN', 'ఐదు లక్షల యాభై ఎనిమిది'],
  ] as const)('keeps the raw %s PIN transcript separate from its normalized value', (language, transcript) => {
    const fields = telanganaConversationDemoTemplate.fields.filter((field) => field.id === 'pin-code')
    const template: ConversationTemplate = { ...telanganaConversationDemoTemplate, templateId: `pin-${language}`, fields }
    const session = submitSessionAnswer(createApplicationSession(template, language), transcript, 'voice')

    expect(session.fieldStates['pin-code']?.originalTranscript).toBe(transcript)
    expect(session.fieldStates['pin-code']?.value).toBe('500058')
    expect(session.fieldStates['pin-code']?.validation.status).toBe('valid')
  })

  it.each([
    ['en-US', 'five hundred fifty-eight', 'five lakh fifty-eight'],
    ['te-IN', 'ఐదు వందల యాభై ఎనిమిది', 'ఐదు లక్షల యాభై ఎనిమిది'],
  ] as const)('does not pad an incomplete %s PIN transcript', (language, transcript, retryMessage) => {
    const fields = telanganaConversationDemoTemplate.fields.filter((field) => field.id === 'pin-code')
    const template: ConversationTemplate = { ...telanganaConversationDemoTemplate, templateId: `incomplete-pin-${language}`, fields }
    const session = submitSessionAnswer(createApplicationSession(template, language), transcript, 'voice')
    const state = session.fieldStates['pin-code']

    expect(state?.originalTranscript).toBe(transcript)
    expect(state?.value).toBe(transcript)
    expect(state?.validation.status).toBe('invalid')
    expect(state?.validation.message).toContain(retryMessage)
  })

  it.each([
    ['en-US', 'WOMEN! ', 'Woman'],
    ['te-IN', 'నేను మహిళను.', 'Woman'],
    ['hi-IN', 'मैं पुरुष हूँ।', 'Man'],
    ['hi-IN', 'औरतों', 'Woman'],
    ['te-IN', 'పురుషుడిని', 'Man'],
  ] as const)('canonicalizes explicit %s gender answer %s', (language, spokenAnswer, expected) => {
    const genderField = fictionalDemoTemplate.fields.find((field) => field.id === 'gender')
    if (!genderField) throw new Error('Expected the fictional template to include a gender question.')
    const template: ConversationTemplate = { ...fictionalDemoTemplate, templateId: `gender-${language}`, fields: [genderField] }
    const session = submitSessionAnswer(createApplicationSession(template, language), spokenAnswer, 'voice')

    expect(session.fieldStates.gender?.value).toBe(expected)
    expect(session.fieldStates.gender?.validation.status).toBe('valid')
    expect(session.fieldStates.gender?.originalTranscript).toBe(spokenAnswer)
  })

  it('does not infer a gender choice from unrelated text', () => {
    const genderField = fictionalDemoTemplate.fields.find((field) => field.id === 'gender')
    if (!genderField) throw new Error('Expected the fictional template to include a gender question.')
    const template: ConversationTemplate = { ...fictionalDemoTemplate, templateId: 'gender-no-inference', fields: [genderField] }
    const session = submitSessionAnswer(createApplicationSession(template, 'en-US'), 'Alex Example', 'voice')
    expect(session.fieldStates.gender?.validation.status).toBe('invalid')
  })

  it.each([
    ['en-US', 'fifty thousand rupees'],
    ['en-US', '50 thousand'],
    ['en-US', 'Rs 50000'],
    ['en-US', 'INR 50000'],
    ['en-US', '₹50,000'],
    ['te-IN', 'యాభై వేల రూపాయలు'],
    ['hi-IN', 'पचास हजार रुपये'],
    ['en-US', 'fifty వేల rupees'],
  ] as const)('normalizes a %s income response: %s', (language, spokenAmount) => {
    const incomeField = fictionalDemoTemplate.fields.find((field) => field.id === 'income')
    if (!incomeField) throw new Error('Expected the fictional template to include an income question.')
    const template: ConversationTemplate = { ...fictionalDemoTemplate, templateId: `income-${language}`, fields: [incomeField] }
    const session = submitSessionAnswer(createApplicationSession(template, language), spokenAmount, 'voice')

    expect(session.fieldStates.income?.value).toBe('50000')
    expect(session.fieldStates.income?.validation.status).toBe('valid')
    expect(session.fieldStates.income?.originalTranscript).toBe(spokenAmount)
  })

  it('uses recognition alternatives only when they identify one consistent complete PIN', () => {
    const fields = telanganaConversationDemoTemplate.fields.filter((field) => field.id === 'pin-code')
    const template: ConversationTemplate = { ...telanganaConversationDemoTemplate, templateId: 'pin-alternatives', fields }
    const session = createApplicationSession(template, 'en-US')

    const recovered = submitSessionAnswer(session, '558', 'voice', { alternatives: ['five lakh fifty-eight'] })
    expect(recovered.fieldStates['pin-code']?.originalTranscript).toBe('558')
    expect(recovered.fieldStates['pin-code']?.value).toBe('500058')
    expect(recovered.fieldStates['pin-code']?.validation.status).toBe('valid')

    const conflict = submitSessionAnswer(session, 'five lakh fifty-eight', 'voice', { alternatives: ['five zero zero zero five nine'] })
    expect(conflict.fieldStates['pin-code']?.validation.status).toBe('ambiguous')
    expect(conflict.fieldStates['pin-code']?.value).toBe('five lakh fifty-eight')
  })

  it('asks for a retry on incomplete PINs and never pads ungrouped digits', () => {
    const fields = telanganaConversationDemoTemplate.fields.filter((field) => field.id === 'pin-code')
    const template: ConversationTemplate = { ...telanganaConversationDemoTemplate, templateId: 'pin-incomplete', fields }
    const session = createApplicationSession(template, 'en-US')

    const grouped = submitSessionAnswer(session, '5,58', 'voice')
    expect(grouped.fieldStates['pin-code']?.validation.status).toBe('invalid')
    const incomplete = submitSessionAnswer(session, '558', 'voice')
    expect(incomplete.fieldStates['pin-code']?.validation.status).toBe('invalid')
    expect(incomplete.fieldStates['pin-code']?.value).toBe('558')
  })

  it('rejects manually entered PIN codes that are not exactly six digits', () => {
    let session = completeDemo(createApplicationSession(fictionalDemoTemplate, 'en-US'))
    session = updateSessionField(session, 'pinCode', '12345')
    expect(session.validation.pinCode.status).toBe('invalid')
    expect(session.validation.pinCode.message).toContain('five zero zero zero five eight')
    expect(session.validation.pinCode.message).toContain('I will not add missing digits')
    expect(isApplicationConfirmable(session)).toBe(false)
  })

  it('validates age against date of birth when a template requires both values', () => {
    const ageTemplate: ConversationTemplate = {
      ...fictionalDemoTemplate,
      templateId: 'age-consistency-test',
      fields: fictionalDemoTemplate.fields.map((field) => field.id === 'age'
        ? { ...field, type: 'number', required: 'required', classification: 'applicant' }
        : field),
      dateAgeConsistency: { dateOfBirthFieldId: 'dateOfBirth', ageFieldId: 'age', mode: 'validate' },
    }
    const dateOfBirth = '2000-01-01'
    const expectedAge = calculateAgeOnDate(dateOfBirth, new Date())
    if (expectedAge === null) throw new Error('Expected a valid fictional date of birth.')
    const matching = createApplicationSession(ageTemplate, 'en-US', {
      dateOfBirth: { value: dateOfBirth, source: 'manual-text' },
      age: { value: String(expectedAge), source: 'manual-text' },
    })
    expect(matching.validation.age).toMatchObject({ status: 'valid' })

    const mismatch = createApplicationSession(ageTemplate, 'en-US', {
      dateOfBirth: { value: dateOfBirth, source: 'manual-text' },
      age: { value: String(expectedAge + 1), source: 'manual-text' },
    })
    expect(mismatch.validation.age).toMatchObject({ status: 'invalid' })
    expect(mismatch.invalidFieldIds).toContain('age')
    expect(mismatch.missingFieldIds).toContain('age')
    const correctedDate = updateSessionField(mismatch, 'dateOfBirth', '1999-01-01')
    expect(correctedDate.validation.age).toMatchObject({ status: 'valid' })
    expect(correctedDate.invalidFieldIds).not.toContain('age')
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

  it('canonicalizes Telugu conditional-income answers and counts no-income categories only after explicit no', () => {
    let session = createApplicationSession(telanganaConversationDemoTemplate, 'te-IN')
    session = updateSessionField(session, 'business-income-present', 'కాదు')
    expect(session.fieldStates['business-income-present']?.value).toBe('no')
    expect(isFieldApplicable(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'business-income')!, session.fieldStates)).toBe(false)
    expect(session.incomeReconciliation?.categories.business).toEqual({ status: 'valid', amount: 0 })

    session = updateSessionField(session, 'business-income-present', 'అవును')
    expect(session.fieldStates['business-income-present']?.value).toBe('yes')
    expect(isFieldApplicable(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'business-income')!, session.fieldStates)).toBe(true)
    expect(session.incomeReconciliation?.categories.business.status).toBe('missing')

    session = updateSessionField(session, 'business-income', '0')
    expect(isFieldApplicable(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'business-description')!, session.fieldStates)).toBe(false)
    session = updateSessionField(session, 'business-income', '100')
    expect(isFieldApplicable(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'business-description')!, session.fieldStates)).toBe(true)
  })

  it('uses explicit demo-only applicability controls for all five income categories', () => {
    let session = createApplicationSession(telanganaConversationDemoTemplate, 'te-IN')
    for (const [presenceId, amountId] of [
      ['land-income-present', 'land-building-income'],
      ['business-income-present', 'business-income'],
      ['salary-income-present', 'salary-income'],
      ['daily-wage-income-present', 'daily-wage-income'],
      ['other-income-present', 'other-income'],
    ]) {
      session = updateSessionField(session, presenceId!, 'no')
      const amount = telanganaConversationDemoTemplate.fields.find((field) => field.id === amountId)!
      expect(isFieldApplicable(amount, session.fieldStates)).toBe(false)
    }

    session = updateSessionField(session, 'other-income-present', 'yes')
    expect(isFieldApplicable(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'other-income')!, session.fieldStates)).toBe(true)
    expect(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'other-income')?.required).toBe('required')
    expect(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'ration-card-type')?.required).toBe('optional')
    expect(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'gender')?.question['te-IN']).toContain('ఫారం స్పష్టం చేయదు')

    session = updateSessionField(session, 'other-income', '100')
    expect(isFieldApplicable(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'other-income-description')!, session.fieldStates)).toBe(true)
    expect(telanganaConversationDemoTemplate.fields.find((field) => field.id === 'other-income-description')?.required).toBe('optional')
  })

  it('suggests editable Telugu income words for amounts outside the fixed examples', () => {
    const session = updateSessionField(createApplicationSession(telanganaConversationDemoTemplate, 'te-IN'), 'annual-income-figures', '123456')
    expect(session.fieldStates['annual-income-words']).toMatchObject({
      value: 'ఒక లక్ష ఇరవై మూడు వేల నాలుగు వందల యాభై ఆరు రూపాయలు',
      provenance: 'calculated',
      validation: { status: 'valid' },
    })
    expect(session.incomeWordsConsistency).toMatchObject({ status: 'ready', matchesAmount: true })
  })

  it('rejects placeholder income descriptions but lets all positive categories be corrected in place', () => {
    const cases = [
      { amount: 'business-income', description: 'business-description', presence: 'business-income-present', replacement: 'దుకాణం అమ్మకాలు' },
      { amount: 'daily-wage-income', description: 'daily-wage-description', presence: 'daily-wage-income-present', replacement: 'వ్యవసాయ కూలి పని' },
      { amount: 'other-income', description: 'other-income-description', presence: 'other-income-present', replacement: 'పొరుగు సేవలు' },
    ] as const
    for (const item of cases) {
      const selectedIds = [item.presence, item.amount, item.description].filter((id): id is string => id !== null)
      const template: ConversationTemplate = {
        ...telanganaConversationDemoTemplate,
        templateId: `description-${item.description}`,
        fields: telanganaConversationDemoTemplate.fields.filter((field) => selectedIds.includes(field.id)),
        incomeReconciliation: undefined,
      }
      let session = createApplicationSession(template, 'te-IN')
      if (item.presence) session = submitSessionAnswer(session, 'అవును', 'voice')
      session = submitSessionAnswer(session, '20000', 'voice')
      session = submitSessionAnswer(session, 'సున్నా', 'voice')
      expect(session.currentQuestionId).toBe(item.description)
      expect(session.fieldStates[item.description]).toMatchObject({
        value: 'సున్నా',
        answered: false,
        originalTranscript: 'సున్నా',
        validation: { status: 'invalid', message: expect.stringContaining('సానుకూల ఆదాయం') },
      })
      session = submitSessionAnswer(session, item.replacement, 'voice')
      expect(session.fieldStates[item.description]).toMatchObject({ value: item.replacement, answered: true, validation: { status: 'valid' } })
      expect(session.phase).toBe('review')
    }

    const template: ConversationTemplate = {
      ...telanganaConversationDemoTemplate,
      templateId: 'income-description-placeholders',
      fields: telanganaConversationDemoTemplate.fields.filter((field) => ['other-income-present', 'other-income', 'other-income-description'].includes(field.id)),
      incomeReconciliation: undefined,
    }
    let session = createApplicationSession(template, 'en-US')
    session = submitSessionAnswer(session, 'yes', 'manual-text')
    session = submitSessionAnswer(session, '20000', 'manual-text')
    for (const placeholder of ['no', 'none', 'N/A', '12345']) {
      session = submitSessionAnswer(session, placeholder, 'manual-text')
      expect(session.fieldStates['other-income-description']?.validation.status).toBe('invalid')
    }
  })

  it('normalizes structured voice punctuation without changing names or source transcripts', () => {
    const fields = telanganaConversationDemoTemplate.fields.filter((field) => ['district', 'pin-code', 'house-number'].includes(field.id))
    const template: ConversationTemplate = {
      ...telanganaConversationDemoTemplate,
      templateId: 'structured-speech-fields',
      fields,
      incomeReconciliation: undefined,
    }
    let session = createApplicationSession(template, 'te-IN')
    session = submitSessionAnswer(session, 'రంగారెడ్డి.', 'voice')
    expect(session.draftAnswers.district).toBe('రంగారెడ్డి')
    expect(session.fieldStates.district?.originalTranscript).toBe('రంగారెడ్డి.')
    session = submitSessionAnswer(session, 'five 0 zero zero five eight.', 'voice')
    expect(session.draftAnswers['pin-code']).toBe('500058')
    expect(session.fieldStates['pin-code']?.originalTranscript).toBe('five 0 zero zero five eight.')
    session = submitSessionAnswer(session, '16. డాష్ 101.', 'voice')
    expect(session.draftAnswers['house-number']).toBe('16-101')
    expect(session.fieldStates['house-number']?.originalTranscript).toBe('16. డాష్ 101.')

    const nameSession = submitSessionAnswer(createApplicationSession(fictionalDemoTemplate, 'en-US'), 'Asha Example.', 'voice')
    expect(nameSession.draftAnswers.name).toBe('Asha Example.')
    expect(nameSession.fieldStates.name?.originalTranscript).toBe('Asha Example.')
  })

  it('blocks final confirmation until income words are supported and match the declared amount', () => {
    const template: ConversationTemplate = {
      ...fictionalDemoTemplate,
      templateId: 'income-words-test',
      fields: [
        {
          id: 'amount',
          label: { 'en-US': 'Annual income in figures' },
          question: { 'en-US': 'Enter the amount.' },
          help: { 'en-US': 'Use digits.' },
          type: 'currency',
          required: 'required',
          classification: 'applicant',
          dependencies: [],
        },
        {
          id: 'words',
          label: { 'en-US': 'Annual income in words' },
          question: { 'en-US': 'Enter the amount in words.' },
          help: { 'en-US': 'Use English or Telugu number words.' },
          type: 'text',
          required: 'required',
          classification: 'applicant',
          dependencies: [],
        },
      ],
      incomeWordsConsistency: { amountFieldId: 'amount', wordsFieldId: 'words' },
    }

    let session = createApplicationSession(template, 'en-US')
    session = answer(session, '80000')
    session = answer(session, 'Eighty thousand rupees only')
    expect(session.incomeWordsConsistency).toEqual({ status: 'ready', matchesAmount: true, parsedAmount: 80000 })
    expect(isApplicationConfirmable(session)).toBe(true)

    session = updateSessionField(session, 'words', 'Seventy thousand')
    expect(session.incomeWordsConsistency).toEqual({ status: 'ready', matchesAmount: false, parsedAmount: 70000 })
    expect(isApplicationConfirmable(session)).toBe(false)

    session = updateSessionField(session, 'words', 'approximately eighty thousand')
    expect(session.incomeWordsConsistency?.status).toBe('invalid')
    expect(isApplicationConfirmable(session)).toBe(false)
  })

  it('suggests supported income words and never overwrites a manually edited phrase', () => {
    let session = createApplicationSession(telanganaConversationDemoTemplate, 'te-IN')
    session = updateSessionField(session, 'annual-income-figures', '80000')
    expect(session.draftAnswers['annual-income-words']).toBe('ఎనభై వేల రూపాయలు')
    expect(session.provenance['annual-income-words']).toBe('calculated')
    expect(session.incomeWordsConsistency).toMatchObject({ status: 'ready', matchesAmount: true, parsedAmount: 80000 })

    session = updateSessionField(session, 'annual-income-words', 'ఎనభై వేల రూపాయలు')
    session = updateSessionField(session, 'annual-income-figures', '85000')
    expect(session.draftAnswers['annual-income-words']).toBe('ఎనభై వేల రూపాయలు')
    expect(session.provenance['annual-income-words']).toBe('manual-text')
    expect(session.incomeWordsConsistency).toMatchObject({ status: 'ready', matchesAmount: false, parsedAmount: 80000 })
    expect(isApplicationConfirmable(session)).toBe(false)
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

  it('bulk accepts reviewed document candidates atomically and preserves existing values without replacement approval', () => {
    const session = createApplicationSession(fictionalDemoTemplate, 'en-US', {
      name: { value: 'Typed Example', source: 'manual-text' },
    })
    const candidate: ValueCandidate = {
      id: 'ocr-run-name-1',
      fieldId: 'name',
      value: 'Document Example',
      source: 'ocr',
      evidence: {
        sourceType: 'ocr',
        originalValue: 'Document Example',
        normalizedValue: 'Document Example',
        sourceDocumentId: 'doc-1',
        ocrRunId: 'run-1',
        validationStatus: 'valid',
        documentConfidence: { scope: 'document', score: 93 },
        editedByUser: false,
      },
    }
    expect(() => acceptValueCandidates(session, [candidate])).toThrow('Explicit replacement approval')
    expect(session.draftAnswers.name).toBe('Typed Example')

    const accepted = acceptValueCandidates(session, [candidate], ['name'])
    expect(accepted.draftAnswers.name).toBe('Document Example')
    expect(accepted.provenance.name).toBe('ocr')
    expect(accepted.fieldStates.name?.acceptedCandidate?.evidence).toMatchObject({
      sourceDocumentId: 'doc-1',
      ocrRunId: 'run-1',
      documentConfidence: { scope: 'document', score: 93 },
    })
    expect(accepted.currentQuestionId).toBe('dateOfBirth')
  })

  it('rejects duplicate candidate IDs and multiple bulk values for one field', () => {
    const session = createApplicationSession(fictionalDemoTemplate, 'en-US')
    const candidate: ValueCandidate = { id: 'same-id', fieldId: 'name', value: 'Example', source: 'ocr' }
    expect(() => acceptValueCandidates(session, [candidate, candidate])).toThrow('Duplicate value candidate ID')
    expect(() => acceptValueCandidates(session, [candidate, { ...candidate, id: 'other-id', value: 'Other' }])).toThrow('one selected candidate per field')
  })

  it('invalidates final confirmation after a reviewed document replacement', () => {
    let session = confirmApplication(completeDemo(createApplicationSession(fictionalDemoTemplate, 'en-US')))
    const candidate: ValueCandidate = { id: 'after-confirmation', fieldId: 'name', value: 'Updated Example', source: 'ocr' }
    session = acceptValueCandidates(session, [candidate], ['name'])
    expect(session.finalConfirmation).toBeNull()
    expect(session.generatedPdfSnapshot).toBeNull()
    expect(session.phase).toBe('review')
  })

  it('ignores asynchronous provider candidates after the session object changes', async () => {
    const session = createApplicationSession(fictionalDemoTemplate, 'en-US')
    let current = session
    let resolveCandidates: ((candidates: readonly ValueCandidate[]) => void) | null = null
    const pending = collectValueCandidates(session, {
      propose: () => new Promise((resolve) => { resolveCandidates = resolve }),
    }, () => current)
    current = answer(current, 'Manual Example')
    resolveCandidates?.([{ id: 'late-name', fieldId: 'name', value: 'Late OCR', source: 'ocr' }])
    const result = await pending
    expect(result).toBe(current)
    expect(result.draftAnswers.name).toBe('Manual Example')
    expect(result.fieldStates.name?.candidates).toHaveLength(0)
  })

  it('allows corrections after confirmation and invalidates confirmation and PDF bytes', () => {
    let session = completeDemo(createApplicationSession(fictionalDemoTemplate, 'en-US'))
    session = confirmApplication(session)
    session = attachGeneratedPdfSnapshot(session, new Uint8Array([1, 2, 3]))
    expect(session.generatedPdfSnapshot).toEqual(new Uint8Array([1, 2, 3]))
    session = updateSessionField(session, 'name', 'Updated Example')
    expect(session.phase).toBe('review')
    expect(session.finalConfirmation).toBeNull()
    expect(session.generatedPdfSnapshot).toBeNull()
    expect(isApplicationConfirmable(session)).toBe(true)
  })

  it('reopens the review and invalidates confirmation when the language changes', () => {
    let session = confirmApplication(completeDemo(createApplicationSession(fictionalDemoTemplate, 'en-US')))
    session = attachGeneratedPdfSnapshot(session, new Uint8Array([1, 2, 3]))

    session = switchConversationLanguage(session, 'te-IN')

    expect(session.conversationLanguage).toBe('te-IN')
    expect(session.phase).toBe('review')
    expect(session.finalConfirmation).toBeNull()
    expect(session.generatedPdfSnapshot).toBeNull()
    expect(session.draftAnswers.name).toBe('Alice Example')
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

  it('keeps calculated fields read-only and refuses applicant initialization for them', () => {
    const session = createApplicationSession(incomeTemplate(), 'en-US')
    expect(() => updateSessionField(session, 'total', '10')).toThrow('not editable')
    expect(() => createApplicationSession(incomeTemplate(), 'en-US', {
      total: { value: '10', source: 'manual-text' },
    })).toThrow('Calculated field total')
  })

  it('does not confirm when optional income reconciliation is incomplete', () => {
    const template = {
      ...incomeTemplate(),
      fields: incomeTemplate().fields.map((field) => ({ ...field, required: 'optional' as const })),
    }
    const initialValues = Object.fromEntries(template.fields
      .filter((field) => field.classification !== 'calculated')
      .map((field) => [field.id, { value: '', source: 'manual-text' as const }]))
    const session = createApplicationSession(template, 'en-US', initialValues)
    expect(session.phase).toBe('review')
    expect(session.incomeReconciliation?.status).toBe('incomplete')
    expect(isApplicationConfirmable(session)).toBe(false)
  })

  it('normalizes bounded spoken income amounts in each supported conversation language', () => {
    const answers: Record<string, { value: string; source: 'manual-text' }> = {
      name: { value: 'Fictional Example', source: 'manual-text' },
      dateOfBirth: { value: '1992-02-14', source: 'manual-text' },
      gender: { value: 'Woman', source: 'manual-text' },
      houseNumber: { value: '17', source: 'manual-text' },
      district: { value: 'Example District', source: 'manual-text' },
      pinCode: { value: '000000', source: 'manual-text' },
      location: { value: 'Sample Town', source: 'manual-text' },
    }
    const amounts = [
      ['en-US', 'twenty five', '25'],
      ['hi-IN', 'पाँच', '5'],
      ['te-IN', 'పది', '10'],
      ['te-IN', 'ఎనభై వేల రూపాయలు', '80000'],
      ['te-IN', 'పది వేల రూపాయలు', '10000'],
      ['te-IN', 'ఒక లక్ష రూపాయలు', '100000'],
      ['te-IN', 'సున్నా', '0'],
    ] as const
    for (const [language, spokenAmount, expected] of amounts) {
      const session = createApplicationSession(fictionalDemoTemplate, language, answers)
      const next = submitSessionAnswer(session, spokenAmount, 'voice')
      expect(next.draftAnswers.income).toBe(expected)
      expect(next.provenance.income).toBe('voice')
    }
  })

  it('asks for clarification instead of guessing unsupported spoken amounts', () => {
    const values = {
      name: { value: 'Fictional Example', source: 'manual-text' as const },
      dateOfBirth: { value: '1992-02-14', source: 'manual-text' as const },
      gender: { value: 'Woman', source: 'manual-text' as const },
      houseNumber: { value: '17', source: 'manual-text' as const },
      district: { value: 'Example District', source: 'manual-text' as const },
      pinCode: { value: '000000', source: 'manual-text' as const },
      location: { value: 'Sample Town', source: 'manual-text' as const },
    }
    const session = createApplicationSession(fictionalDemoTemplate, 'en-US', values)
    const next = submitSessionAnswer(session, 'approximately one hundred', 'voice')
    expect(next.currentQuestionId).toBe('income')
    expect(next.validation.income).toMatchObject({ status: 'invalid' })
    expect(next.validation.income?.message).toContain('could not reliably understand')
  })
})

describe('income reconciliation', () => {
  it('derives a Telugu annual total and words from the five confirmed income categories while preserving corrections', () => {
    const template = createTelanganaIncomeJourneyTemplate(telanganaIncomeTemplate)
    expect(template.fields.find((field) => field.id === 'ration-card-type')?.choiceLabels?.pink?.['te-IN']).toBe('గులాబీ')
    const localizedChoice = updateSessionField(createApplicationSession(template, 'te-IN'), 'ration-card-type', 'గులాబీ')
    expect(localizedChoice.fieldStates['ration-card-type']?.value).toBe('pink')
    let session = createApplicationSession(template, 'en-US')
    for (const [fieldId, value] of [
      ['land-income-present', 'yes'],
      ['business-income-present', 'yes'],
      ['salary-income-present', 'yes'],
      ['daily-wage-income-present', 'yes'],
      ['other-income-present', 'yes'],
      ['land-building-income', '20000'],
      ['business-income', '15000'],
      ['salary-income', '30000'],
      ['daily-wage-income', '15000'],
      ['other-income', '5000'],
    ]) session = updateSessionField(session, fieldId, value)

    expect(session.fieldStates['annual-income-figures']).toMatchObject({ value: '85000', provenance: 'calculated' })
    expect(session.fieldStates['annual-income-words']).toMatchObject({ value: 'ఎనభై ఐదు వేల రూపాయలు', provenance: 'calculated' })
    expect(session.fieldStates['income-total']?.value).toBe('85000')
    expect(session.incomeReconciliation?.matchesDeclared).toBe(true)

    session = updateSessionField(session, 'annual-income-figures', '90000')
    expect(session.fieldStates['annual-income-figures']).toMatchObject({ value: '90000', provenance: 'manual-text' })
    expect(session.incomeReconciliation?.matchesDeclared).toBe(false)
    session = updateSessionField(session, 'annual-income-figures', '85000')
    expect(session.incomeReconciliation?.matchesDeclared).toBe(true)
  })

  it('counts explicit no-income answers as zero and derives the zero amount words', () => {
    const template = createTelanganaIncomeJourneyTemplate(telanganaIncomeTemplate)
    let session = createApplicationSession(template, 'en-US')
    for (const fieldId of [
      'land-income-present',
      'business-income-present',
      'salary-income-present',
      'daily-wage-income-present',
      'other-income-present',
    ]) session = updateSessionField(session, fieldId, 'no')

    expect(session.fieldStates['annual-income-figures']).toMatchObject({ value: '0', provenance: 'calculated' })
    expect(session.fieldStates['annual-income-words']?.value).toBe('సున్నా రూపాయలు')
    expect(session.fieldStates['income-total']?.value).toBe('0')
  })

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

  it('rejects a calculated total that exceeds safe integer precision', () => {
    const maximum = String(Number.MAX_SAFE_INTEGER)
    const categories = Object.fromEntries([
      ['landAndBuildings', true],
      ['business', true],
      ['combinedSalary', true],
      ['dailyWages', true],
      ['other', true],
    ].map(([category]) => [category, { value: maximum, applicable: true }])) as Parameters<typeof reconcileAnnualIncome>[0]['categories']
    const result = reconcileAnnualIncome({ categories, declaredAnnualIncome: maximum })
    expect(result.status).toBe('invalid')
    expect(result.calculatedTotal).toBeNull()
    expect(result.matchesDeclared).toBeNull()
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
