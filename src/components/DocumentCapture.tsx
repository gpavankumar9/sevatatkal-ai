import { useEffect, useMemo, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { localizedText } from '../engine/application-session'
import type { ConversationFieldState, ConversationTemplate, ValueCandidate } from '../engine/session-types'
import { createDocumentFixture, documentFixtures, type DocumentFixtureId } from '../diagnostics/document-fixtures'
import {
  DEFAULT_MAX_DECODED_PIXELS,
  ImageInputFailure,
  inspectImageFile,
  prepareImageForOcr,
  type ImageRotation,
} from '../diagnostics/image-preparation'
import { BrowserOcrProvider, OcrProviderFailure } from '../ocr/browser-ocr-provider'
import { mapDocumentText, toValueCandidate, validateMappedDocumentValue, type DocumentMappingResult, type MappedDocumentCandidate } from '../ocr/document-field-mapper'
import type { OcrLanguage, OcrProgress, OcrResult } from '../ocr/ocr-types'
import './document-capture.css'

const languageOptions: { code: OcrLanguage; label: string }[] = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'tel', label: 'Telugu' },
]

const copy = {
  'en-US': {
    title: 'Scan or upload a sample document',
    privacy: 'Use fictional sample documents only. Do not upload real Aadhaar cards or sensitive personal documents. OCR processing takes place in this browser.',
    privacySpeech: 'Browser speech has separate privacy considerations and may use an external provider.',
    intro: 'Scanning is optional. Choose a built-in fictional sample or upload a JPEG/PNG. The document OCR language is separate from your conversation language.',
    camera: 'Take photograph',
    upload: 'Upload image',
    sample: 'Load fictional sample',
    readySelected: 'Image selected. Choose the document OCR language(s), then extract fields.',
    selectDocument: 'Choose a fictional image',
    sampleLabel: 'Built-in fictional documents',
    language: 'Document OCR language(s)',
    languageHelp: 'Choose language(s) that appear on the document. Do not choose based only on the conversation language.',
    preview: 'Document preview',
    rotate: 'Rotate image',
    retake: 'Retake or upload another',
    remove: 'Remove document',
    continueWithout: 'Continue without document',
    extract: 'Extract and review fields',
    retry: 'Retry extraction',
    cancel: 'Cancel extraction',
    loading: 'Loading OCR engine and selected language models…',
    recognizing: 'Recognizing text in this browser…',
    preparing: 'Validating and preparing the image…',
    noDocument: 'Select a fictional image to begin. No applicant data is saved.',
    modelIdle: 'OCR models have not been loaded.',
    recognitionIdle: 'No recognition has been run.',
    noText: 'No text was detected. Retake the image or continue without scanning.',
    errorUnsupported: 'Choose a JPEG or PNG image.',
    errorTooLarge: 'The image exceeds the 10 MB limit.',
    errorPixels: 'The image dimensions exceed the supported pixel limit.',
    errorDecode: 'This image could not be decoded. Choose a different image.',
    errorBrowser: 'This browser does not support local OCR workers or WebAssembly.',
    errorEngine: 'The local OCR engine could not start. Retry or continue without scanning.',
    errorModel: 'The selected local language model could not load. Retry or choose another language.',
    errorCancelled: 'Extraction was cancelled. No result from that run was used.',
    errorGeneric: 'OCR could not process this image. Retry or continue without scanning.',
    progressModel: 'Loading selected language models',
    progressRecognition: 'Recognizing image text',
    recognitionComplete: 'Text recognition complete. Review the extracted information below.',
    resultTitle: 'Review extracted information',
    resultIntro: 'Check the source image. OCR can be wrong. Nothing is added to the application until you accept this review.',
    fieldSource: 'Source: selected fictional document',
    fieldUnmapped: 'This value is not supported by this application template.',
    duplicate: 'Equivalent repeated values were grouped; the original OCR text is retained.',
    conflict: 'Different values were found. Choose one only after checking the document.',
    invalid: 'This value is invalid. Edit it to a valid value or exclude it.',
    docConfidence: 'Document-level OCR engine score',
    uncalibrated: '(uncalibrated; not a field-level probability)',
    keepExisting: 'Keep current answer',
    useCandidate: 'Use this document value',
    edit: 'Edit reviewed value',
    exclude: 'Exclude this value',
    accept: 'Accept reviewed information and continue',
    noCandidates: 'No supported values were extracted. Continue with voice or text instead.',
    counts: 'Review summary',
    validCount: 'Valid candidates',
    conflictCount: 'Fields with conflicts',
    invalidCount: 'Invalid or unsupported values',
    emptySelection: 'No valid document values are selected. Continue without document values or update the review.',
    acceptFailure: 'The selected values could not be added safely. Existing answers were kept; review the document and retry.',
    filename: 'Fictional sample image',
    accessibleChoose: 'Choose a JPEG or PNG image with fictional information only',
    accessibilityImage: 'Selected fictional document image preview',
    clear: 'Clear document',
    retakeHint: 'You may rotate, retake, upload another image, or continue without scanning.',
    unresolved: 'Unresolved values will be left out; the application may ask about them later.',
    imageLimits: 'JPEG/PNG · 10 MB maximum · 24,000,000 decoded pixels maximum',
    selected: 'Selected',
  },
  'te-IN': {
    title: 'నమూనా పత్రాన్ని స్కాన్ చేయండి లేదా అప్‌లోడ్ చేయండి',
    privacy: 'కల్పిత నమూనా పత్రాలను మాత్రమే ఉపయోగించండి. నిజమైన గుర్తింపు పత్రాలు లేదా సున్నితమైన వ్యక్తిగత సమాచారాన్ని అప్‌లోడ్ చేయవద్దు. OCR ఈ బ్రౌజర్‌లోనే జరుగుతుంది.',
    privacySpeech: 'బ్రౌజర్ స్పీచ్‌కు వేరు గోప్యతా అంశాలు ఉన్నాయి; అది బాహ్య సేవను ఉపయోగించవచ్చు.',
    intro: 'స్కానింగ్ ఐచ్ఛికం. కల్పిత నమూనాను ఎంచుకోండి లేదా JPEG/PNG అప్‌లోడ్ చేయండి. పత్ర OCR భాష, సంభాషణ భాషకు వేరుగా ఉంటుంది.',
    camera: 'ఫోటో తీయండి',
    upload: 'చిత్రాన్ని అప్‌లోడ్ చేయండి',
    sample: 'కల్పిత నమూనాను లోడ్ చేయండి',
    readySelected: 'చిత్రం ఎంచుకోబడింది. పత్ర OCR భాష(లను) ఎంచుకుని వివరాలను వెలికితీయండి.',
    selectDocument: 'కల్పిత చిత్రాన్ని ఎంచుకోండి',
    sampleLabel: 'అంతర్నిర్మిత కల్పిత పత్రాలు',
    language: 'పత్ర OCR భాష(లు)',
    languageHelp: 'పత్రంలో ఉన్న భాష(లను) ఎంచుకోండి. సంభాషణ భాష ఆధారంగా మాత్రమే ఎంచుకోవద్దు.',
    preview: 'పత్రం ప్రివ్యూ',
    rotate: 'చిత్రాన్ని తిప్పండి',
    retake: 'మళ్లీ ఫోటో తీయండి లేదా మరొకటి అప్‌లోడ్ చేయండి',
    remove: 'పత్రాన్ని తొలగించండి',
    continueWithout: 'పత్రం లేకుండా కొనసాగించండి',
    extract: 'వివరాలను వెలికితీసి సమీక్షించండి',
    retry: 'మళ్లీ ప్రయత్నించండి',
    cancel: 'వెలికితీతను రద్దు చేయండి',
    loading: 'OCR ఇంజిన్ మరియు ఎంచుకున్న భాషా నమూనాలు లోడ్ అవుతున్నాయి…',
    recognizing: 'ఈ బ్రౌజర్‌లో అక్షరాలను గుర్తిస్తోంది…',
    preparing: 'చిత్రాన్ని ధృవీకరించి సిద్ధం చేస్తోంది…',
    noDocument: 'ప్రారంభించడానికి కల్పిత చిత్రాన్ని ఎంచుకోండి. దరఖాస్తుదారు వివరాలు సేవ్ కావు.',
    modelIdle: 'OCR నమూనాలు ఇంకా లోడ్ కాలేదు.',
    recognitionIdle: 'ఇంకా అక్షరాల గుర్తింపు జరగలేదు.',
    noText: 'అక్షరాలు గుర్తించబడలేదు. మళ్లీ ఫోటో తీయండి లేదా స్కానింగ్ లేకుండా కొనసాగించండి.',
    errorUnsupported: 'JPEG లేదా PNG చిత్రాన్ని ఎంచుకోండి.',
    errorTooLarge: 'చిత్రం 10 MB పరిమితిని మించింది.',
    errorPixels: 'చిత్ర పరిమాణం మద్దతు ఉన్న పిక్సెల్ పరిమితిని మించింది.',
    errorDecode: 'ఈ చిత్రాన్ని చదవలేకపోయాం. మరో చిత్రాన్ని ఎంచుకోండి.',
    errorBrowser: 'ఈ బ్రౌజర్‌లో స్థానిక OCR వర్కర్లు లేదా WebAssembly మద్దతు లేదు.',
    errorEngine: 'స్థానిక OCR ఇంజిన్ ప్రారంభం కాలేదు. మళ్లీ ప్రయత్నించండి లేదా స్కాన్ లేకుండా కొనసాగించండి.',
    errorModel: 'ఎంచుకున్న స్థానిక భాషా నమూనా లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి లేదా మరో భాషను ఎంచుకోండి.',
    errorCancelled: 'వెలికితీత రద్దు చేయబడింది. ఆ ప్రయత్నం ఫలితం ఉపయోగించబడలేదు.',
    errorGeneric: 'ఈ చిత్రాన్ని OCR ద్వారా చదవలేకపోయాం. మళ్లీ ప్రయత్నించండి లేదా స్కాన్ లేకుండా కొనసాగించండి.',
    progressModel: 'ఎంచుకున్న భాషా నమూనాలు లోడ్ అవుతున్నాయి',
    progressRecognition: 'చిత్రంలోని అక్షరాలను గుర్తిస్తోంది',
    recognitionComplete: 'పాఠ్య గుర్తింపు పూర్తైంది. వెలికితీసిన వివరాలను క్రింద పరిశీలించండి.',
    resultTitle: 'వెలికితీసిన వివరాలను సమీక్షించండి',
    resultIntro: 'మూల చిత్రాన్ని పరిశీలించండి. OCR తప్పు కావచ్చు. ఈ సమీక్షను అంగీకరించే వరకు ఏదీ దరఖాస్తులో చేరదు.',
    fieldSource: 'మూలం: ఎంచుకున్న కల్పిత పత్రం',
    fieldUnmapped: 'ఈ దరఖాస్తు నమూనాలో ఈ విలువకు మద్దతు లేదు.',
    duplicate: 'సమానమైన పునరావృత విలువలు సమూహం చేయబడ్డాయి; అసలు OCR పాఠ్యం ఉంచబడింది.',
    conflict: 'వేర్వేరు విలువలు కనిపించాయి. పత్రాన్ని పరిశీలించిన తర్వాత మాత్రమే ఒకదాన్ని ఎంచుకోండి.',
    invalid: 'ఈ విలువ చెల్లదు. సరిచేయండి లేదా మినహాయించండి.',
    docConfidence: 'పత్ర స్థాయి OCR ఇంజిన్ స్కోరు',
    uncalibrated: '(కాలిబ్రేట్ చేయలేదు; ఫీల్డ్ స్థాయి సంభావ్యత కాదు)',
    keepExisting: 'ప్రస్తుత సమాధానాన్ని ఉంచండి',
    useCandidate: 'ఈ పత్ర విలువను ఉపయోగించండి',
    edit: 'సమీక్షించిన విలువను సవరించండి',
    exclude: 'ఈ విలువను మినహాయించండి',
    accept: 'సమీక్షించిన వివరాలను అంగీకరించి కొనసాగించండి',
    noCandidates: 'మద్దతు ఉన్న విలువలు వెలికితీయబడలేదు. వాయిస్ లేదా టెక్స్ట్‌తో కొనసాగించండి.',
    counts: 'సమీక్ష సారాంశం',
    validCount: 'చెల్లుబాటు అయ్యే సూచనలు',
    conflictCount: 'విరుద్ధ విలువలున్న ఫీల్డులు',
    invalidCount: 'చెల్లని లేదా మద్దతు లేని విలువలు',
    emptySelection: 'చెల్లుబాటు అయ్యే పత్ర విలువలు ఎంచుకోలేదు. పత్ర విలువలు లేకుండా కొనసాగండి లేదా సమీక్షను సవరించండి.',
    acceptFailure: 'ఎంచుకున్న విలువలను సురక్షితంగా చేర్చలేకపోయాం. పాత సమాధానాలు అలాగే ఉన్నాయి; మళ్లీ పరిశీలించి ప్రయత్నించండి.',
    filename: 'కల్పిత నమూనా చిత్రం',
    accessibleChoose: 'కల్పిత సమాచారం ఉన్న JPEG లేదా PNG చిత్రాన్ని మాత్రమే ఎంచుకోండి',
    accessibilityImage: 'ఎంచుకున్న కల్పిత పత్ర చిత్రం ప్రివ్యూ',
    clear: 'పత్రాన్ని క్లియర్ చేయండి',
    retakeHint: 'చిత్రాన్ని తిప్పండి, మళ్లీ ఫోటో తీయండి, మరోదాన్ని అప్‌లోడ్ చేయండి లేదా స్కాన్ లేకుండా కొనసాగండి.',
    unresolved: 'పరిష్కరించని విలువలు మినహాయించబడతాయి; దరఖాస్తు తర్వాత వాటి గురించి అడగవచ్చు.',
    imageLimits: 'JPEG/PNG · గరిష్ఠంగా 10 MB · గరిష్ఠంగా 24,000,000 డీకోడ్ పిక్సెల్‌లు',
    selected: 'ఎంచుకున్నవి',
  },
  'hi-IN': {
    title: 'नमूना दस्तावेज़ स्कैन करें या अपलोड करें',
    privacy: 'केवल काल्पनिक नमूना दस्तावेज़ उपयोग करें। असली पहचान-पत्र या संवेदनशील व्यक्तिगत जानकारी अपलोड न करें। OCR इसी ब्राउज़र में चलता है।',
    privacySpeech: 'ब्राउज़र वाक् सुविधा की गोपनीयता अलग है और यह बाहरी सेवा का उपयोग कर सकती है।',
    intro: 'स्कैन करना वैकल्पिक है। काल्पनिक नमूना चुनें या JPEG/PNG अपलोड करें। दस्तावेज़ OCR भाषा बातचीत की भाषा से अलग है।',
    camera: 'फ़ोटो लें',
    upload: 'छवि अपलोड करें',
    sample: 'काल्पनिक नमूना खोलें',
    readySelected: 'छवि चुनी गई। दस्तावेज़ OCR भाषा चुनें, फिर जानकारी निकालें।',
    selectDocument: 'काल्पनिक छवि चुनें',
    sampleLabel: 'अंतर्निहित काल्पनिक दस्तावेज़',
    language: 'दस्तावेज़ OCR भाषा(एँ)',
    languageHelp: 'दस्तावेज़ में मौजूद भाषा(एँ) चुनें। केवल बातचीत की भाषा के आधार पर न चुनें।',
    preview: 'दस्तावेज़ पूर्वावलोकन',
    rotate: 'छवि घुमाएँ',
    retake: 'फिर से फ़ोटो लें या दूसरी अपलोड करें',
    remove: 'दस्तावेज़ हटाएँ',
    continueWithout: 'दस्तावेज़ के बिना जारी रखें',
    extract: 'जानकारी निकालें और समीक्षा करें',
    retry: 'फिर प्रयास करें',
    cancel: 'निकालना रद्द करें',
    loading: 'OCR इंजन और चुने हुए भाषा मॉडल लोड हो रहे हैं…',
    recognizing: 'इस ब्राउज़र में पाठ पहचाना जा रहा है…',
    preparing: 'छवि की जाँच और तैयारी हो रही है…',
    noDocument: 'शुरू करने के लिए काल्पनिक छवि चुनें। आवेदक की जानकारी सहेजी नहीं जाती।',
    modelIdle: 'OCR मॉडल अभी लोड नहीं हुए हैं।',
    recognitionIdle: 'अभी कोई पहचान नहीं हुई है।',
    noText: 'कोई पाठ नहीं मिला। फिर से फ़ोटो लें या स्कैन किए बिना जारी रखें।',
    errorUnsupported: 'JPEG या PNG छवि चुनें।',
    errorTooLarge: 'छवि 10 MB सीमा से बड़ी है।',
    errorPixels: 'छवि का आकार समर्थित पिक्सेल सीमा से बड़ा है।',
    errorDecode: 'यह छवि पढ़ी नहीं जा सकी। दूसरी छवि चुनें।',
    errorBrowser: 'यह ब्राउज़र स्थानीय OCR worker या WebAssembly समर्थित नहीं करता।',
    errorEngine: 'स्थानीय OCR इंजन शुरू नहीं हो सका। फिर प्रयास करें या स्कैन के बिना जारी रखें।',
    errorModel: 'चुना हुआ स्थानीय भाषा मॉडल लोड नहीं हुआ। फिर प्रयास करें या दूसरी भाषा चुनें।',
    errorCancelled: 'निकालना रद्द हुआ। उस प्रयास का परिणाम उपयोग नहीं किया गया।',
    errorGeneric: 'OCR इस छवि को संसाधित नहीं कर सका। फिर प्रयास करें या स्कैन के बिना जारी रखें।',
    progressModel: 'चुने हुए भाषा मॉडल लोड हो रहे हैं',
    progressRecognition: 'छवि का पाठ पहचाना जा रहा है',
    recognitionComplete: 'पाठ पहचान पूरी हुई। नीचे निकाली गई जानकारी की समीक्षा करें।',
    resultTitle: 'निकाली गई जानकारी की समीक्षा करें',
    resultIntro: 'मूल छवि जाँचें। OCR गलत हो सकता है। इस समीक्षा को स्वीकार करने तक कुछ भी आवेदन में नहीं जोड़ा जाएगा।',
    fieldSource: 'स्रोत: चुना हुआ काल्पनिक दस्तावेज़',
    fieldUnmapped: 'इस आवेदन टेम्पलेट में यह जानकारी समर्थित नहीं है।',
    duplicate: 'समान दोहराए गए मान समूहित किए गए हैं; मूल OCR पाठ सुरक्षित है।',
    conflict: 'अलग-अलग मान मिले। दस्तावेज़ जाँचने के बाद ही एक चुनें।',
    invalid: 'यह मान अमान्य है। इसे संपादित करें या बाहर रखें।',
    docConfidence: 'दस्तावेज़-स्तरीय OCR इंजन स्कोर',
    uncalibrated: '(कैलिब्रेटेड नहीं; यह फ़ील्ड-स्तरीय संभावना नहीं है)',
    keepExisting: 'मौजूदा उत्तर रखें',
    useCandidate: 'दस्तावेज़ का यह मान उपयोग करें',
    edit: 'समीक्षित मान संपादित करें',
    exclude: 'इस मान को बाहर रखें',
    accept: 'समीक्षित जानकारी स्वीकार करके जारी रखें',
    noCandidates: 'कोई समर्थित मान नहीं निकला। आवाज़ या टेक्स्ट से जारी रखें।',
    counts: 'समीक्षा सारांश',
    validCount: 'मान्य सुझाव',
    conflictCount: 'विरोध वाले फ़ील्ड',
    invalidCount: 'अमान्य या असमर्थित मान',
    emptySelection: 'कोई मान्य दस्तावेज़ मान नहीं चुना गया। इनके बिना जारी रखें या समीक्षा बदलें।',
    acceptFailure: 'चुने हुए मान सुरक्षित रूप से नहीं जोड़े जा सके। मौजूदा उत्तर सुरक्षित हैं; समीक्षा करके फिर प्रयास करें।',
    filename: 'काल्पनिक नमूना छवि',
    accessibleChoose: 'केवल काल्पनिक जानकारी वाली JPEG या PNG छवि चुनें',
    accessibilityImage: 'चुनी हुई काल्पनिक दस्तावेज़ छवि का पूर्वावलोकन',
    clear: 'दस्तावेज़ साफ़ करें',
    retakeHint: 'आप छवि घुमा सकते हैं, फिर से फ़ोटो ले सकते हैं, दूसरी अपलोड कर सकते हैं या स्कैन के बिना जारी रख सकते हैं।',
    unresolved: 'अनसुलझे मान शामिल नहीं होंगे; आवेदन आगे उनके बारे में पूछ सकता है।',
    imageLimits: 'JPEG/PNG · अधिकतम 10 MB · अधिकतम 24,000,000 डिकोड किए गए पिक्सेल',
    selected: 'चुने गए',
  },
} satisfies Record<InterfaceLanguage, Record<string, string>>

