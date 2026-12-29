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
    'en-US': 'This fictional test control is used only to calculate a demo total; it is not a verified government form field or requirement.',
    'te-IN': 'ఈ కల్పిత పరీక్ష నియంత్రణ డెమో మొత్తాన్ని లెక్కించడానికి మాత్రమే; ఇది ధృవీకరించిన ప్రభుత్వ ఫారమ్ ఫీల్డ్ లేదా అవసరం కాదు.',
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
  const landCondition = [{ fieldId: 'land-income-present', operator: 'equals' as const, value: 'yes' }]
  const businessCondition = [{ fieldId: 'business-income-present', operator: 'equals' as const, value: 'yes' }]
  const positiveBusinessCondition = [...businessCondition, { fieldId: 'business-income', operator: 'positive' as const }]
  const salaryCondition = [{ fieldId: 'salary-income-present', operator: 'equals' as const, value: 'yes' }]
  const dailyWageCondition = [{ fieldId: 'daily-wage-income-present', operator: 'equals' as const, value: 'yes' }]
  const positiveDailyWageCondition = [...dailyWageCondition, { fieldId: 'daily-wage-income', operator: 'positive' as const }]
  const otherIncomeCondition = [{ fieldId: 'other-income-present', operator: 'equals' as const, value: 'yes' }]
  const positiveOtherIncomeCondition = [...otherIncomeCondition, { fieldId: 'other-income', operator: 'positive' as const }]

  const landPresence = yesNoField(
    'land-income-present',
    { 'en-US': 'Any land or building income?', 'te-IN': 'భూమి లేదా భవనాల ద్వారా ఆదాయం ఉందా?' },
    { 'en-US': 'Did the declaring parent receive annual income from land or buildings? Answer yes or no.', 'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లికి భూమి లేదా భవనాల ద్వారా వార్షిక ఆదాయం వచ్చిందా? అవును లేదా కాదు అని చెప్పండి.' },
  )
  const businessPresence = yesNoField(
    'business-income-present',
    { 'en-US': 'Any business income?', 'te-IN': 'వ్యాపారం ద్వారా ఆదాయం ఉందా?' },
    { 'en-US': 'Did the declaring parent receive annual income from a business? Answer yes or no.', 'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లికి వ్యాపారం ద్వారా వార్షిక ఆదాయం వచ్చిందా? అవును లేదా కాదు అని చెప్పండి.' },
  )
  const salaryPresence = yesNoField(
    'salary-income-present',
    { 'en-US': 'Any combined salary income?', 'te-IN': 'భార్యాభర్తల కలిపిన జీతం ఆదాయం ఉందా?' },
    { 'en-US': 'Is there annual combined salary income in the printed category? Answer yes or no.', 'te-IN': 'ముద్రించిన వర్గంలో వార్షిక కలిపిన జీతం ఆదాయం ఉందా? అవును లేదా కాదు అని చెప్పండి.' },
  )
  const dailyWagePresence = yesNoField(
    'daily-wage-income-present',
    { 'en-US': 'Any daily-wage income?', 'te-IN': 'రోజువారీ కూలి ద్వారా ఆదాయం ఉందా?' },
    { 'en-US': 'Did the declaring parent receive annual income from daily-wage work? Answer yes or no.', 'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లికి రోజువారీ కూలి పని ద్వారా వార్షిక ఆదాయం వచ్చిందా? అవును లేదా కాదు అని చెప్పండి.' },
  )
  const otherIncomePresence = yesNoField(
    'other-income-present',
    { 'en-US': 'Any other income?', 'te-IN': 'ఇతర ఆదాయం ఉందా?' },
    { 'en-US': 'Did the declaring parent receive annual income from another source? Answer yes or no.', 'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లికి ఇతర వనరు ద్వారా వార్షిక ఆదాయం వచ్చిందా? అవును లేదా కాదు అని చెప్పండి.' },
  )

  const requiredIds = new Set([
    'annual-income-figures',
    'annual-income-words',
    'land-building-income',
    'business-income',
    'salary-income',
    'daily-wage-income',
    'other-income',
  ])
  const annualQuestions: Readonly<Record<string, { 'en-US': string; 'te-IN': string }>> = {
    'annual-income-figures': {
      'en-US': 'What is the declaring parent’s total annual income in rupees?',
      'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లి మొత్తం వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
    },
    'land-building-income': {
      'en-US': 'What was the declaring parent’s annual income from land or buildings, in rupees?',
      'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లి భూమి లేదా భవనాల నుండి వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
    },
    'business-income': {
      'en-US': 'What was the declaring parent’s annual business income, in rupees?',
      'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లి వ్యాపారం ద్వారా వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
    },
    'salary-income': {
      'en-US': 'What was the combined annual salary income, in rupees?',
      'te-IN': 'కలిపిన వార్షిక జీతం ఆదాయం ఎన్ని రూపాయలు?',
    },
    'daily-wage-income': {
      'en-US': 'What was the declaring parent’s annual income from daily-wage work, in rupees?',
      'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లి రోజువారీ కూలి పని ద్వారా వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
    },
    'other-income': {
      'en-US': 'What was the declaring parent’s annual income from other sources, in rupees?',
      'te-IN': 'ప్రకటన చేసే తండ్రి లేదా తల్లి ఇతర వనరుల నుండి వార్షిక ఆదాయం ఎన్ని రూపాయలు?',
    },
  }

  const diagnosticFields: ConversationFieldDefinition[] = base.fields.map((field) => {
    const required = requiredIds.has(field.id) ? 'required' as const : 'optional' as const
    const skippable = required === 'required' ? 'no' as const : 'yes' as const
    const fictionalHelp = {
      'en-US': 'Use fictional information only. Any required response here is for this demo calculation, not a verified government requirement.',
      'te-IN': 'కల్పిత సమాచారాన్ని మాత్రమే ఉపయోగించండి. ఇక్కడ అవసరమైన సమాధానం ఈ డెమో లెక్కకు మాత్రమే; ధృవీకరించిన ప్రభుత్వ అవసరం కాదు.',
    }

    if (field.id === 'date-of-birth') {
      return {
        ...field,
        required,
        skippable,
        dateKind: 'date-of-birth' as const,
        question: {
          'en-US': 'The form does not establish whose date of birth this is. Enter a fictional DD-MM-YYYY value, for example 14-02-1992, or skip it.',
          'te-IN': 'ఈ పుట్టిన తేదీ ఎవరిదో ఫారం స్పష్టం చేయదు. 14-02-1992 వంటి కల్పిత DD-MM-YYYY విలువను నమోదు చేయండి లేదా దాటవేయండి.',
        },
        help: { 'en-US': 'The subject is unverified. Enter day, month, then year.', 'te-IN': 'ఎవరి తేదీ అనేది ధృవీకరించలేదు. రోజు, నెల, తరువాత సంవత్సరం నమోదు చేయండి.' },
      }
    }

    if (field.id === 'gender') {
      return {
        ...field,
        required,
        skippable,
        question: {
          'en-US': 'The form does not establish whose gender this is. Enter a fictional value only, or skip it.',
          'te-IN': 'ఈ లింగ వివరము ఎవరిదో ఫారం స్పష్టం చేయదు. కల్పిత విలువ మాత్రమే నమోదు చేయండి లేదా దాటవేయండి.',
        },
        help: { 'en-US': 'The subject is unverified. Do not infer it from a name or voice.', 'te-IN': 'ఎవరి వివరమో ధృవీకరించలేదు. పేరు లేదా స్వరాన్ని బట్టి ఊహించవద్దు.' },
      }
    }

    if (field.id === 'pin-code') {
      return {
        ...field,
        required,
        skippable,
        help: { 'en-US': 'Enter the six digits with leading zeros if present, or use the numeric keypad.', 'te-IN': 'ప్రారంభంలో సున్నాలు ఉంటే వాటితో సహా ఆరు అంకెలను నమోదు చేయండి లేదా సంఖ్యా కీప్యాడ్ ఉపయోగించండి.' },
      }
    }
    if (field.id === 'annual-income-words') {
      return {
        ...field,
        required,
        skippable,
        help: {
          'en-US': 'The amount in Telugu words is suggested automatically. Review and edit it if needed; the official wording is unverified.',
          'te-IN': 'మొత్తం ఆధారంగా తెలుగు అక్షరాలలో ఆదాయం సూచించబడుతుంది. అవసరమైతే పరిశీలించి సవరించండి; అధికారిక పదజాలం ధృవీకరించలేదు.',
        },
      }
    }
    return {
      ...field,
      required,
      skippable,
      choiceAliases: field.id === 'ration-card-type'
        ? { pink: ['గులాబీ', 'పింక్'], white: ['తెలుపు'] }
        : field.choiceAliases,
      question: annualQuestions[field.id] ?? field.question,
      help: required === 'required' ? fictionalHelp : field.help,
    }
  })

  const fields: ConversationFieldDefinition[] = diagnosticFields.flatMap<ConversationFieldDefinition>((field): ConversationFieldDefinition[] => {
    if (field.id === 'land-building-income') {
      return [landPresence, { ...field, dependencies: ['land-income-present'], conditions: landCondition }]
    }
    if (field.id === 'business-description') {
      return [businessPresence, { ...field, dependencies: ['business-income-present', 'business-income'], conditions: positiveBusinessCondition }]
    }
    if (field.id === 'business-income') {
      return [{ ...field, dependencies: ['business-income-present'], conditions: businessCondition }]
    }
    if (field.id === 'salary-income') {
      return [salaryPresence, { ...field, dependencies: ['salary-income-present'], conditions: salaryCondition }]
    }
    if (field.id === 'daily-wage-description') {
      return [dailyWagePresence, { ...field, dependencies: ['daily-wage-income-present', 'daily-wage-income'], conditions: positiveDailyWageCondition }]
    }
    if (field.id === 'daily-wage-income') {
      return [{ ...field, dependencies: ['daily-wage-income-present'], conditions: dailyWageCondition }]
    }
    if (field.id === 'other-income') {
      return [otherIncomePresence, { ...field, dependencies: ['other-income-present'], conditions: otherIncomeCondition }]
    }
    if (field.id === 'other-income-description') {
      return [{
        ...field,
        required: 'optional' as const,
        dependencies: ['other-income-present', 'other-income'],
        conditions: positiveOtherIncomeCondition,
        question: { 'en-US': 'What is the source of this other income?', 'te-IN': 'ఈ ఇతర ఆదాయానికి మూలం ఏమిటి?' },
        help: {
          'en-US': 'This optional answer has no verified PDF mapping and appears only in the diagnostic review.',
          'te-IN': 'ఈ ఐచ్ఛిక సమాధానానికి ధృవీకరించిన PDF మ్యాపింగ్ లేదు; నిర్ధారణ సమీక్షలో మాత్రమే కనిపిస్తుంది.',
        },
      }]
    }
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

export function createTelanganaIncomeJourneyTemplate(completeTemplate: CompleteTemplate): ConversationTemplate {
  const diagnostic = createTelanganaConversationDemoTemplate(completeTemplate)
  const derivedIncomeFieldIds = new Set(['annual-income-figures', 'annual-income-words'])
  const fieldsWithoutDerivedIncome = diagnostic.fields.filter((field) => !derivedIncomeFieldIds.has(field.id))
  const otherIncomeDescriptionIndex = fieldsWithoutDerivedIncome.findIndex((field) => field.id === 'other-income-description')
  const insertionIndex = otherIncomeDescriptionIndex < 0 ? fieldsWithoutDerivedIncome.length : otherIncomeDescriptionIndex + 1
  const derivedIncomeFields = diagnostic.fields.filter((field) => derivedIncomeFieldIds.has(field.id))

  return {
    ...diagnostic,
    templateId: 'telangana-income-certificate-demo',
    title: {
      'en-US': 'Telangana Income Certificate demonstration',
      'te-IN': 'తెలంగాణ ఆదాయ ధ్రువపత్రం నమూనా ప్రయాణం',
    },
    autoCalculateDeclaredIncome: true,
    fields: [
      ...fieldsWithoutDerivedIncome.slice(0, insertionIndex),
      ...derivedIncomeFields,
      ...fieldsWithoutDerivedIncome.slice(insertionIndex),
    ],
  }
}
