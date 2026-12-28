import { conversationTemplateFromComplete } from '../../engine/application-session'
import type { CompleteTemplate } from '../../engine/form-contract'
import type { ConversationFieldDefinition, ConversationTemplate } from '../../engine/session-types'

const yesNoField = (
  id: string,
  label: { 'en-US': string; 'te-IN': string },
  question: { 'en-US': string; 'te-IN': string },
): ConversationFieldDefinition => ({
  id,
  questionId: `q-${id}`,
  label,
  question,
  help: {
    'en-US': 'This fictional test control is not a verified government form field.',
    'te-IN': 'ఈ కల్పిత పరీక్ష నియంత్రణ ధృవీకరించిన ప్రభుత్వ ఫారమ్ ఫీల్డ్ కాదు.',
  },
  type: 'single-choice',
  required: 'required',
  classification: 'applicant',
  dependencies: [],
  choices: ['yes', 'no'],
  choiceLabels: {
    yes: { 'en-US': 'Yes', 'te-IN': 'అవును' },
    no: { 'en-US': 'No', 'te-IN': 'కాదు' },
  },
  choiceAliases: {
    yes: ['yes', 'అవును', 'అవును.'],
    no: ['no', 'కాదు', 'కాదు.'],
  },
})

export function createTelanganaConversationDemoTemplate(completeTemplate: CompleteTemplate): ConversationTemplate {
  const base = conversationTemplateFromComplete(completeTemplate)
  const businessCondition = [{ fieldId: 'business-income-present', operator: 'equals' as const, value: 'yes' }]
  const positiveBusinessCondition = [...businessCondition, { fieldId: 'business-income', operator: 'positive' as const }]
  const dailyWageCondition = [{ fieldId: 'daily-wage-income-present', operator: 'equals' as const, value: 'yes' }]
  const positiveDailyWageCondition = [...dailyWageCondition, { fieldId: 'daily-wage-income', operator: 'positive' as const }]
  const businessPresence = yesNoField(
    'business-income-present',
    { 'en-US': 'Any business income?', 'te-IN': 'వ్యాపారం ద్వారా ఆదాయం ఉందా?' },
    { 'en-US': 'Did you receive any income from a business? Answer yes or no.', 'te-IN': 'వ్యాపారం ద్వారా మీకు ఆదాయం వచ్చిందా? అవును లేదా కాదు అని చెప్పండి.' },
  )
  const dailyWagePresence = yesNoField(
    'daily-wage-income-present',
    { 'en-US': 'Any daily-wage income?', 'te-IN': 'రోజువారీ కూలి ద్వారా ఆదాయం ఉందా?' },
    { 'en-US': 'Did you receive any income from daily-wage work? Answer yes or no.', 'te-IN': 'రోజువారీ కూలి పని ద్వారా మీకు ఆదాయం వచ్చిందా? అవును లేదా కాదు అని చెప్పండి.' },
  )
  const otherIncomeDescription: ConversationFieldDefinition = {
    id: 'other-income-description',
    questionId: 'q-other-income-description',
    label: { 'en-US': 'Other income source description', 'te-IN': 'ఇతర ఆదాయ వనరు వివరాలు' },
    question: { 'en-US': 'What is the source of this other income?', 'te-IN': 'ఈ ఇతర ఆదాయానికి మూలం ఏమిటి?' },
    help: {
      'en-US': 'This answer has no verified PDF mapping and will appear only in the diagnostic review.',
      'te-IN': 'ఈ సమాధానానికి ధృవీకరించిన PDF మ్యాపింగ్ లేదు; ఇది నిర్ధారణ సమీక్షలో మాత్రమే కనిపిస్తుంది.',
    },
    type: 'text',
    required: 'unknown',
    classification: 'conditional',
    dependencies: ['other-income'],
    conditions: [{ fieldId: 'other-income', operator: 'positive' }],
  }

  const diagnosticFields = base.fields.map((field) => {
    const help = {
      'en-US': 'Use fictional information only.',
      'te-IN': 'కల్పిత సమాచారాన్ని మాత్రమే ఉపయోగించండి.',
    }
    if (field.id === 'date-of-birth') {
      return {
        ...field,
        dateKind: 'date-of-birth' as const,
        question: {
          'en-US': 'What is your date of birth? Use DD-MM-YYYY, for example 14-02-1992.',
          'te-IN': 'మీ పుట్టిన తేదీ ఏమిటి? DD-MM-YYYY రూపంలో నమోదు చేయండి; ఉదాహరణకు 14-02-1992.',
        },
        help: { 'en-US': 'Enter day, month, then year.', 'te-IN': 'రోజు, నెల, తరువాత సంవత్సరం నమోదు చేయండి.' },
      }
    }
    if (field.id === 'pin-code') {
      return {
        ...field,
        help: { 'en-US': 'Enter six digits, or say each digit clearly.', 'te-IN': 'ఆరు అంకెలను నమోదు చేయండి లేదా ప్రతి అంకెను స్పష్టంగా చెప్పండి.' },
      }
    }
    if (field.id === 'annual-income-words') {
      return {
        ...field,
        help: {
          'en-US': 'A supported value may be suggested from the amount. Review it; the form wording is not verified.',
          'te-IN': 'మొత్తం ఆధారంగా మద్దతున్న విలువ సూచించబడవచ్చు. దాన్ని పరిశీలించండి; ఫారమ్ పదజాలం ధృవీకరించబడలేదు.',
        },
      }
    }
    const annualQuestions: Readonly<Record<string, { 'en-US': string; 'te-IN': string }>> = {
      'annual-income-figures': {
        'en-US': 'What is your total annual income in rupees?',
        'te-IN': 'మీ మొత్తం వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
      },
      'land-building-income': {
        'en-US': 'What was your annual income from land or buildings, in rupees?',
        'te-IN': 'భూమి లేదా భవనాల నుండి మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
      },
      'business-income': {
        'en-US': 'What was your annual business income, in rupees?',
        'te-IN': 'వ్యాపారం ద్వారా మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
      },
      'salary-income': {
        'en-US': 'What was the combined annual salary income, in rupees?',
        'te-IN': 'కలిపిన వార్షిక జీతం ఆదాయం ఎన్ని రూపాయలు?',
      },
      'daily-wage-income': {
        'en-US': 'What was your annual income from daily-wage work, in rupees?',
        'te-IN': 'రోజువారీ కూలి పని ద్వారా మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
      },
      'other-income': {
        'en-US': 'What was your annual income from other sources, in rupees?',
        'te-IN': 'ఇతర వనరుల నుండి మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
      },
    }
    return {
      ...field,
      question: annualQuestions[field.id] ?? field.question,
      help,
    }
  })

  const fields = diagnosticFields.flatMap((field) => {
    if (field.id === 'business-description') {
      return [businessPresence, { ...field, dependencies: ['business-income-present', 'business-income'], conditions: positiveBusinessCondition }]
    }
    if (field.id === 'business-income') {
      return [{ ...field, dependencies: ['business-income-present'], conditions: businessCondition }]
    }
    if (field.id === 'daily-wage-description') {
      return [dailyWagePresence, { ...field, dependencies: ['daily-wage-income-present', 'daily-wage-income'], conditions: positiveDailyWageCondition }]
    }
    if (field.id === 'daily-wage-income') {
      return [{ ...field, dependencies: ['daily-wage-income-present'], conditions: dailyWageCondition }]
    }
    if (field.id === 'other-income') return [field, otherIncomeDescription]
    return [field]
  })

  return {
    ...base,
    templateId: 'telangana-fictional-diagnostic',
    title: {
      'en-US': 'Telangana fictional diagnostic journey',
      'te-IN': 'తెలంగాణ కల్పిత నిర్ధారణ ప్రయాణం',
    },
    interactionLanguages: ['en-US', 'te-IN'],
    fields,
    incomeWordsConsistency: {
      amountFieldId: 'annual-income-figures',
      wordsFieldId: 'annual-income-words',
      languages: ['en-US', 'te-IN'],
    },
  }
}