interface DocumentCaptureProps {
  language: InterfaceLanguage
  template: ConversationTemplate
  sessionId: string
  getCurrentSessionId: () => string
  fieldStates: Readonly<Record<string, ConversationFieldState>>
  onAccept: (candidates: readonly ValueCandidate[], replaceExistingFieldIds: readonly string[], details: { conflictCount: number; invalidCount: number }) => void
  onContinueWithoutDocument: () => void
}

function messageFor(error: unknown, language: InterfaceLanguage): string {
  const text = copy[language]
  if (error instanceof ImageInputFailure) {
    if (error.category === 'unsupported-file') return text.errorUnsupported
    if (error.category === 'file-too-large') return text.errorTooLarge
    if (error.category === 'pixel-limit') return text.errorPixels
    return text.errorDecode
  }
  if (error instanceof OcrProviderFailure) {
    if (error.category === 'unsupported-browser') return text.errorBrowser
    if (error.category === 'model-load') return text.errorModel
    if (error.category === 'engine-load') return text.errorEngine
    if (error.category === 'cancelled') return text.errorCancelled
  }
  return text.errorGeneric
}

function groupByField(candidates: readonly MappedDocumentCandidate[]): Map<string, MappedDocumentCandidate[]> {
  const groups = new Map<string, MappedDocumentCandidate[]>()
  for (const candidate of candidates) {
    if (!candidate.fieldId) continue
    const values = groups.get(candidate.fieldId) ?? []
    values.push(candidate)
    groups.set(candidate.fieldId, values)
  }
  return groups
}

