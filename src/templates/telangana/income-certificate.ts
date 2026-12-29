import { completeTemplateSchema } from '../../engine/form-contract'

const applicantFields = [
  { id: 'gender', documentField: 'gender', originalLabel: 'లింగము', en: 'Gender (subject unverified)', te: 'లింగము (ఎవరి వివరమో ధృవీకరించలేదు)', q: 'The form does not establish whose gender this is. Enter a fictional value only, or skip it.', tq: 'ఈ లింగ వివరము ఎవరిదో ఫారం స్పష్టం చేయదు. కల్పిత విలువ మాత్రమే నమోదు చేయండి లేదా దాటవేయండి.', x: 150, y: 476, width: 65, choices: ['Woman', 'Man'] },
  { id: 'date-of-birth', documentField: 'dateOfBirth', originalLabel: 'పుట్టిన తేది', en: 'Date of birth (subject unverified)', te: 'పుట్టిన తేది (ఎవరిదో ధృవీకరించలేదు)', q: 'The form does not establish whose date of birth this is. Enter a fictional value only, or skip it.', tq: 'ఈ పుట్టిన తేదీ ఎవరిదో ఫారం స్పష్టం చేయదు. కల్పిత విలువ మాత్రమే నమోదు చేయండి లేదా దాటవేయండి.', x: 275, y: 476, width: 45 },
  { id: 'locality-landmark', originalLabel: 'లోకాలిటీ / ల్యాండ్ మార్క్', en: 'Locality or landmark', te: 'ప్రాంతం లేదా గుర్తింపు స్థలం', q: 'What is the declaring parent’s locality or a nearby landmark?', tq: 'ప్రకటన చేసే తండ్రి లేదా తల్లి ప్రాంతం లేదా దగ్గరలోని గుర్తింపు స్థలం ఏమిటి?', x: 425, y: 476, width: 75 },
  { id: 'district', documentField: 'district', originalLabel: 'జిల్లా', en: 'District', te: 'జిల్లా', q: 'What is the declaring parent’s district?', tq: 'ప్రకటన చేసే తండ్రి లేదా తల్లి జిల్లా ఏమిటి?', x: 140, y: 452, width: 75 },
  { id: 'pin-code', documentField: 'pinCode', originalLabel: 'పిన్ కోడ్', en: 'PIN code', te: 'పిన్ కోడ్', q: 'What is the declaring parent’s PIN code?', tq: 'ప్రకటన చేసే తండ్రి లేదా తల్లి పిన్ కోడ్ ఏమిటి?', x: 270, y: 452, width: 65 },
] as const

