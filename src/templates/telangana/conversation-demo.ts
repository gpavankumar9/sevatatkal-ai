import { conversationTemplateFromComplete } from '../../engine/application-session'
import type { CompleteTemplate } from '../../engine/form-contract'
import type { ConversationFieldDefinition, ConversationTemplate } from '../../engine/session-types'

const yesNoField = (
  id: string,
  label: { 'en-US': string; 'te-IN': string },
  question: { 'en-US': string; 'te-IN': string },
): ConversationFieldDefinition => ({
  id,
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
  const dailyWageCondition = [{ fieldId: 'daily-wage-income-present', operator: 'equals' as const, value: 'yes' }]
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

  const fields = base.fields.flatMap((field) => {
    if (field.id === 'business-description') {
      return [businessPresence, { ...field, dependencies: ['business-income-present'], conditions: businessCondition }]
    }
    if (field.id === 'business-income') {
      return [{ ...field, dependencies: ['business-income-present'], conditions: businessCondition }]
    }
    if (field.id === 'daily-wage-description') {
      return [dailyWagePresence, { ...field, dependencies: ['daily-wage-income-present'], conditions: dailyWageCondition }]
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