export function DocumentCapture({
  language,
  template,
  sessionId,
  getCurrentSessionId,
  fieldStates,
  onAccept,
  onContinueWithoutDocument,
}: DocumentCaptureProps) {
  const text = copy[language]
  const provider = useMemo(() => new BrowserOcrProvider(), [])
  const operationRef = useRef(0)
  const documentSequenceRef = useRef(0)
  const runSequenceRef = useRef(0)
  const documentIdRef = useRef<string | null>(null)
  const cancellationRef = useRef<Promise<void> | null>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [rotation, setRotation] = useState<ImageRotation>(0)
  const [languages, setLanguages] = useState<OcrLanguage[]>(['eng'])
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<'idle' | 'validating' | 'preparing' | 'models' | 'recognition'>('idle')
  const [progress, setProgress] = useState<OcrProgress | null>(null)
  const [status, setStatus] = useState(text.noDocument)
  const [result, setResult] = useState<OcrResult | null>(null)
  const [mapping, setMapping] = useState<DocumentMappingResult | null>(null)
  const [selection, setSelection] = useState<Record<string, string | null>>({})
  const [editedValues, setEditedValues] = useState<Record<string, string>>({})
  const [editedByUser, setEditedByUser] = useState<Record<string, boolean>>({})
  const [reviewError, setReviewError] = useState('')

  function revokePreviewUrl(url: string | null) {
    if (url) URL.revokeObjectURL(url)
  }

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    return () => {
      void provider.cancel().catch((error: unknown) => {
        console.error('Public OCR worker cleanup failed.', error instanceof OcrProviderFailure ? error.category : 'worker-cleanup')
      })
    }
  }, [provider])

  function isCurrent(operation: number, documentId: string, capturedSessionId: string): boolean {
    return operationRef.current === operation
      && documentIdRef.current === documentId
      && getCurrentSessionId() === capturedSessionId
  }

  function cancelProvider(): Promise<void> {
    const prior = cancellationRef.current
    const pending = (async () => {
      if (prior) await prior.catch(() => undefined)
      await provider.cancel()
    })()
    cancellationRef.current = pending
    void pending.finally(() => {
      if (cancellationRef.current === pending) cancellationRef.current = null
    }).catch(() => undefined)
    return pending
  }

  function beginDocumentChange(): { operation: number; documentId: string; cancellation: Promise<void> } {
    const operation = ++operationRef.current
    const documentId = `document-${++documentSequenceRef.current}`
    documentIdRef.current = documentId
    revokePreviewUrl(previewUrl)
    setPreviewUrl(null)
    setFile(null)
    setResult(null)
    setMapping(null)
    setSelection({})
    setEditedValues({})
    setEditedByUser({})
    setBusy(false)
    setStage('validating')
    setProgress(null)
    setReviewError('')
    setStatus(text.preparing)
    return { operation, documentId, cancellation: cancelProvider() }
  }

  async function acceptSelectedFile(selected: File | undefined) {
    if (!selected) return
    const { operation, documentId, cancellation } = beginDocumentChange()
    try {
      await cancellation
      await inspectImageFile(selected, DEFAULT_MAX_DECODED_PIXELS)
      if (!isCurrent(operation, documentId, sessionId)) return
      const url = URL.createObjectURL(selected)
      if (!isCurrent(operation, documentId, sessionId)) {
        URL.revokeObjectURL(url)
        return
      }
      setPreviewUrl(url)
      setFile(selected)
      setRotation(0)
      setStage('idle')
      setStatus(text.readySelected)
    } catch (error) {
      if (isCurrent(operation, documentId, sessionId)) {
        setStage('idle')
        setStatus(messageFor(error, language))
      }
    }
  }

  async function selectFixture(id: DocumentFixtureId) {
    const { operation, documentId, cancellation } = beginDocumentChange()
    try {
      const fixture = documentFixtures.find((item) => item.id === id)
      if (!fixture || fixture.evaluationOnly) throw new Error('Unsupported fictional fixture.')
      await cancellation
      const generated = await createDocumentFixture(id)
      if (!isCurrent(operation, documentId, sessionId)) return
      const image = new File([generated.blob], generated.filename, { type: generated.type })
      await inspectImageFile(image, DEFAULT_MAX_DECODED_PIXELS)
      if (!isCurrent(operation, documentId, sessionId)) return
      const url = URL.createObjectURL(image)
      if (!isCurrent(operation, documentId, sessionId)) {
        URL.revokeObjectURL(url)
        return
      }
      setPreviewUrl(url)
      setFile(image)
      setRotation(fixture.recommendedRotation ?? (fixture.sourceRotation === 90 ? 270 : 0))
      setLanguages([...fixture.languages])
      setStage('idle')
      setStatus(`${fixture.title}. ${text.privacy}`)
    } catch (error) {
      if (isCurrent(operation, documentId, sessionId)) {
        setStage('idle')
        setStatus(error instanceof ImageInputFailure ? messageFor(error, language) : text.errorGeneric)
      }
    }
  }

  async function clearDocument() {
    const { operation, documentId, cancellation } = beginDocumentChange()
    try {
      await cancellation
      if (isCurrent(operation, documentId, sessionId)) {
        setStage('idle')
        setStatus(text.noDocument)
      }
    } catch {
      if (isCurrent(operation, documentId, sessionId)) setStatus(text.errorEngine)
    }
  }

  function toggleLanguage(code: OcrLanguage) {
    setLanguages((current) => current.includes(code)
      ? current.filter((value) => value !== code)
      : [...current, code])
    setResult(null)
    setMapping(null)
    setSelection({})
  }

  async function extract() {
    if (!file || !documentIdRef.current || !languages.length) {
      setStatus(text.errorUnsupported)
      return
    }
    const documentId = documentIdRef.current
    const capturedSessionId = sessionId
    const operation = ++operationRef.current
    const runId = `${capturedSessionId}-${documentId}-${++runSequenceRef.current}`
    setBusy(true)
    setStage('preparing')
    setProgress(null)
    setResult(null)
    setMapping(null)
    setReviewError('')
    setStatus(text.preparing)
    const current = () => isCurrent(operation, documentId, capturedSessionId)
    const reportProgress = (next: OcrProgress) => {
      if (!current()) return
      setProgress(next)
      if (next.stage === 'recognition') {
        setStage('recognition')
        setStatus(text.progressRecognition)
      } else {
        setStage('models')
        setStatus(text.progressModel)
      }
    }
    try {
      const pendingCancellation = cancellationRef.current
      if (pendingCancellation) await pendingCancellation
      if (!current()) return
      const prepared = await prepareImageForOcr(file, { left: 0, top: 0, width: 100, height: 100 }, rotation, DEFAULT_MAX_DECODED_PIXELS)
      if (!current()) return
      const modelLoadingDurationMs = await provider.initialize(languages, reportProgress, 'best-int')
      if (!current()) return
      const recognized = await provider.recognize(
        prepared.canvas,
        languages,
        prepared.diagnostics,
        modelLoadingDurationMs,
        reportProgress,
        'auto',
        'best-int',
      )
      if (!current()) return
      setResult(recognized)
      if (recognized.status === 'success') {
        const mapped = mapDocumentText(recognized.extractedText, template, {
          documentId,
          runId,
          engineConfidence: recognized.engineConfidence,
        })
        setMapping(mapped)
        const nextSelection: Record<string, string | null> = {}
        for (const [fieldId, candidates] of groupByField(mapped.candidates)) {
          const currentState = fieldStates[fieldId]
          const validCandidates = candidates.filter((candidate) => candidate.normalizedValue !== null)
          const unique = validCandidates.length === 1 && candidates.length === 1
          nextSelection[fieldId] = currentState?.value !== null && currentState?.value !== undefined
            ? 'existing'
            : unique && validCandidates[0]?.validationStatus === 'valid'
              ? validCandidates[0].id
              : null
        }
        setSelection(nextSelection)
        setEditedValues(Object.fromEntries(mapped.candidates.map((candidate) => [
          candidate.id,
          candidate.normalizedValue ?? candidate.originalValue,
        ])))
        setEditedByUser({})
        setStatus(text.recognitionComplete)
      } else {
        setStatus(text.noText)
      }
      setStage('idle')
    } catch (error) {
      if (!current()) return
      setResult(null)
      setMapping(null)
      setStage('idle')
      setStatus(messageFor(error, language))
    } finally {
      if (current()) setBusy(false)
    }
  }

  async function cancelExtraction() {
    if (!busy) return
    const operation = ++operationRef.current
    const documentId = documentIdRef.current
    setBusy(false)
    setStage('idle')
    setProgress(null)
    setResult(null)
    setMapping(null)
    setStatus(text.errorCancelled)
    try {
      await cancelProvider()
    } catch {
      if (operationRef.current === operation && documentIdRef.current === documentId) setStatus(text.errorEngine)
    }
  }

  function failPreview() {
    operationRef.current++
    documentIdRef.current = null
    revokePreviewUrl(previewUrl)
    setPreviewUrl(null)
    setFile(null)
    setResult(null)
    setMapping(null)
    setStatus(text.errorDecode)
    void cancelProvider().catch(() => setStatus(text.errorEngine))
  }

  const groupedCandidates = mapping ? groupByField(mapping.candidates) : new Map<string, MappedDocumentCandidate[]>()
  const selectedCandidateCount = Object.values(selection).filter((value) => value && value !== 'existing').length

  function effectiveValue(candidate: MappedDocumentCandidate): string {
    return editedValues[candidate.id] ?? candidate.normalizedValue ?? candidate.originalValue
  }

  function candidateValidation(candidate: MappedDocumentCandidate) {
    const field = template.fields.find((item) => item.id === candidate.fieldId)
    return validateMappedDocumentValue(candidate, field, effectiveValue(candidate), template.dateFormat)
  }

  function choose(fieldId: string, option: string | null) {
    setSelection((current) => ({ ...current, [fieldId]: option }))
  }

  function acceptReview() {
    const selected: ValueCandidate[] = []
    const replaceExistingFieldIds: string[] = []
    for (const [fieldId, candidates] of groupedCandidates) {
      const selectedId = selection[fieldId]
      if (!selectedId || selectedId === 'existing') continue
      const candidate = candidates.find((item) => item.id === selectedId)
      const field = template.fields.find((item) => item.id === fieldId)
      if (!candidate || !field || !candidateValidation(candidate).valid) continue
      const value = effectiveValue(candidate)
      const edited = editedByUser[candidate.id] ?? false
      const accepted = toValueCandidate(candidate, field, value, result?.status === 'success' ? result.engineConfidence : null, edited, template.dateFormat)
      selected.push(accepted)
      const existing = fieldStates[fieldId]
      if (existing?.answered && existing.value !== accepted.value) replaceExistingFieldIds.push(fieldId)
    }
    if (selected.length === 0) {
      setReviewError(text.emptySelection)
      return
    }
    try {
      onAccept(selected, replaceExistingFieldIds, {
        conflictCount: mapping?.conflictCount ?? 0,
        invalidCount: mapping?.invalidCount ?? 0,
      })
      setReviewError('')
    } catch {
      setReviewError(text.acceptFailure)
    }
  }

  const samples = documentFixtures.filter((fixture) => !fixture.evaluationOnly && ['english-card', 'hindi-card', 'telugu-card'].includes(fixture.id))

  return (
    <div className="public-document-flow" lang={language}>
      <header className="page-heading">
        <p className="section-kicker">{text.selectDocument}</p>
        <h1>{text.title}</h1>
        <p>{text.intro}</p>
      </header>
      <section className="diagnostic-card public-document-privacy" aria-label={text.title}>
        <strong>{text.privacy}</strong>
        <p>{text.privacySpeech}</p>
      </section>

      <section className="diagnostic-card" aria-labelledby="public-document-input-title">
        <h2 id="public-document-input-title">{text.selectDocument}</h2>
        <p>{text.imageLimits}</p>
        <div className="public-document-actions">
          <button type="button" className="button button-primary" disabled={busy} onClick={() => cameraRef.current?.click()}>{text.camera}</button>
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => uploadRef.current?.click()}>{text.upload}</button>
          <button type="button" className="button button-quiet" disabled={!file || busy} onClick={() => void clearDocument()}>{text.remove}</button>
          <input ref={cameraRef} className="public-document-file" type="file" accept="image/jpeg,image/png" capture="environment" aria-label={text.accessibleChoose} disabled={busy} onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void acceptSelectedFile(selected)
          }} />
          <input ref={uploadRef} className="public-document-file" type="file" accept="image/jpeg,image/png" aria-label={text.accessibleChoose} disabled={busy} onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void acceptSelectedFile(selected)
          }} />
        </div>
        <h3>{text.sampleLabel}</h3>
        <ul className="public-document-samples">
          {samples.map((sample) => (
            <li key={sample.id}>
              <span>{sample.title}</span>
              <button type="button" className="button button-secondary" disabled={busy} onClick={() => void selectFixture(sample.id)}>{text.sample}</button>
            </li>
          ))}
        </ul>
        <fieldset className="public-document-languages" disabled={busy}>
          <legend>{text.language}</legend>
          <p>{text.languageHelp}</p>
          {languageOptions.map((option) => (
            <label key={option.code}>
              <input type="checkbox" checked={languages.includes(option.code)} onChange={() => toggleLanguage(option.code)} />
              {option.label}
            </label>
          ))}
        </fieldset>
      </section>

      <section className="diagnostic-card" aria-labelledby="public-document-preview-title">
        <h2 id="public-document-preview-title">{text.preview}</h2>
        {previewUrl ? (
          <>
            <div className="public-document-preview">
              <img src={previewUrl} alt={text.accessibilityImage} style={{ transform: `rotate(${rotation}deg)` }} onError={failPreview} />
            </div>
            <p>{text.retakeHint}</p>
            <label>{text.rotate}
              <select aria-label={text.rotate} value={rotation} disabled={busy} onChange={(event) => setRotation(Number(event.target.value) as ImageRotation)}>
                <option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
              </select>
            </label>
          </>
        ) : <p>{text.noDocument}</p>}
      </section>

      <section className="diagnostic-card" aria-labelledby="public-document-extract-title">
        <h2 id="public-document-extract-title">{text.extract}</h2>
        <div className="public-document-actions">
          <button type="button" className="button button-primary" disabled={busy || !file || !languages.length} onClick={() => void extract()}>{text.extract}</button>
          <button type="button" className="button button-secondary" disabled={!busy} onClick={() => void cancelExtraction()}>{text.cancel}</button>
          <button type="button" className="button button-secondary" disabled={busy || !file} onClick={() => void extract()}>{text.retry}</button>
        </div>
        <div className="public-document-status" aria-busy={busy}>
          <p role="status" aria-live="polite">{status}</p>
          {busy && <p>{stage === 'models' ? text.progressModel : text.modelIdle}</p>}
          {busy && <p>{stage === 'recognition' ? text.progressRecognition : text.recognitionIdle}</p>}
          {busy && <progress aria-label={stage === 'models' ? text.progressModel : stage === 'recognition' ? text.progressRecognition : text.preparing} max={1} value={progress?.progress ?? 0} />}
          {result?.status === 'success' && result.engineConfidence !== null && (
            <p>{text.docConfidence}: {result.engineConfidence.toFixed(1)} / 100 {text.uncalibrated}</p>
          )}
        </div>
      </section>

      {mapping && result?.status === 'success' && (
        <section className="diagnostic-card public-document-review" aria-labelledby="public-document-review-title">
          <h2 id="public-document-review-title">{text.resultTitle}</h2>
          <p>{text.resultIntro}</p>
          {mapping.conflictCount > 0 && <p role="status">{text.conflict}</p>}
          {mapping.invalidCount > 0 && <p role="status">{text.invalid}</p>}
          <dl className="public-document-counts">
            <div><dt>{text.counts}</dt><dd>{text.validCount}: {mapping.candidates.filter((candidate) => candidate.validationStatus === 'valid' || candidate.validationStatus === 'ambiguous').length}</dd></div>
            <div><dt>{text.conflictCount}</dt><dd>{mapping.conflictCount}</dd></div>
            <div><dt>{text.invalidCount}</dt><dd>{mapping.invalidCount + mapping.unsupportedFields.length}</dd></div>
            <div><dt>{text.selected}</dt><dd>{selectedCandidateCount}</dd></div>
          </dl>
          {[...groupedCandidates.entries()].map(([fieldId, candidates]) => {
            const field = template.fields.find((item) => item.id === fieldId)
            if (!field) return null
            const state = fieldStates[fieldId]
            const radioName = `candidate-${fieldId}`
            return (
              <fieldset className="public-document-field-group" key={fieldId}>
                <legend>{localizedText(field.label, language)}</legend>
                {state?.value !== null && state?.value !== undefined && (
                  <label className="public-document-choice">
                    <input type="radio" name={radioName} checked={selection[fieldId] === 'existing'} onChange={() => choose(fieldId, 'existing')} />
                    <span>{text.keepExisting}: <strong lang={language}>{state.value}</strong></span>
                  </label>
                )}
                {candidates.map((candidate) => {
                  const edited = effectiveValue(candidate)
                  const validation = candidateValidation(candidate)
                  const allowed = validation.valid
                  const duplicateNote = candidate.duplicateOriginalValues.length > 0
                  const choiceLabel = candidates.length > 1 || state?.answered ? text.useCandidate : text.exclude
                  return (
                    <div className="public-document-candidate" key={candidate.id}>
                      {candidates.length > 1 || (state?.value !== null && state?.value !== undefined) ? (
                        <label className="public-document-choice">
                          <input type="radio" name={radioName} checked={selection[fieldId] === candidate.id} disabled={!allowed} onChange={() => choose(fieldId, candidate.id)} />
                          <span>{choiceLabel}</span>
                        </label>
                      ) : (
                        <label className="public-document-choice">
                          <input type="checkbox" checked={selection[fieldId] === candidate.id} disabled={!allowed} onChange={(event) => choose(fieldId, event.currentTarget.checked ? candidate.id : null)} />
                          <span>{text.useCandidate}</span>
                        </label>
                      )}
                      <label className="public-document-value">{text.edit}
                        <input
                          aria-label={`${localizedText(field.label, language)} ${text.edit} ${candidate.id}`}
                          value={edited}
                          onChange={(event) => {
                            const newValue = event.currentTarget.value
                            setEditedValues((current) => ({ ...current, [candidate.id]: newValue }))
                            setEditedByUser((current) => ({ ...current, [candidate.id]: true }))
                          }}
                        />
                      </label>
                      <small>{text.fieldSource}</small>
                      {duplicateNote && <small>{text.duplicate}</small>}
                      {(candidate.validationStatus !== 'valid' || !allowed) && <small role="alert">{candidate.validationStatus === 'ambiguous' ? text.conflict : validation.warning ?? text.invalid}</small>}
                      {candidate.documentConfidence && <small>{text.docConfidence}: {candidate.documentConfidence.score.toFixed(1)} / 100 {text.uncalibrated}</small>}
                    </div>
                  )
                })}
              </fieldset>
            )
          })}
          {mapping.unsupportedFields.length > 0 && (
            <div className="public-document-unmapped">
              <h3>{text.invalidCount}</h3>
              {mapping.unsupportedFields.map((field, index) => <p key={`${field.sourceField}-${index}`}>{field.originalValue} — {text.fieldUnmapped}</p>)}
            </div>
          )}
          <p>{text.unresolved}</p>
          {reviewError && <p className="status-message status-error" role="alert">{reviewError}</p>}
          <div className="public-document-actions">
            <button type="button" className="button button-primary" onClick={acceptReview}>{text.accept}</button>
            <button type="button" className="button button-secondary" onClick={() => cameraRef.current?.click()}>{text.retake}</button>
            <button type="button" className="button button-secondary" onClick={() => uploadRef.current?.click()}>{text.upload}</button>
            <button type="button" className="button button-quiet" onClick={onContinueWithoutDocument}>{text.continueWithout}</button>
          </div>
        </section>
      )}
      {mapping && result?.status === 'success' && mapping.candidates.length === 0 && <p role="status">{text.noCandidates}</p>}
      {result?.status === 'no-text' && <p role="status">{text.noText}</p>}
      {!(mapping && result?.status === 'success') && (
        <div className="public-document-actions public-document-footer-actions">
          <button type="button" className="button button-secondary" onClick={onContinueWithoutDocument}>{text.continueWithout}</button>
        </div>
      )}
    </div>
  )
}