const preliminaryFields = [
  { id: 'opening-blank-1', label: 'Declaring parent name', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి పేరు', type: 'text', classification: 'applicant', candidate: { x: 115, y: 635, width: 170 } },
  { id: 'opening-blank-2', label: 'Named beneficiary name', te: 'పేర్కొన్న లబ్ధిదారుని పేరు', type: 'text', classification: 'applicant', candidate: { x: 310, y: 635, width: 125 } },
  { id: 'mandal', label: 'Mandal', te: 'మండలం', type: 'address', classification: 'applicant', candidate: { x: 225, y: 616, width: 145 } },
  { id: 'ward-village', label: 'Ward or village', te: 'వార్డు లేదా గ్రామం', type: 'address', classification: 'applicant', segments: [{ x: 445, y: 616, width: 55 }, { x: 111, y: 596, width: 60 }] },
  { id: 'house-number', documentField: 'houseNumber', label: 'House number', te: 'ఇంటి నంబర్', type: 'address', classification: 'applicant', candidate: { x: 265, y: 596, width: 135 } },
  { id: 'ration-card-number', label: 'Ration card number', te: 'రేషన్ కార్డు నంబర్', type: 'text', classification: 'applicant', candidate: { x: 215, y: 576, width: 115 } },
  { id: 'ration-card-type', label: 'Ration card type (pink or white)', te: 'రేషన్ కార్డు రకం (గులాబీ లేదా తెలుపు)', type: 'single-choice', classification: 'applicant', choices: ['pink', 'white'] },
  { id: 'annual-income-figures', label: 'Annual income in figures', te: 'వార్షిక ఆదాయం అంకెలలో', type: 'currency', classification: 'applicant', candidate: { x: 395, y: 555, width: 95 } },
  { id: 'annual-income-words', label: 'Annual income in words', te: 'వార్షిక ఆదాయం అక్షరాలలో', type: 'text', classification: 'applicant', candidate: { x: 170, y: 536, width: 195 } },
  { id: 'certificate-purpose', label: 'Purpose of certificate', te: 'ధ్రువపత్రం అవసరమైన ప్రయోజనం', type: 'text', classification: 'applicant', candidate: { x: 165, y: 516, width: 100 } },
  { id: 'land-building-income', label: 'Income from land or buildings', te: 'భూమి లేదా భవనాల నుండి ఆదాయం', type: 'currency', classification: 'applicant', candidate: { x: 375, y: 415, width: 100 } },
  { id: 'business-description', label: 'Business description', te: 'వ్యాపార వివరాలు', type: 'text', classification: 'conditional', candidate: { x: 120, y: 398, width: 120 } },
  { id: 'business-income', label: 'Business income', te: 'వ్యాపార ఆదాయం', type: 'currency', classification: 'conditional', candidate: { x: 375, y: 395, width: 100 } },
  { id: 'salary-income', label: 'Combined salary income of spouses', te: 'భార్యాభర్తల జీతం నుండి కలిపిన ఆదాయం', type: 'currency', classification: 'applicant', candidate: { x: 375, y: 375, width: 100 } },
  { id: 'daily-wage-description', label: 'Daily wage description', te: 'రోజు కూలి వివరాలు', type: 'text', classification: 'conditional', candidate: { x: 120, y: 358, width: 115 } },
  { id: 'daily-wage-income', label: 'Daily wage income', te: 'రోజు కూలి ఆదాయం', type: 'currency', classification: 'conditional', candidate: { x: 375, y: 355, width: 100 } },
  { id: 'other-income', label: 'Other income amount', te: 'ఇతర ఆదాయ మొత్తం', type: 'currency', classification: 'applicant', candidate: { x: 375, y: 335, width: 100 } },
  { id: 'income-total', label: 'Calculated total of income categories', te: 'ఆదాయ వర్గాల లెక్కించిన మొత్తం', type: 'calculated', classification: 'calculated', candidate: { x: 375, y: 298, width: 115 } },
  { id: 'other-income-description', label: 'Other income source description', te: 'ఇతర ఆదాయ వనరు వివరాలు', type: 'text', classification: 'conditional' },
  { id: 'declaration', label: 'Declaration', te: 'ప్రకటన', type: 'text', classification: 'declaration' },
  { id: 'applicant-signature', label: 'Applicant signature', te: 'అభ్యర్థి సంతకం', type: 'text', classification: 'signature' },
  { id: 'guardian-signature', label: 'Parent or guardian signature', te: 'తండ్రి లేదా తల్లి లేదా సంరక్షకుని సంతకం', type: 'text', classification: 'signature' },
] as const

const questions: Readonly<Record<string, { en: string; te: string }>> = {
  'opening-blank-1': { en: 'What is the name of the parent making the declaration? Use fictional information only.', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి పేరు ఏమిటి? కల్పిత సమాచారాన్ని మాత్రమే ఉపయోగించండి.' },
  'opening-blank-2': { en: 'What is the name of the person named as the beneficiary? Use fictional information only.', te: 'లబ్ధిదారుగా పేర్కొన్న వ్యక్తి పేరు ఏమిటి? కల్పిత సమాచారాన్ని మాత్రమే ఉపయోగించండి.' },
  mandal: { en: 'Which mandal does the declaring parent live in?', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి ఏ మండలంలో నివసిస్తున్నారు?' },
  'ward-village': { en: 'What is the declaring parent’s ward or village?', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి నివసించే వార్డు లేదా గ్రామం ఏది?' },
  'house-number': { en: 'What is the declaring parent’s house number?', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి ఇంటి నంబర్ ఏమిటి?' },
  'ration-card-number': { en: 'What is the ration card number? Do not include the printed pink/white type.', te: 'రేషన్ కార్డు నంబర్ ఏమిటి? ముద్రించిన గులాబీ/తెలుపు రకాన్ని నంబరులో చేర్చవద్దు.' },
  'ration-card-type': { en: 'Is the printed ration card type pink or white? This is optional and has no verified PDF mark.', te: 'రేషన్ కార్డు రకం గులాబీనా లేదా తెలుపా? ఇది ఐచ్ఛికం; PDFలో గుర్తు పెట్టే స్థానం ధృవీకరించలేదు.' },
  'annual-income-figures': { en: 'What is your annual income in rupees?', te: 'మీ వార్షిక ఆదాయం ఎన్ని రూపాయలు?' },
  'annual-income-words': { en: 'How should the declaring parent’s total annual income be written in words on the form?', te: 'ఫారంలో ప్రకటన చేసే తండ్రి లేదా తల్లి మొత్తం వార్షిక ఆదాయాన్ని అక్షరాలలో ఎలా రాయాలి?' },
  'certificate-purpose': { en: 'What is this certificate needed for?', te: 'ఈ ధ్రువపత్రం ఏ ప్రయోజనం కోసం అవసరం?' },
  'land-building-income': { en: 'How much income do you receive from land or buildings?', te: 'భూమి లేదా భవనాల నుండి మీకు ఎంత ఆదాయం వస్తుంది?' },
  'business-description': { en: 'What kind of business does the declaring parent have?', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి ఏ వ్యాపారం చేస్తున్నారు?' },
  'business-income': { en: 'How much income comes from your business?', te: 'మీ వ్యాపారం నుండి ఎంత ఆదాయం వస్తుంది?' },
  'salary-income': { en: 'What is the combined salary income of you and your spouse?', te: 'మీకు మరియు మీ జీవిత భాగస్వామికి కలిపి జీతం ఆదాయం ఎంత?' },
  'daily-wage-description': { en: 'What daily-wage work does the declaring parent do?', te: 'ప్రకటన చేసే తండ్రి లేదా తల్లి ఏ రోజు కూలి పని చేస్తున్నారు?' },
  'daily-wage-income': { en: 'How much income comes from daily wage work?', te: 'రోజు కూలి పని నుండి ఎంత ఆదాయం వస్తుంది?' },
  'other-income': { en: 'How much income comes from other sources?', te: 'ఇతర వనరుల నుండి ఎంత ఆదాయం వస్తుంది?' },
}

const printedLabels: Readonly<Record<string, string>> = {
  mandal: 'మండలములోని',
  'ward-village': 'వార్డు / గ్రామములో',
  'house-number': 'నెంబరు గల ఇంటిలో',
  'ration-card-number': 'గులాబీ / తెలుపు రేషన్ కార్డు',
  'annual-income-figures': 'ఆదాయము సంవత్సరమునకు',
  'annual-income-words': 'అక్షరాలా',
  'certificate-purpose': 'నిమిత్తము',
  'land-building-income': 'భూముల నుండి మరియు భవనముల నుండి',
  'business-description': 'వ్యాపారము రీత్యా',
  'business-income': 'వ్యాపారము రీత్యా',
  'salary-income': 'భార్యాభర్తలకు కలిపి జీతము రీత్యా',
  'daily-wage-description': 'రోజు కూలి రీత్యా',
  'daily-wage-income': 'రోజు కూలి రీత్యా',
  'other-income': 'మరియు ఇతర మార్గముల ద్వారా',
  'income-total': 'మొత్తము',
  'applicant-signature': 'అభ్యర్థి సంతకము',
  'guardian-signature': 'తండ్రి / తల్లి / సంరక్షకుని సంతకము',
}

export const telanganaIncomeTemplate = completeTemplateSchema.parse({
  templateId: 'in-telangana-income-certificate',
  version: '0.2-pending',
  title: 'Telangana Income Certificate',
  description: 'Preliminary developer-only field inventory; no coordinate mapping is independently verified.',
  country: 'India',
  region: 'Telangana',
  dateFormat: 'DMY',
  authority: 'Telangana CCLA / MeeSeva',
  sourceUrl: 'https://ccla.telangana.gov.in/pdf/downloadForms/7.Income%20General%20Application%20Form.pdf',
  sha256: '8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522',
  documentLanguage: 'te-IN',
  interactionLanguages: ['te-IN', 'en-US'],
  availability: 'pending',
  pages: [{ width: 612, height: 792, rotation: 0 }],
  acroFormFieldCount: 0,
  incomeReconciliation: {
    categoryFieldIds: {
      landAndBuildings: 'land-building-income',
      business: 'business-income',
      combinedSalary: 'salary-income',
      dailyWages: 'daily-wage-income',
      other: 'other-income',
    },
    declaredFieldId: 'annual-income-figures',
    calculatedTotalFieldId: 'income-total',
  },
  incomeWordsConsistency: {
    amountFieldId: 'annual-income-figures',
    wordsFieldId: 'annual-income-words',
    languages: ['te-IN', 'en-US'],
  },
  fields: [...applicantFields.map((field, order) => ({
    id: field.id,
    documentField: 'documentField' in field ? field.documentField : undefined,
    originalLabel: field.originalLabel,
    label: { 'en-US': field.en, 'te-IN': field.te },
    question: { 'en-US': field.q, 'te-IN': field.tq },
    help: field.id === 'gender' || field.id === 'date-of-birth'
      ? { 'en-US': 'The form does not identify whether this value belongs to the declaring parent or the beneficiary. Use fictional information only; do not infer the subject.', 'te-IN': 'ఈ విలువ ప్రకటన చేసే తల్లిదండ్రులదా లేదా లబ్ధిదారుదా అని ఫారం తెలియజేయదు. కల్పిత సమాచారాన్ని మాత్రమే ఉపయోగించండి; ఎవరిదో ఊహించవద్దు.' }
      : { 'en-US': 'Review the original form before entering this value.', 'te-IN': 'విలువ నమోదు చేసే ముందు అసలు ఫారాన్ని పరిశీలించండి.' },
    type: field.id === 'date-of-birth' ? 'date' : field.id === 'gender' ? 'single-choice' : 'text',
    choices: 'choices' in field ? field.choices : undefined,
    choiceLabels: field.id === 'gender' ? {
      'en-US': { Woman: 'Woman', Man: 'Man' },
      'te-IN': { Woman: 'మహిళ', Man: 'పురుషుడు' },
      'hi-IN': { Woman: 'महिला', Man: 'पुरुष' },
    } : undefined,
    required: 'unknown',
    classification: 'applicant',
    dependencies: [],
    conversation: { questionId: `q-${field.id}`, skippable: field.id === 'gender' || field.id === 'date-of-birth' ? 'yes' : 'unknown', clarification: { 'en-US': 'Please clarify your answer.', 'te-IN': 'దయచేసి మీ జవాబును స్పష్టంగా చెప్పండి.' } },
    order,
    outputLanguage: null,
    conversionReview: true,
    mapping: { kind: 'coordinate', pageIndex: 0, x: field.x, y: field.y, width: field.width, height: 12, fontSize: 8, alignment: 'left', status: 'pending' },
  })), ...preliminaryFields.map((field, index) => ({
    id: field.id,
    documentField: 'documentField' in field ? field.documentField : undefined,
    originalLabel: printedLabels[field.id] ?? `Visual context: ${field.label} (transcription pending)`,
    label: { 'en-US': field.label, 'te-IN': field.te },
    question: { 'en-US': questions[field.id]?.en ?? `Please review ${field.label.toLowerCase()} on the original form.`, 'te-IN': questions[field.id]?.te ?? `${field.te} వివరాన్ని అసలు ఫారంలో పరిశీలించండి.` },
    help: { 'en-US': 'The label, meaning and requirements need independent verification.', 'te-IN': 'లేబుల్, అర్థం మరియు అవసరాలను స్వతంత్రంగా ధృవీకరించాలి.' },
    type: field.type,
    required: 'unknown',
    classification: field.classification,
    dependencies: [],
    conversation: {
      questionId: `q-${field.id}`,
      skippable: ['opening-blank-1', 'opening-blank-2'].includes(field.id) ? 'yes' : 'unknown',
      clarification: {
        'en-US': ['opening-blank-1', 'opening-blank-2'].includes(field.id)
          ? 'The name and relationship role are unverified. Use a fictional placeholder or skip this field.'
          : 'Please clarify your answer.',
        'te-IN': ['opening-blank-1', 'opening-blank-2'].includes(field.id)
          ? 'పేరు మరియు సంబంధ పాత్ర ధృవీకరించబడలేదు. కల్పిత స్థానపదాన్ని ఉపయోగించండి లేదా ఈ ఫీల్డ్‌ను దాటవేయండి.'
          : 'దయచేసి మీ జవాబును స్పష్టంగా చెప్పండి.',
      },
    },
    order: applicantFields.length + index,
    outputLanguage: null,
    conversionReview: true,
    choices: 'choices' in field ? field.choices : undefined,
    choiceLabels: field.id === 'ration-card-type' ? {
      'en-US': { pink: 'Pink', white: 'White' },
      'te-IN': { pink: 'గులాబీ', white: 'తెలుపు' },
    } : undefined,
    mapping: 'candidate' in field
      ? { kind: 'coordinate', pageIndex: 0, ...field.candidate, height: 12, fontSize: 8, alignment: 'left', status: 'pending' }
      : 'segments' in field
        ? { kind: 'coordinate-multiline', segments: field.segments.map((segment) => ({ pageIndex: 0, ...segment, height: 12, fontSize: 8, alignment: 'left' as const })), status: 'pending' }
        : null,
  }))],
})
