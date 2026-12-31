import { useEffect, useMemo, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { localizedText } from '../engine/application-session'
import { formatDateForDisplay, normalizeDateInput } from '../engine/date-normalization'
import { genderChoiceLabels, normalizeGenderChoice } from '../engine/gender-normalization'
import type { ConversationFieldState, ConversationTemplate, ValueCandidate } from '../engine/session-types'
import { createDocumentFixture, documentFixtures, getDocumentFixture, type DocumentFixtureId } from '../diagnostics/document-fixtures'
import {
  DEFAULT_MAX_DECODED_PIXELS,
  ImageInputFailure,
  inspectImageFile,
  prepareImageForOcr,
  type ImageRotation,
} from '../diagnostics/image-preparation'
import { BrowserOcrProvider, OcrProviderFailure } from '../ocr/browser-ocr-provider'
import { mapDocumentText, toValueCandidate, validateMappedDocumentValue, type DocumentMappingResult, type MappedDocumentCandidate } from '../ocr/document-field-mapper'
import { defaultOcrLanguagesForInterface, type OcrLanguage, type OcrProgress, type OcrResult } from '../ocr/ocr-types'
import { cardTextRows, prepareRationCardCanvas } from '../ocr/ration-card-image'
import './document-capture.css'

function CardPhotoPreview({ file, rotation, label }: { file: File; rotation: ImageRotation; label: string }) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const next = URL.createObjectURL(file)
    setUrl(next)
    return () => URL.revokeObjectURL(next)
  }, [file])
  return <div className="public-document-preview">{url && <img src={url} alt={label} style={{ transform: `rotate(${rotation}deg)` }} />}</div>
}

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
    intro: 'Take a photo of a fictional sample or choose an image.',
    photoGuidance: 'Good light, sharp focus, document filling the frame, and correct orientation help.',
    camera: 'Take photo / choose file',
    upload: 'Choose from gallery or files',
    cameraCaptured: 'Photo captured and ready to preview. It has not been uploaded.',
    cameraCancelled: 'No photo selected. Try again or choose an image from your files.',
    downloadSample: 'Download fictional sample',
    printSample: 'Print fictional sample',
    printTitle: 'Fictional practice document',
    printBlocked: 'The print preview was blocked. Allow pop-ups or download the fictional sample instead.',
    printFailure: 'The fictional sample could not be prepared for printing. Download it instead.',
    downloadFailure: 'The fictional sample could not be downloaded in this browser.',
    identityCardFields: 'Practice information card: name, date of birth, gender, house number, district and PIN.',
    addressSheetFields: 'Practice address information sheet: name, address/house number, district and PIN.',
    samplePrivacy: 'FICTIONAL PRACTICE SAMPLE — NOT A GOVERNMENT ID OR PROOF OF ADDRESS',
    sample: 'Use this sample',
    sampleLoaded: 'Sample ready.',
    readySelected: 'Photo ready. Check the preview, then extract details.',
    fileValidating: 'Checking the selected image format, size and dimensions…',
    uploadCancelled: 'No image selected. Try again or use the fictional sample.',
    selectDocument: 'Choose a fictional image',
    sampleLabel: 'Fictional practice card',
    advanced: 'Other samples and OCR settings',
    language: 'Document OCR language(s)',
    languageHelp: 'Choose the languages printed on the document.',
    activeLanguages: 'Active OCR languages for this extraction',
    languageRequired: 'Keep at least one OCR language selected.',
    preview: 'Document preview',
    rotate: 'Rotate image',
    retake: 'Retake or upload another',
    remove: 'Remove document',
    continueWithout: 'Continue without document',
    extract: 'Extract and review fields',
    retry: 'Retry extraction',
    cancel: 'Cancel extraction',
    preparing: 'Preparing the photo…',
    noDocument: 'Take a photo or choose a fictional sample.',
    recognitionIdle: 'Not run',
    noText: 'No text found. Try a clear, well-lit photo, or continue without scanning.',
    textNoFields: 'Text found, but no supported details matched. Try the fictional card or continue without scanning.',
    errorUnsupported: 'This image format is not supported. Choose a JPEG or PNG; if your camera saved HEIC, change its photo format or use a fictional sample.',
    errorTooLarge: 'This image is over 10 MB. Retake at a lower resolution or use a smaller gallery image.',
    errorPixels: 'This image is too large to read. Retake at a lower resolution or choose a smaller image.',
    errorDecode: 'This image could not be decoded. Choose a different image.',
    errorBrowser: 'This browser does not support local OCR workers or WebAssembly.',
    errorEngine: 'The local OCR engine could not start. Retry or continue without scanning.',
    errorModel: 'The selected local language model could not load. Retry or choose another language.',
    errorRecognition: 'Text recognition failed. Check the image, rotation and selected languages, then retry.',
    errorCancelled: 'Extraction was cancelled. No result from that run was used.',
    errorGeneric: 'OCR could not process this image. Retry or continue without scanning.',
    progressModel: 'Loading selected language models',
    progressRecognition: 'Recognizing image text',
    recognitionComplete: 'Text recognition complete. Review the extracted information below.',
    ocrDiagnostics: 'OCR diagnostics (this device only)',
    diagnosticPrivacy: 'Diagnostics show image metadata and counts only. OCR text and applicant information are not recorded here.',
    diagnosticLanguages: 'Selected OCR languages',
    diagnosticImage: 'Image format, size and dimensions',
    diagnosticOutcome: 'OCR outcome',
    diagnosticCharacters: 'Detected character count',
    diagnosticMapped: 'Supported fields mapped',
    diagnosticError: 'Last error category',
    noValue: 'None',
    resultTitle: 'Review extracted information',
    resultIntro: 'Check the photo and choose or correct the values before continuing.',
    sourceValue: 'Text on document',
    fieldUnmapped: 'This value is not supported by this application template.',
    conflict: 'Choose the value that matches the document.',
    invalid: 'This value is invalid. Edit it to a valid value or exclude it.',
    uncalibrated: '(uncalibrated; not a field-level probability)',
    diagnosticScore: 'OCR engine score',
    keepExisting: 'Keep current answer',
    useCandidate: 'Choose this value',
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
    retakeHint: 'Rotate if needed, or take/select another photo.',
    unresolved: 'Unresolved values will be left out; the application may ask about them later.',
    imageLimits: 'JPEG/PNG · 10 MB maximum · 24,000,000 decoded pixels maximum',
    selected: 'Selected',
  },
  'te-IN': {
    title: 'నమూనా పత్రాన్ని స్కాన్ చేయండి లేదా అప్‌లోడ్ చేయండి',
    privacy: 'కల్పిత నమూనా పత్రాలను మాత్రమే ఉపయోగించండి. నిజమైన గుర్తింపు పత్రాలు లేదా సున్నితమైన వ్యక్తిగత సమాచారాన్ని అప్‌లోడ్ చేయవద్దు. OCR ఈ బ్రౌజర్‌లోనే జరుగుతుంది.',
    privacySpeech: 'బ్రౌజర్ స్పీచ్‌కు వేరు గోప్యతా అంశాలు ఉన్నాయి; అది బాహ్య సేవను ఉపయోగించవచ్చు.',
    intro: 'కల్పిత నమూనాను ఫోటో తీయండి లేదా చిత్రాన్ని ఎంచుకోండి.',
    photoGuidance: 'మంచి వెలుతురు, స్పష్టమైన ఫోకస్, ఫ్రేమ్ నిండా పత్రం, సరైన దిశ ఉండేలా చూడండి.',
    camera: 'ఫోటో తీయండి / చిత్రం ఎంచుకోండి',
    upload: 'గ్యాలరీ లేదా ఫైళ్ల నుంచి ఎంచుకోండి',
    cameraCaptured: 'ఫోటో తీసి ప్రివ్యూ కోసం సిద్ధం చేశాం. ఇది అప్‌లోడ్ కాలేదు.',
    cameraCancelled: 'ఫోటో ఎంచుకోలేదు. మళ్లీ ప్రయత్నించండి లేదా ఫైళ్ల నుంచి ఎంచుకోండి.',
    downloadSample: 'కల్పిత నమూనాను డౌన్‌లోడ్ చేయండి',
    printSample: 'కల్పిత నమూనాను ముద్రించండి',
    printTitle: 'కల్పిత అభ్యాస పత్రం',
    printBlocked: 'ముద్రణ ప్రివ్యూ నిరోధించబడింది. పాప్-అప్‌లను అనుమతించండి లేదా నమూనాను డౌన్‌లోడ్ చేయండి.',
    printFailure: 'ముద్రణ కోసం కల్పిత నమూనాను సిద్ధం చేయలేకపోయాం. బదులుగా డౌన్‌లోడ్ చేయండి.',
    downloadFailure: 'ఈ బ్రౌజర్‌లో కల్పిత నమూనాను డౌన్‌లోడ్ చేయలేకపోయాం.',
    identityCardFields: 'అభ్యాస సమాచారం కార్డు: పేరు, పుట్టిన తేదీ, లింగం, ఇంటి నంబరు, జిల్లా మరియు పిన్ కోడ్.',
    addressSheetFields: 'అభ్యాస చిరునామా సమాచారం షీట్: పేరు, చిరునామా/ఇంటి నంబరు, జిల్లా మరియు పిన్ కోడ్.',
    samplePrivacy: 'కల్పిత అభ్యాస నమూనా — ప్రభుత్వ గుర్తింపు పత్రం లేదా చిరునామా రుజువు కాదు',
    sample: 'ఈ నమూనాను ఉపయోగించండి',
    sampleLoaded: 'నమూనా సిద్ధంగా ఉంది.',
    readySelected: 'ఫోటో సిద్ధంగా ఉంది. ప్రివ్యూ చూసి వివరాలను వెలికితీయండి.',
    fileValidating: 'చిత్ర ఫార్మాట్, పరిమాణం మరియు కొలతలను పరిశీలిస్తోంది…',
    uploadCancelled: 'చిత్రం ఎంచుకోలేదు. మళ్లీ ప్రయత్నించండి లేదా కల్పిత నమూనాను ఉపయోగించండి.',
    selectDocument: 'కల్పిత చిత్రాన్ని ఎంచుకోండి',
    sampleLabel: 'కల్పిత అభ్యాస కార్డు',
    advanced: 'ఇతర నమూనాలు, OCR సెట్టింగులు',
    language: 'పత్ర OCR భాష(లు)',
    languageHelp: 'పత్రంపై ఉన్న భాషలను ఎంచుకోండి.',
    activeLanguages: 'ఈ వెలికితీతకు ఉపయోగించే OCR భాషలు',
    languageRequired: 'కనీసం ఒక OCR భాషను ఎంచుకున్నట్టుగా ఉంచండి.',
    preview: 'పత్రం ప్రివ్యూ',
    rotate: 'చిత్రాన్ని తిప్పండి',
    retake: 'మళ్లీ ఫోటో తీయండి లేదా మరొకటి అప్‌లోడ్ చేయండి',
    remove: 'పత్రాన్ని తొలగించండి',
    continueWithout: 'పత్రం లేకుండా కొనసాగించండి',
    extract: 'వివరాలను వెలికితీసి సమీక్షించండి',
    retry: 'మళ్లీ ప్రయత్నించండి',
    cancel: 'వెలికితీతను రద్దు చేయండి',
    preparing: 'ఫోటో సిద్ధం చేస్తోంది…',
    noDocument: 'ఫోటో తీయండి లేదా కల్పిత నమూనాను ఎంచుకోండి.',
    recognitionIdle: 'ప్రారంభం కాలేదు',
    noText: 'అక్షరాలు కనిపించలేదు. మంచి వెలుతురులో స్పష్టంగా ఫోటో తీయండి లేదా స్కాన్ లేకుండా కొనసాగండి.',
    textNoFields: 'అక్షరాలు కనిపించాయి, కానీ ఉపయోగపడే వివరాలు లేవు. కల్పిత కార్డుతో మళ్లీ ప్రయత్నించండి లేదా కొనసాగండి.',
    errorUnsupported: 'ఈ చిత్ర ఫార్మాట్‌కు మద్దతు లేదు. JPEG లేదా PNG ఎంచుకోండి. కెమెరా HEICగా సేవ్ చేస్తే ఫోటో ఫార్మాట్ మార్చండి లేదా కల్పిత నమూనా ఉపయోగించండి.',
    errorTooLarge: 'చిత్రం 10 MB కంటే పెద్దది. తక్కువ రిజల్యూషన్‌లో మళ్లీ తీయండి లేదా చిన్న గ్యాలరీ చిత్రాన్ని ఉపయోగించండి.',
    errorPixels: 'చిత్రం చదవడానికి చాలా పెద్దది. తక్కువ రిజల్యూషన్‌లో మళ్లీ తీయండి లేదా చిన్న చిత్రాన్ని ఎంచుకోండి.',
    errorDecode: 'ఈ చిత్రాన్ని చదవలేకపోయాం. మరో చిత్రాన్ని ఎంచుకోండి.',
    errorBrowser: 'ఈ బ్రౌజర్‌లో స్థానిక OCR వర్కర్లు లేదా WebAssembly మద్దతు లేదు.',
    errorEngine: 'స్థానిక OCR ఇంజిన్ ప్రారంభం కాలేదు. మళ్లీ ప్రయత్నించండి లేదా స్కాన్ లేకుండా కొనసాగించండి.',
    errorModel: 'ఎంచుకున్న స్థానిక భాషా నమూనా లోడ్ కాలేదు. మళ్లీ ప్రయత్నించండి లేదా మరో భాషను ఎంచుకోండి.',
    errorRecognition: 'అక్షరాల గుర్తింపు విఫలమైంది. చిత్రాన్ని, తిప్పిన దిశను మరియు OCR భాషలను పరిశీలించి మళ్లీ ప్రయత్నించండి.',
    errorCancelled: 'వెలికితీత రద్దు చేయబడింది. ఆ ప్రయత్నం ఫలితం ఉపయోగించబడలేదు.',
    errorGeneric: 'ఈ చిత్రాన్ని OCR ద్వారా చదవలేకపోయాం. మళ్లీ ప్రయత్నించండి లేదా స్కాన్ లేకుండా కొనసాగించండి.',
    progressModel: 'ఎంచుకున్న భాషా నమూనాలు లోడ్ అవుతున్నాయి',
    progressRecognition: 'చిత్రంలోని అక్షరాలను గుర్తిస్తోంది',
    recognitionComplete: 'పాఠ్య గుర్తింపు పూర్తైంది. వెలికితీసిన వివరాలను క్రింద పరిశీలించండి.',
    ocrDiagnostics: 'OCR నిర్ధారణ (ఈ పరికరంలో మాత్రమే)',
    diagnosticPrivacy: 'చిత్ర వివరాలు మరియు సంఖ్యలే చూపబడతాయి. OCR పాఠ్యం లేదా దరఖాస్తుదారు సమాచారం ఇక్కడ నమోదు కాదు.',
    diagnosticLanguages: 'ఎంచుకున్న OCR భాషలు',
    diagnosticImage: 'చిత్ర ఫార్మాట్, పరిమాణం మరియు కొలతలు',
    diagnosticOutcome: 'OCR ఫలితం',
    diagnosticCharacters: 'గుర్తించిన అక్షరాల సంఖ్య',
    diagnosticMapped: 'మ్యాప్ అయిన మద్దతు ఉన్న వివరాలు',
    diagnosticError: 'చివరి లోప వర్గం',
    noValue: 'ఏదీ లేదు',
    resultTitle: 'వెలికితీసిన వివరాలను సమీక్షించండి',
    resultIntro: 'ఫోటో చూసి, కొనసాగించే ముందు విలువను ఎంచుకోండి లేదా సరిచేయండి.',
    sourceValue: 'పత్రంలోని అక్షరాలు',
    fieldUnmapped: 'ఈ దరఖాస్తు నమూనాలో ఈ విలువకు మద్దతు లేదు.',
    conflict: 'పత్రంతో సరిపోలే విలువను ఎంచుకోండి.',
    invalid: 'ఈ విలువ చెల్లదు. సరిచేయండి లేదా మినహాయించండి.',
    uncalibrated: '(కాలిబ్రేట్ చేయలేదు; ఫీల్డ్ స్థాయి సంభావ్యత కాదు)',
    diagnosticScore: 'OCR ఇంజిన్ స్కోరు',
    keepExisting: 'ప్రస్తుత సమాధానాన్ని ఉంచండి',
    useCandidate: 'ఈ విలువను ఎంచుకోండి',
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
    retakeHint: 'అవసరమైతే తిప్పండి లేదా మరో ఫోటో ఎంచుకోండి.',
    unresolved: 'పరిష్కరించని విలువలు మినహాయించబడతాయి; దరఖాస్తు తర్వాత వాటి గురించి అడగవచ్చు.',
    imageLimits: 'JPEG/PNG · గరిష్ఠంగా 10 MB · గరిష్ఠంగా 24,000,000 డీకోడ్ పిక్సెల్‌లు',
    selected: 'ఎంచుకున్నవి',
  },
  'hi-IN': {
    title: 'नमूना दस्तावेज़ स्कैन करें या अपलोड करें',
    privacy: 'केवल काल्पनिक नमूना दस्तावेज़ उपयोग करें। असली पहचान-पत्र या संवेदनशील व्यक्तिगत जानकारी अपलोड न करें। OCR इसी ब्राउज़र में चलता है।',
    privacySpeech: 'ब्राउज़र वाक् सुविधा की गोपनीयता अलग है और यह बाहरी सेवा का उपयोग कर सकती है।',
    intro: 'काल्पनिक नमूने की फ़ोटो लें या कोई छवि चुनें।',
    photoGuidance: 'अच्छी रोशनी, साफ़ फ़ोकस, फ़्रेम में पूरा दस्तावेज़ और सही दिशा रखें।',
    camera: 'फ़ोटो लें / छवि चुनें',
    upload: 'गैलरी या फ़ाइलों से चुनें',
    cameraCaptured: 'फ़ोटो ली गई और पूर्वावलोकन के लिए तैयार है। इसे अपलोड नहीं किया गया।',
    cameraCancelled: 'कोई फ़ोटो नहीं चुनी गई। फिर प्रयास करें या फ़ाइलों से चुनें।',
    downloadSample: 'काल्पनिक नमूना डाउनलोड करें',
    printSample: 'काल्पनिक नमूना प्रिंट करें',
    printTitle: 'काल्पनिक अभ्यास दस्तावेज़',
    printBlocked: 'प्रिंट पूर्वावलोकन अवरुद्ध हुआ। पॉप-अप की अनुमति दें या नमूना डाउनलोड करें।',
    printFailure: 'काल्पनिक नमूना प्रिंट के लिए तैयार नहीं हो सका। इसके बजाय डाउनलोड करें।',
    downloadFailure: 'इस ब्राउज़र में काल्पनिक नमूना डाउनलोड नहीं हो सका।',
    identityCardFields: 'अभ्यास जानकारी कार्ड: नाम, जन्म तिथि, लिंग, मकान नंबर, जिला और PIN।',
    addressSheetFields: 'अभ्यास पता जानकारी शीट: नाम, पता/मकान नंबर, जिला और PIN।',
    samplePrivacy: 'काल्पनिक अभ्यास नमूना — सरकारी पहचान-पत्र या पते का प्रमाण नहीं',
    sample: 'यह नमूना उपयोग करें',
    sampleLoaded: 'नमूना तैयार है।',
    readySelected: 'फ़ोटो तैयार है। पूर्वावलोकन जाँचें, फिर जानकारी निकालें।',
    fileValidating: 'छवि का फ़ॉर्मैट, आकार और आयाम जाँचे जा रहे हैं…',
    uploadCancelled: 'कोई छवि नहीं चुनी गई। फिर प्रयास करें या काल्पनिक नमूना उपयोग करें।',
    selectDocument: 'काल्पनिक छवि चुनें',
    sampleLabel: 'काल्पनिक अभ्यास कार्ड',
    advanced: 'अन्य नमूने और OCR सेटिंग',
    language: 'दस्तावेज़ OCR भाषा(एँ)',
    languageHelp: 'दस्तावेज़ पर मौजूद भाषाएँ चुनें।',
    activeLanguages: 'इस निष्कर्षण के लिए सक्रिय OCR भाषाएँ',
    languageRequired: 'कम से कम एक OCR भाषा चुनी हुई रखें।',
    preview: 'दस्तावेज़ पूर्वावलोकन',
    rotate: 'छवि घुमाएँ',
    retake: 'फिर से फ़ोटो लें या दूसरी अपलोड करें',
    remove: 'दस्तावेज़ हटाएँ',
    continueWithout: 'दस्तावेज़ के बिना जारी रखें',
    extract: 'जानकारी निकालें और समीक्षा करें',
    retry: 'फिर प्रयास करें',
    cancel: 'निकालना रद्द करें',
    preparing: 'फ़ोटो तैयार हो रही है…',
    noDocument: 'फ़ोटो लें या काल्पनिक नमूना चुनें।',
    recognitionIdle: 'शुरू नहीं हुआ',
    noText: 'पाठ नहीं मिला। अच्छी रोशनी में साफ़ फ़ोटो लें या स्कैन के बिना जारी रखें।',
    textNoFields: 'पाठ मिला, लेकिन उपयोगी जानकारी नहीं मिली। काल्पनिक कार्ड से फिर प्रयास करें या जारी रखें।',
    errorUnsupported: 'यह छवि फ़ॉर्मैट समर्थित नहीं है। JPEG या PNG चुनें। कैमरा HEIC में सहेजता है तो फ़ोटो फ़ॉर्मैट बदलें या काल्पनिक नमूना चुनें।',
    errorTooLarge: 'छवि 10 MB से बड़ी है। कम रिज़ॉल्यूशन पर फिर से लें या छोटी गैलरी छवि चुनें।',
    errorPixels: 'छवि पढ़ने के लिए बहुत बड़ी है। कम रिज़ॉल्यूशन पर फिर से लें या छोटी छवि चुनें।',
    errorDecode: 'यह छवि पढ़ी नहीं जा सकी। दूसरी छवि चुनें।',
    errorBrowser: 'यह ब्राउज़र स्थानीय OCR worker या WebAssembly समर्थित नहीं करता।',
    errorEngine: 'स्थानीय OCR इंजन शुरू नहीं हो सका। फिर प्रयास करें या स्कैन के बिना जारी रखें।',
    errorModel: 'चुना हुआ स्थानीय भाषा मॉडल लोड नहीं हुआ। फिर प्रयास करें या दूसरी भाषा चुनें।',
    errorRecognition: 'पाठ पहचान विफल हुई। छवि, घुमाव और चुनी गई OCR भाषाएँ जाँचकर फिर प्रयास करें।',
    errorCancelled: 'निकालना रद्द हुआ। उस प्रयास का परिणाम उपयोग नहीं किया गया।',
    errorGeneric: 'OCR इस छवि को संसाधित नहीं कर सका। फिर प्रयास करें या स्कैन के बिना जारी रखें।',
    progressModel: 'चुने हुए भाषा मॉडल लोड हो रहे हैं',
    progressRecognition: 'छवि का पाठ पहचाना जा रहा है',
    recognitionComplete: 'पाठ पहचान पूरी हुई। नीचे निकाली गई जानकारी की समीक्षा करें।',
    ocrDiagnostics: 'OCR निदान (केवल इसी डिवाइस पर)',
    diagnosticPrivacy: 'यहाँ केवल छवि के मेटाडेटा और गिनती दिखती है। OCR पाठ या आवेदक की जानकारी दर्ज नहीं होती।',
    diagnosticLanguages: 'चुनी गई OCR भाषाएँ',
    diagnosticImage: 'छवि फ़ॉर्मैट, आकार और आयाम',
    diagnosticOutcome: 'OCR परिणाम',
    diagnosticCharacters: 'पहचाने गए अक्षरों की संख्या',
    diagnosticMapped: 'मैप किए गए समर्थित फ़ील्ड',
    diagnosticError: 'अंतिम त्रुटि श्रेणी',
    noValue: 'कोई नहीं',
    resultTitle: 'निकाली गई जानकारी की समीक्षा करें',
    resultIntro: 'फ़ोटो जाँचें और आगे बढ़ने से पहले मान चुनें या सुधारें।',
    sourceValue: 'दस्तावेज़ का पाठ',
    fieldUnmapped: 'इस आवेदन टेम्पलेट में यह जानकारी समर्थित नहीं है।',
    conflict: 'दस्तावेज़ से मेल खाने वाला मान चुनें।',
    invalid: 'यह मान अमान्य है। इसे संपादित करें या बाहर रखें।',
    uncalibrated: '(कैलिब्रेटेड नहीं; यह फ़ील्ड-स्तरीय संभावना नहीं है)',
    diagnosticScore: 'OCR इंजन स्कोर',
    keepExisting: 'मौजूदा उत्तर रखें',
    useCandidate: 'यह मान चुनें',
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
    retakeHint: 'ज़रूरत हो तो घुमाएँ या दूसरी फ़ोटो चुनें।',
    unresolved: 'अनसुलझे मान शामिल नहीं होंगे; आवेदन आगे उनके बारे में पूछ सकता है।',
    imageLimits: 'JPEG/PNG · अधिकतम 10 MB · अधिकतम 24,000,000 डिकोड किए गए पिक्सेल',
    selected: 'चुने गए',
  },
} satisfies Record<InterfaceLanguage, Record<string, string>>

const publicSampleTitles: Record<InterfaceLanguage, Partial<Record<DocumentFixtureId, string>>> = {
  'en-US': {
    'english-card': 'English fictional information card',
    'telugu-card': 'Telugu fictional information card',
    'hindi-card': 'Hindi fictional information card',
    'address-proof': 'Fictional address information sheet',
  },
  'te-IN': {
    'english-card': 'ఆంగ్ల కల్పిత సమాచారం కార్డు',
    'telugu-card': 'తెలుగు కల్పిత సమాచారం కార్డు',
    'hindi-card': 'హిందీ కల్పిత సమాచారం కార్డు',
    'address-proof': 'కల్పిత చిరునామా సమాచారం షీట్',
  },
  'hi-IN': {
    'english-card': 'अंग्रेज़ी काल्पनिक जानकारी कार्ड',
    'telugu-card': 'तेलुगु काल्पनिक जानकारी कार्ड',
    'hindi-card': 'हिंदी काल्पनिक जानकारी कार्ड',
    'address-proof': 'काल्पनिक पता जानकारी पत्रक',
  },
}

const preferredSample: Record<InterfaceLanguage, DocumentFixtureId> = {
  'en-US': 'english-card',
  'te-IN': 'telugu-card',
  'hi-IN': 'hindi-card',
}

interface DocumentCaptureProps {
  language: InterfaceLanguage
  template: ConversationTemplate
  sessionId: string
  getCurrentSessionId: () => string
  fieldStates: Readonly<Record<string, ConversationFieldState>>
  documentAssociation?: Partial<Record<InterfaceLanguage, DocumentAssociationPolicy>>
  onAccept: (candidates: readonly ValueCandidate[], replaceExistingFieldIds: readonly string[], details: { conflictCount: number; invalidCount: number }, nextMode?: 'voice' | 'text') => void
  onContinueWithoutDocument: () => void
  onContinueByVoice?: () => void
}

export interface DocumentAssociationPolicy {
  prompt: string
  declaringParent: string
  beneficiary: string
  uncertain: string
  privacyNote: string
  required: string
}

type DocumentSubject = 'declaring-parent' | 'beneficiary' | 'uncertain'

function messageFor(error: unknown, text: (typeof copy)[InterfaceLanguage]): string {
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
    if (error.category === 'recognition' || error.category === 'invalid-result') return text.errorRecognition
    if (error.category === 'cancelled') return text.errorCancelled
  }
  return text.errorGeneric
}

function diagnosticCategory(error: unknown): string {
  if (error instanceof ImageInputFailure || error instanceof OcrProviderFailure) return error.category
  return 'unexpected-error'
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

function displayReviewValue(
  field: ConversationTemplate['fields'][number],
  value: string,
  language: InterfaceLanguage,
  dateFormat: ConversationTemplate['dateFormat'],
): string {
  if (field.documentField === 'dateOfBirth') {
    const normalized = normalizeDateInput(value, dateFormat)
    return normalized.status === 'valid' ? formatDateForDisplay(normalized.iso, 'DMY') : value
  }
  if (field.documentField === 'gender') {
    const gender = normalizeGenderChoice(value)
    if (gender) return genderChoiceLabels[gender][language] ?? gender
  }
  return value
}

export function DocumentCapture({
  language,
  template,
  sessionId,
  getCurrentSessionId,
  fieldStates,
  documentAssociation,
  onAccept,
  onContinueWithoutDocument,
  onContinueByVoice,
}: DocumentCaptureProps) {
  const citizen = Boolean(documentAssociation)
  const te = language === 'te-IN'
  const text = citizen ? {
    ...copy[language],
    title: te ? 'సహాయక పత్రాన్ని స్కాన్ చేయండి' : 'Scan a supporting document',
    intro: te ? 'రేషన్ కార్డులో కనిపించే నంబర్, చిరునామా వివరాలను చదివి మీ దరఖాస్తులో చేర్చుతాము.' : 'Read the card number and address details to fill part of your application.',
    privacy: te ? 'ఈ పరీక్షలో నిజమైన వ్యక్తిగత వివరాలు లేని నమూనా రేషన్ కార్డును ఉపయోగించండి. ఫోటో ఈ బ్రౌజర్‌లోనే చదవబడుతుంది.' : 'For this preview, use a sample ration card with no real personal data. The photo is read in your browser.',
    selectDocument: te ? 'రేషన్ కార్డు ఫోటో తీయండి' : 'Capture the ration card',
    noDocument: te ? 'రేషన్ కార్డు ఫోటో తీయండి లేదా నమూనా తెరవండి.' : 'Take a photo of the sample ration card or open the sample.',
    uploadCancelled: te ? 'చిత్రం ఎంచుకోలేదు. మళ్లీ ప్రయత్నించండి.' : 'No image selected. Try again.',
    textNoFields: te ? 'ఉపయోగపడే కార్డు వివరాలు కనిపించలేదు. మరో ఫోటో తీయండి లేదా మాట్లాడి కొనసాగించండి.' : 'No supported card details matched. Retake the photo or continue with voice or text.',
    accessibilityImage: te ? 'ఎంచుకున్న పత్రం ప్రివ్యూ' : 'Selected document preview',
    advanced: te ? 'పత్ర భాష సెట్టింగులు' : 'Document language settings',
    downloadFailure: te ? 'నమూనాను డౌన్‌లోడ్ చేయలేకపోయాం.' : 'Could not download the sample.',
    errorUnsupported: te ? 'JPEG లేదా PNG చిత్రాన్ని ఎంచుకోండి.' : 'Choose a JPEG or PNG image.',
    printTitle: te ? 'రేషన్ కార్డు నమూనా' : 'Ration card sample',
    samplePrivacy: 'DEMONSTRATION ONLY — NOT A GOVERNMENT DOCUMENT',
  } : copy[language]
  const provider = useMemo(() => new BrowserOcrProvider(), [])
  const operationRef = useRef(0)
  const documentSequenceRef = useRef(0)
  const runSequenceRef = useRef(0)
  const documentIdRef = useRef<string | null>(null)
  const cancellationRef = useRef<Promise<void> | null>(null)
  const uploadRef = useRef<HTMLInputElement>(null)
  const cameraRef = useRef<HTMLInputElement>(null)
  const manualLanguagesRef = useRef(false)
  type CardSide = 'front' | 'back'
  const requestedSide = useRef<CardSide>('front')
  const [cardSides, setCardSides] = useState<Partial<Record<CardSide, { file: File; rotation: ImageRotation }>>>({})
  const [file, setFile] = useState<File | null>(null)
  const [documentSubject, setDocumentSubject] = useState<DocumentSubject | null>(null)
  const reviewRef = useRef<HTMLElement>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [imageInfo, setImageInfo] = useState<{ type: string; size: number; width: number; height: number } | null>(null)
  const [rotation, setRotation] = useState<ImageRotation>(0)
  const [languages, setLanguages] = useState<OcrLanguage[]>(() => defaultOcrLanguagesForInterface(language))
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<'idle' | 'validating' | 'preparing' | 'models' | 'recognition'>('idle')
  const [progress, setProgress] = useState<OcrProgress | null>(null)
  const [status, setStatus] = useState(text.noDocument)
  const [lastErrorCategory, setLastErrorCategory] = useState<string | null>(null)
  const [result, setResult] = useState<OcrResult | null>(null)
  const [mapping, setMapping] = useState<DocumentMappingResult | null>(null)
  const [selection, setSelection] = useState<Record<string, string | null>>({})
  const [editedValues, setEditedValues] = useState<Record<string, string>>({})
  const [editedByUser, setEditedByUser] = useState<Record<string, boolean>>({})
  const [reviewError, setReviewError] = useState('')

  useEffect(() => {
    if (documentAssociation && mapping?.candidates.some((candidate) => candidate.fieldId)) reviewRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }, [documentAssociation, mapping])

  function revokePreviewUrl(url: string | null) {
    if (url) URL.revokeObjectURL(url)
  }

  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  useEffect(() => {
    if (manualLanguagesRef.current) return
    setLanguages(defaultOcrLanguagesForInterface(language))
    setResult(null)
    setMapping(null)
    setSelection({})
  }, [language])

  useEffect(() => {
    const cameraInput = cameraRef.current
    const uploadInput = uploadRef.current
    const handleCameraCancel = () => {
      setStage('idle')
      setStatus(text.cameraCancelled)
    }
    const handleUploadCancel = () => {
      setStage('idle')
      setStatus(text.uploadCancelled)
    }
    cameraInput?.addEventListener('cancel', handleCameraCancel)
    uploadInput?.addEventListener('cancel', handleUploadCancel)
    return () => {
      cameraInput?.removeEventListener('cancel', handleCameraCancel)
      uploadInput?.removeEventListener('cancel', handleUploadCancel)
    }
  }, [text.cameraCancelled, text.uploadCancelled])

  useEffect(() => {
    return () => {
      void provider.cancel().catch((error: unknown) => {
        console.error('Public OCR worker cleanup failed.', error instanceof OcrProviderFailure ? error.category : 'worker-cleanup')
      })
    }
  }, [provider])

  function openPhoneCamera(side?: CardSide): void {
    if (side) requestedSide.current = side
    setLastErrorCategory(null)
    cameraRef.current?.click()
  }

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
    if (!citizen) setDocumentSubject(null)
    setImageInfo(null)
    setResult(null)
    setMapping(null)
    setSelection({})
    setEditedValues({})
    setEditedByUser({})
    setBusy(false)
    setStage('validating')
    setProgress(null)
    setLastErrorCategory(null)
    setReviewError('')
    setStatus(text.fileValidating)
    return { operation, documentId, cancellation: cancelProvider() }
  }

  async function acceptSelectedFile(selected: File | undefined, source: 'camera' | 'gallery' = 'gallery') {
    if (!selected) {
      setStage('idle')
      setStatus(source === 'camera' ? text.cameraCancelled : text.uploadCancelled)
      return
    }
    const side = requestedSide.current
    const { operation, documentId, cancellation } = beginDocumentChange()
    try {
      await cancellation
      const inspected = await inspectImageFile(selected, DEFAULT_MAX_DECODED_PIXELS)
      if (!isCurrent(operation, documentId, sessionId)) return
      const url = URL.createObjectURL(selected)
      if (!isCurrent(operation, documentId, sessionId)) {
        URL.revokeObjectURL(url)
        return
      }
      setPreviewUrl(url)
      setFile(selected)
      if (citizen) {
        if (!manualLanguagesRef.current) setLanguages(['eng', 'tel'])
        setCardSides((previous) => ({ ...previous, [side]: { file: selected, rotation: 0 } }))
      }
      setImageInfo({ type: inspected.type, size: selected.size, width: inspected.width, height: inspected.height })
      setRotation(0)
      setStage('idle')
      setLastErrorCategory(null)
      setStatus(source === 'camera' ? text.cameraCaptured : text.readySelected)
    } catch (error) {
      if (isCurrent(operation, documentId, sessionId)) {
        setStage('idle')
        setLastErrorCategory(diagnosticCategory(error))
        setStatus(messageFor(error, text))
      }
    }
  }

  async function selectFixture(id: DocumentFixtureId) {
    const { operation, documentId, cancellation } = beginDocumentChange()
    try {
      const fixture = getDocumentFixture(id)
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
      setImageInfo({ type: generated.type, size: image.size, width: fixture.width, height: fixture.height })
      setRotation(fixture.recommendedRotation ?? (fixture.sourceRotation === 90 ? 270 : 0))
      manualLanguagesRef.current = true
      setLanguages([...fixture.languages])
      setStage('idle')
      setLastErrorCategory(null)
      setStatus(text.sampleLoaded)
    } catch (error) {
      if (isCurrent(operation, documentId, sessionId)) {
        setStage('idle')
        setStatus(error instanceof ImageInputFailure ? messageFor(error, text) : text.errorGeneric)
      }
    }
  }

  async function selectBothSamples() {
    const { operation, documentId, cancellation } = beginDocumentChange()
    try {
      await cancellation
      const [front, back] = await Promise.all([createDocumentFixture('ration-card-front'), createDocumentFixture('ration-card-back')])
      const frontFile = new File([front.blob], front.filename, { type: front.type })
      const backFile = new File([back.blob], back.filename, { type: back.type })
      const inspected = await inspectImageFile(backFile, DEFAULT_MAX_DECODED_PIXELS)
      await inspectImageFile(frontFile, DEFAULT_MAX_DECODED_PIXELS)
      if (!isCurrent(operation, documentId, sessionId)) return
      setCardSides({ front: { file: frontFile, rotation: 0 }, back: { file: backFile, rotation: 0 } })
      setFile(backFile)
      setPreviewUrl(URL.createObjectURL(backFile))
      setImageInfo({ ...inspected, size: backFile.size })
      setRotation(0)
      // The sample is bilingual but its field labels/values are printed in Latin script.
      setLanguages(['eng'])
      manualLanguagesRef.current = false
      setStage('idle')
      setStatus(text.sampleLoaded)
    } catch (error) {
      if (isCurrent(operation, documentId, sessionId)) {
        setStage('idle')
        setStatus(messageFor(error, text))
      }
    }
  }

  async function clearDocument() {
    setCardSides({})
    setDocumentSubject(null)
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
    if (languages.includes(code) && languages.length === 1) {
      setStatus(text.languageRequired)
      return
    }
    manualLanguagesRef.current = true
    setLanguages((current) => current.includes(code)
      ? current.filter((value) => value !== code)
      : [...current, code])
    setResult(null)
    setMapping(null)
    setSelection({})
    setLastErrorCategory(null)
    if (file) setStatus(text.readySelected)
  }

  async function extract() {
    if (!(citizen ? Object.keys(cardSides).length : file) || !documentIdRef.current) {
      setStatus(text.errorUnsupported)
      return
    }
    if (documentAssociation && !documentSubject) {
      setStatus(documentAssociation[language]?.required ?? text.errorGeneric)
      return
    }
    if (!languages.length) {
      setStatus(text.languageRequired)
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
    setLastErrorCategory(null)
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
      const mappingTemplate = citizen
        ? { ...template, fields: template.fields.map((field) => ({
            ...field,
            documentField: documentSubject === 'declaring-parent' && ['houseNumber', 'district', 'pinCode', 'mandal', 'village', 'rationCardNumber', 'familyHeadName'].includes(field.documentField ?? '')
              ? field.documentField : undefined,
          })) }
        : template
      const inputs = citizen ? (['front', 'back'] as const).flatMap((side) => cardSides[side] ? [{ ...cardSides[side]!, side }] : []) : [{ file: file!, rotation, side: null }]
      const recognizedSides: OcrResult[] = []
      const incompleteSides: CardSide[] = []
      for (const input of inputs) {
        try {
          const prepared = await prepareImageForOcr(input.file, { left: 0, top: 0, width: 100, height: 100 }, input.rotation, DEFAULT_MAX_DECODED_PIXELS)
          if (!current()) return
          // Bilingual ration cards print Latin values; run the cheaper English model
          // first when selected, and reuse it for both sides. Other documents retain their original pipeline.
          const primaryLanguages = citizen && languages.includes('eng') ? ['eng'] as const : languages
          const canvas = citizen ? prepareRationCardCanvas(prepared.canvas) : prepared.canvas
          const diagnostics = { ...prepared.diagnostics, outputWidth: canvas.width, outputHeight: canvas.height }
          const modelLoadingDurationMs = await provider.initialize(primaryLanguages, reportProgress, 'best-int')
          if (!current()) return
          let recognized = await provider.recognize(canvas, primaryLanguages, diagnostics, modelLoadingDurationMs, reportProgress, input.side === 'back' ? 'sparse-text' : 'auto', 'best-int')
          if (!current()) return
          const expected = input.side === 'front' ? ['rationCardNumber', 'familyHeadName'] : ['village', 'mandal', 'district', 'houseNumber', 'pinCode']
          const found = (ocr: OcrResult) => new Set(mapDocumentText(ocr.extractedText, template, {
            documentId, runId, engineConfidence: ocr.engineConfidence,
          }).candidates.filter((candidate) => candidate.validationStatus === 'valid' && expected.includes(candidate.sourceField)).map((candidate) => candidate.sourceField))
          // Sparse OCR can read the label and value columns separately. Use
          // actual word positions to recover horizontal rows, not inferred values.
          const recoverRows = (ocr: OcrResult): OcrResult => {
            if (input.side !== 'back' || ocr.status !== 'success' || found(ocr).size === expected.length || !ocr.textBounds?.length) return ocr
            const rows = cardTextRows(ocr.textBounds)
            const reconstructed = { ...ocr, extractedText: rows }
            return [...found(reconstructed)].some((field) => !found(ocr).has(field))
              ? { ...ocr, extractedText: ocr.extractedText + '\n[OCR rows]\n' + rows, engineConfidence: null, textBounds: null }
              : ocr
          }
          recognized = recoverRows(recognized)
          if (citizen && found(recognized).size < expected.length) {
            // One contrast-enhanced retry per side. No repeated 2x full-phone-image
            // passes. When selected, the bilingual model is the fallback.
            try {
              const retryLanguages = languages
              const enhanced = prepareRationCardCanvas(prepared.canvas, true)
              const loading = await provider.initialize(retryLanguages, reportProgress, 'best-int')
              if (!current()) return
              let retry = await provider.recognize(enhanced, retryLanguages, {
                ...diagnostics, outputWidth: enhanced.width, outputHeight: enhanced.height, preprocessing: 'contrast',
              }, loading, reportProgress, input.side === 'back' ? 'single-block' : 'sparse-text', 'best-int')
              if (!current()) return
              retry = recoverRows(retry)
              if (retry.status === 'success') {
                // Retain conflicts for explicit review (not only newly found fields).
                recognized = recognized.status === 'success'
                  ? { ...recognized, extractedText: recognized.extractedText + '\n[OCR pass]\n' + retry.extractedText, engineConfidence: null, textBounds: null }
                  : retry
              }
            } catch (error) {
              if (!current()) return
              setLastErrorCategory(diagnosticCategory(error))
            }
          }
          if (input.side && found(recognized).size < expected.length) incompleteSides.push(input.side)
          recognizedSides.push(recognized)
        } catch (error) {
          if (!current()) return
          if (input.side) incompleteSides.push(input.side)
          if (!citizen || inputs.length === 1) throw error
          setLastErrorCategory(diagnosticCategory(error))
        }
      }
      const successful = recognizedSides.filter((item) => item.status === 'success')
      const first = successful[0] ?? recognizedSides[0]
      if (!first) throw new Error('No image available.')
      const recognized: OcrResult = successful.length > 1 ? {
        ...first, status: 'success', errorCategory: null,
        extractedText: successful.map((item) => item.extractedText).join('\n[OCR side]\n'),
        engineConfidence: null, textBounds: null,
      } : first
      if (!current()) return
      setResult(recognized)
      if (recognized.status === 'success') {
        const mapped = mapDocumentText(recognized.extractedText, mappingTemplate, {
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
          nextSelection[fieldId] = candidates.some((candidate) => candidate.sourceField === 'familyHeadName') && !currentState?.answered ? null : currentState?.value !== null && currentState?.value !== undefined
            ? 'existing'
            : unique && validCandidates[0]?.validationStatus === 'valid'
              ? validCandidates[0].id
              : null
        }
        setSelection(nextSelection)
        setEditedValues(Object.fromEntries(mapped.candidates.map((candidate) => [
          candidate.id,
          citizen ? candidate.normalizedValue ?? candidate.originalValue : candidate.originalValue,
        ])))
        setEditedByUser({})
        const supportedFields = mapped.candidates.filter((candidate) => candidate.fieldId !== null).length
        setStatus(supportedFields > 0 ? (citizen && incompleteSides.length ? (te ? 'కొన్ని వివరాలు చదవలేకపోయాము. లభించిన వివరాలను నిర్ధారించండి. అవసరమైతే మళ్లీ ఫోటో తీయండి లేదా మిగిలిన వివరాలు చెప్పండి.' : 'Some card details could not be read. Confirm the available details, retake the photo if needed, or answer the remaining questions.') : text.recognitionComplete) : text.textNoFields)
      } else {
        setStatus(text.noText)
      }
      setStage('idle')
    } catch (error) {
      if (!current()) return
      setResult(null)
      setMapping(null)
      setStage('idle')
      setLastErrorCategory(diagnosticCategory(error))
      setStatus(messageFor(error, text))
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
    setLastErrorCategory('cancelled')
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
    setImageInfo(null)
    setResult(null)
    setMapping(null)
    setLastErrorCategory('preview-decode-failed')
    setStatus(text.errorDecode)
    void cancelProvider().catch(() => setStatus(text.errorEngine))
  }

  const groupedCandidates = mapping ? groupByField(mapping.candidates) : new Map<string, MappedDocumentCandidate[]>()
  const selectedCandidateCount = Object.values(selection).filter((value) => value && value !== 'existing').length

  function effectiveValue(candidate: MappedDocumentCandidate): string {
    return editedValues[candidate.id] ?? candidate.originalValue
  }

  function candidateValidation(candidate: MappedDocumentCandidate) {
    const field = template.fields.find((item) => item.id === candidate.fieldId)
    return validateMappedDocumentValue(candidate, field, effectiveValue(candidate), template.dateFormat)
  }

  function choose(fieldId: string, option: string | null) {
    setSelection((current) => ({ ...current, [fieldId]: option }))
  }

  function chooseDocumentSubject(value: string) {
    if (value !== 'declaring-parent' && value !== 'beneficiary' && value !== 'uncertain') return
    setDocumentSubject(value)
    setResult(null)
    setMapping(null)
    setSelection({})
    setStatus(file ? text.readySelected : text.noDocument)
  }

  function acceptReview(nextMode: 'voice' | 'text' = 'text') {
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
      }, nextMode)
      setReviewError('')
    } catch {
      setReviewError(text.acceptFailure)
    }
  }

  async function downloadFixture(id: DocumentFixtureId): Promise<void> {
    try {
      const generated = await createDocumentFixture(id)
      const url = URL.createObjectURL(generated.blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = generated.filename
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setLastErrorCategory('sample-download-failed')
      setStatus(text.downloadFailure)
    }
  }

  async function printFixture(id: DocumentFixtureId): Promise<void> {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setStatus(text.printBlocked)
      return
    }
    try {
      const generated = await createDocumentFixture(id)
      const url = URL.createObjectURL(generated.blob)
      const title = printWindow.document.createElement('title')
      title.textContent = text.printTitle
      const style = printWindow.document.createElement('style')
      style.textContent = 'body{font-family:Arial,sans-serif;margin:1.5rem;text-align:center}p{font-weight:700;color:#9b2d26}img{display:block;height:auto;max-height:85vh;max-width:100%;margin:1rem auto}@media print{body{margin:0}img{max-height:100vh}}'
      const notice = printWindow.document.createElement('p')
      notice.textContent = text.samplePrivacy
      const image = printWindow.document.createElement('img')
      image.alt = text.accessibilityImage
      image.onload = () => {
        try {
          printWindow.focus()
          printWindow.print()
        } catch {
          setStatus(text.printFailure)
        }
      }
      image.onerror = () => {
        URL.revokeObjectURL(url)
        printWindow.close()
        setStatus(text.printFailure)
      }
      printWindow.document.head.replaceChildren(title, style)
      printWindow.document.body.replaceChildren(notice, image)
      printWindow.addEventListener('pagehide', () => URL.revokeObjectURL(url), { once: true })
      image.src = url
    } catch {
      printWindow.close()
      setLastErrorCategory('sample-print-failed')
      setStatus(text.printFailure)
    }
  }

  const samples = documentFixtures.filter((fixture) =>
    !fixture.evaluationOnly && ['english-card', 'hindi-card', 'telugu-card', 'address-proof'].includes(fixture.id),
  )
  const primarySample = samples.find((sample) => sample.id === preferredSample[language])
  const otherSamples = samples.filter((sample) => sample.id !== preferredSample[language])

  return (
    <div className="public-document-flow" lang={language}>
      <header className="page-heading">
        {!citizen && <p className="section-kicker">{text.selectDocument}</p>}
        <h1>{text.title}</h1>
        <p>{text.intro}</p>
      </header>
      <section className="diagnostic-card public-document-privacy" aria-label={text.title}>
        <strong>{text.privacy}</strong>
        <p>{text.privacySpeech}</p>
      </section>

      <section className="diagnostic-card" aria-labelledby="public-document-input-title">
        <h2 id="public-document-input-title">{text.selectDocument}</h2>
        {citizen && <div className="public-document-samples">
          <section className="public-document-card-guide" aria-labelledby="ration-card-guide-title">
            <h3 id="ration-card-guide-title">{te ? 'ఈ రకమైన రేషన్ కార్డును స్కాన్ చేయండి' : 'Scan this type of ration card'}</h3>
            <p>{te ? 'కింద చూపిన తెలంగాణ ఆహార భద్రత కార్డు ముందు, వెనుక వైపులను చూడండి. పాత కార్డులు లేదా ఇతర నమూనాలు సరిగ్గా చదవబడకపోవచ్చు.' : 'Compare your card with the Telangana Food Security Card shown below. Older cards or other layouts may not scan correctly.'}</p>
            <img src="/guides/telangana-ration-card-reference.webp" alt={te ? 'తెలంగాణ రేషన్ కార్డు ముందు, వెనుక వైపుల నమూనా — వ్యక్తిగత వివరాలు దాచబడ్డాయి' : 'Telangana ration card front and back reference, with personal details obscured'} width={840} height={860} decoding="async" />
            <small>{te ? 'కార్డు రకాన్ని గుర్తించడానికి మాత్రమే. వివరాలను పరీక్షించడానికి కింద ఉన్న నమూనాను తెరవండి.' : 'Reference only. To try OCR with sample data, use Open sample below.'}</small>
          </section>
          <p>{te ? 'ముందు వైపు, వెనుక వైపు ఫోటోలు తీయండి. ఒక వైపు మాత్రమే ఉన్నా కొనసాగవచ్చు.' : 'Capture the front and back. You can continue with just one side.'}</p>
          <div className="public-document-card-sides">
            {(['front', 'back'] as const).map((side) => <div key={side} className="public-document-card-side">
              <strong>{side === 'front' ? (te ? 'ముందు వైపు' : 'Front side') : (te ? 'వెనుక వైపు' : 'Back side')}</strong>
              <small>{cardSides[side] ? (te ? 'ఫోటో సిద్ధంగా ఉంది' : 'Photo ready') : (te ? 'ఫోటో అవసరం లేదు, ఐచ్ఛికం' : 'Optional photo')}</small>
              <button type="button" className="button button-primary" disabled={busy || stage === 'validating'} onClick={() => openPhoneCamera(side)}>{side === 'front' ? (te ? 'ముందు ఫోటో తీయండి' : 'Capture front') : (te ? 'వెనుక ఫోటో తీయండి' : 'Capture back')}</button>
              <button type="button" className="button button-secondary" disabled={busy || stage === 'validating'} onClick={() => { requestedSide.current = side; uploadRef.current?.click() }}>{side === 'front' ? (te ? 'ముందు చిత్రం ఎంచుకోండి' : 'Choose front image') : (te ? 'వెనుక చిత్రం ఎంచుకోండి' : 'Choose back image')}</button>
            </div>)}
          </div>
          <button type="button" className="button button-secondary" disabled={busy || stage === 'validating'} onClick={() => void selectBothSamples()}>{te ? 'నమూనా తెరవండి' : 'Open sample'}</button>
          <details><summary>{te ? 'నమూనా చిత్రాలు డౌన్‌లోడ్ చేయండి' : 'Download sample images'}</summary>
            <button type="button" className="button button-quiet" onClick={() => void downloadFixture('ration-card-front')}>{te ? 'ముందు వైపు నమూనా' : 'Download front sample'}</button>
            <button type="button" className="button button-quiet" onClick={() => void downloadFixture('ration-card-back')}>{te ? 'వెనుక వైపు నమూనా' : 'Download back sample'}</button>
          </details>
        </div>}
        <p className="public-document-photo-guidance">{text.photoGuidance}</p>
        <div className="public-document-actions">
          {!citizen && <><button type="button" className="button button-primary" disabled={busy} onClick={() => openPhoneCamera()}>{text.camera}</button>
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => uploadRef.current?.click()}>{text.upload}</button></>}
          <button type="button" className="button button-quiet" disabled={(!file && !Object.keys(cardSides).length) || busy} onClick={() => void clearDocument()}>{text.remove}</button>
          <input ref={cameraRef} className="public-document-file" type="file" accept="image/jpeg,image/png" capture="environment" aria-label={text.camera} disabled={busy} onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void acceptSelectedFile(selected, 'camera')
          }} />
          <input ref={uploadRef} className="public-document-file" type="file" accept="image/jpeg,image/png" aria-label={text.upload} disabled={busy} onChange={(event) => {
            const selected = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            void acceptSelectedFile(selected, 'gallery')
          }} />
        </div>
        {documentAssociation?.[language] && (
          <fieldset className="public-document-association" aria-describedby="public-document-association-note" disabled={busy}>
            <legend>{documentAssociation[language].prompt}</legend>
            <label>
              <input type="radio" name="document-subject" value="declaring-parent" checked={documentSubject === 'declaring-parent'} onChange={(event) => chooseDocumentSubject(event.currentTarget.value)} />
              {documentAssociation[language].declaringParent}
            </label>
            <label>
              <input type="radio" name="document-subject" value="beneficiary" checked={documentSubject === 'beneficiary'} onChange={(event) => chooseDocumentSubject(event.currentTarget.value)} />
              {documentAssociation[language].beneficiary}
            </label>
            <label>
              <input type="radio" name="document-subject" value="uncertain" checked={documentSubject === 'uncertain'} onChange={(event) => chooseDocumentSubject(event.currentTarget.value)} />
              {documentAssociation[language].uncertain}
            </label>
            <p id="public-document-association-note">{te ? 'తండ్రి లేదా తల్లి రేషన్ కార్డులో ఉన్న నంబర్, గ్రామం, మండలం, జిల్లా, ఇంటి నంబర్, పిన్ కోడ్ వివరాలను తీసుకుంటాము. కనిపించని వివరాలను తర్వాత అడుగుతాము.' : 'We suggest the parent’s ration card number, village, mandal, district, house number and PIN when visible. Missing details are asked later.'}</p>
          </fieldset>
        )}
        {!citizen && primarySample && (
          <details open={!documentAssociation}>
            <summary>{language === 'te-IN' ? 'నమూనా / పరీక్ష కార్డులు' : language === 'hi-IN' ? 'प्रदर्शन / परीक्षण कार्ड' : 'Demonstration / testing cards'}</summary>
          <div className="public-document-primary-sample">
            <h3>{text.sampleLabel}</h3>
            <ul className="public-document-samples">
              <li key={primarySample.id}>
                <div>
                  <strong>{publicSampleTitles[language][primarySample.id] ?? primarySample.title}</strong>
                  <p>{text.identityCardFields}</p>
                </div>
                <div className="public-document-sample-actions">
                  <button type="button" className="button button-secondary" disabled={busy} onClick={() => void selectFixture(primarySample.id)}>{text.sample}</button>
                  <button type="button" className="button button-quiet" onClick={() => void downloadFixture(primarySample.id)}>{text.downloadSample}</button>
                  <button type="button" className="button button-quiet" onClick={() => void printFixture(primarySample.id)}>{text.printSample}</button>
                </div>
              </li>
            </ul>
          </div>
          </details>
        )}
        <details className="diagnostic-card public-document-advanced">
          <summary>{text.advanced}</summary>
          {!citizen && <ul className="public-document-samples">
            {otherSamples.map((sample) => (
              <li key={sample.id}>
                <div>
                  <strong>{publicSampleTitles[language][sample.id] ?? sample.title}</strong>
                  <p>{sample.id === 'address-proof' ? text.addressSheetFields : text.identityCardFields}</p>
                </div>
                <div className="public-document-sample-actions">
                  <button type="button" className="button button-secondary" disabled={busy} onClick={() => void selectFixture(sample.id)}>{text.sample}</button>
                  <button type="button" className="button button-quiet" onClick={() => void downloadFixture(sample.id)}>{text.downloadSample}</button>
                  <button type="button" className="button button-quiet" onClick={() => void printFixture(sample.id)}>{text.printSample}</button>
                </div>
              </li>
            ))}
          </ul>}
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
          <p>{text.imageLimits}</p>
        </details>
        {!citizen && status !== text.noDocument && <p className="public-document-status">{status}</p>}
      </section>

      {citizen && Object.keys(cardSides).length > 0 && <section className="diagnostic-card" aria-labelledby="card-photos-title">
        <h2 id="card-photos-title">{text.preview}</h2>
        <div className="public-document-card-sides">
          {(['front', 'back'] as const).map((side) => {
            const photo = cardSides[side]
            const label = side === 'front' ? (te ? 'ముందు వైపు' : 'Front side') : (te ? 'వెనుక వైపు' : 'Back side')
            return photo && <div key={side} className="public-document-card-side">
              <strong>{label}</strong>
              <CardPhotoPreview file={photo.file} rotation={photo.rotation} label={label} />
              <label>{text.rotate}
                <select aria-label={label + ' — ' + text.rotate} value={photo.rotation} disabled={busy || stage === 'validating'} onChange={(event) => {
                  const nextRotation = Number(event.target.value) as ImageRotation
                  setCardSides((current) => current[side] ? { ...current, [side]: { ...current[side]!, rotation: nextRotation } } : current)
                  setResult(null)
                  setMapping(null)
                  setSelection({})
                  setLastErrorCategory(null)
                  setStatus(text.readySelected)
                }}>
                  <option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
                </select>
              </label>
            </div>
          })}
        </div>
      </section>}
      {!citizen && <section className="diagnostic-card" aria-labelledby="public-document-preview-title">
        <h2 id="public-document-preview-title">{text.preview}</h2>
        {previewUrl ? (
          <>
            <div className="public-document-preview">
              <img src={previewUrl} alt={text.accessibilityImage} style={{ transform: `rotate(${rotation}deg)` }} onError={failPreview} />
            </div>
            {!documentAssociation && imageInfo && <p>{text.diagnosticImage}: {imageInfo.type} · {imageInfo.size.toLocaleString(language)} bytes · {imageInfo.width} × {imageInfo.height}</p>}
            <p>{text.retakeHint}</p>
            <label>{text.rotate}
              <select aria-label={text.rotate} value={rotation} disabled={busy} onChange={(event) => {
                const nextRotation = Number(event.target.value) as ImageRotation
                setRotation(nextRotation)
                setResult(null)
                setMapping(null)
                setSelection({})
                setLastErrorCategory(null)
                setStatus(text.readySelected)
              }}>
                <option value={0}>0°</option><option value={90}>90°</option><option value={180}>180°</option><option value={270}>270°</option>
              </select>
            </label>
          </>
        ) : <p>{text.noDocument}</p>}
      </section>}

      <section className="diagnostic-card" aria-labelledby="public-document-extract-title">
        <h2 id="public-document-extract-title">{text.extract}</h2>
        {!documentAssociation && <p className="public-document-active-languages">{text.activeLanguages}: <bdi>{languages.join(' + ') || text.noValue}</bdi></p>}
        <div className="public-document-actions">
          <button type="button" className="button button-primary" disabled={busy || stage === 'validating' || !(citizen ? Object.keys(cardSides).length : file) || !languages.length || Boolean(documentAssociation && !documentSubject)} onClick={() => void extract()}>{text.extract}</button>
          {(!citizen || busy) && <button type="button" className="button button-secondary" disabled={!busy} onClick={() => void cancelExtraction()}>{text.cancel}</button>}
          {(!citizen || (!busy && file && result?.status === 'no-text')) && <button type="button" className="button button-secondary" disabled={busy || !file || Boolean(documentAssociation && !documentSubject)} onClick={() => void extract()}>{text.retry}</button>}
        </div>
        <div className="public-document-status" aria-busy={busy}>
          <p role="status" aria-live="polite">{status}</p>

          {busy && <progress aria-label={stage === 'models' ? text.progressModel : stage === 'recognition' ? text.progressRecognition : text.preparing} max={1} value={progress?.progress ?? 0} />}
        </div>
      </section>

      <details className="diagnostic-card public-ocr-diagnostics">
        <summary>{text.ocrDiagnostics}</summary>
        <p>{text.diagnosticPrivacy}</p>
        <dl>
          <div><dt>{text.diagnosticLanguages}</dt><dd>{languages.join(' + ') || text.noValue}</dd></div>
          <div><dt>{text.diagnosticImage}</dt><dd>{imageInfo
            ? `${imageInfo.type} · ${imageInfo.size.toLocaleString(language)} bytes · ${imageInfo.width} × ${imageInfo.height}`
            : text.noValue}</dd></div>
          <div><dt>{text.diagnosticOutcome}</dt><dd>{result?.status ?? (busy ? stage : text.recognitionIdle)}</dd></div>
          <div><dt>{text.diagnosticScore}</dt><dd>{result?.status === 'success' && result.engineConfidence !== null
            ? `${result.engineConfidence.toFixed(1)} / 100 ${text.uncalibrated}`
            : text.noValue}</dd></div>
          <div><dt>{text.diagnosticCharacters}</dt><dd>{result?.status === 'success' || result?.status === 'no-text' ? result.extractedText.length : text.noValue}</dd></div>
          <div><dt>{text.diagnosticMapped}</dt><dd>{mapping?.candidates.filter((candidate) => candidate.fieldId !== null).length ?? text.noValue}</dd></div>
          <div><dt>{text.diagnosticError}</dt><dd>{lastErrorCategory ?? text.noValue}</dd></div>
        </dl>
      </details>

      {mapping && result?.status === 'success' && (
        <section ref={reviewRef} className="diagnostic-card public-document-review" aria-labelledby="public-document-review-title">
          <h2 id="public-document-review-title">{text.resultTitle}</h2>
          <p>{text.resultIntro}</p>
          {!citizen && <dl className="public-document-counts">
            <div><dt>{text.counts}</dt><dd>{text.validCount}: {mapping.candidates.filter((candidate) => candidate.validationStatus === 'valid' || candidate.validationStatus === 'ambiguous').length}</dd></div>
            <div><dt>{text.conflictCount}</dt><dd>{mapping.conflictCount}</dd></div>
            <div><dt>{text.invalidCount}</dt><dd>{mapping.invalidCount + mapping.unsupportedFields.length}</dd></div>
            <div><dt>{text.selected}</dt><dd>{selectedCandidateCount}</dd></div>
          </dl>}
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
                    <span>{text.keepExisting}: <strong lang={language}>{displayReviewValue(field, state.value, language, template.dateFormat)}</strong></span>
                  </label>
                )}
                {candidates.map((candidate) => {
                  const edited = effectiveValue(candidate)
                  const displayedValue = displayReviewValue(field, edited, language, template.dateFormat)
                  const validation = candidateValidation(candidate)
                  const allowed = validation.valid
                  const sourceValues = [candidate.originalValue, ...candidate.duplicateOriginalValues].join(' · ')
                  const familyHead = candidate.sourceField === 'familyHeadName'
                  const familyLabel = te ? 'ఈ వ్యక్తి తల్లి లేదా తండ్రి అని నిర్ధారిస్తున్నాను' : 'I confirm this person is the applicant’s mother or father'
                  const choiceLabel = familyHead ? familyLabel : candidates.length > 1 || state?.answered ? text.useCandidate : text.exclude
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
                          <span>{familyHead ? familyLabel : text.useCandidate}</span>
                        </label>
                      )}
                      <label className="public-document-value">{text.edit}
                        <input
                          aria-label={`${localizedText(field.label, language)} ${text.edit} ${candidate.id}`}
                          value={displayedValue}
                          onChange={(event) => {
                            const newValue = event.currentTarget.value
                            setEditedValues((current) => ({ ...current, [candidate.id]: newValue }))
                            setEditedByUser((current) => ({ ...current, [candidate.id]: true }))
                            if (familyHead) choose(fieldId, null)
                          }}
                        />
                      </label>
                      <small>{text.sourceValue}: <bdi dir="auto">{sourceValues}</bdi></small>
                      {familyHead && <small>{te ? 'పేరు తప్పైతే సరిచేయండి. నిర్ధారించకపోతే వాయిస్‌లో అడుగుతాము.' : 'Correct the name if needed. If not confirmed, we will ask for it by voice or text.'}</small>}
                      {(candidate.validationStatus !== 'valid' || !allowed) && <small role="alert">{candidate.validationStatus === 'ambiguous' ? text.conflict : te ? text.invalid : validation.warning ?? text.invalid}</small>}
                    </div>
                  )
                })}
              </fieldset>
            )
          })}
          {!citizen && mapping.unsupportedFields.length > 0 && (
            <div className="public-document-unmapped">
              <h3>{text.invalidCount}</h3>
              {mapping.unsupportedFields.map((field, index) => <p key={`${field.sourceField}-${index}`}>{field.originalValue} — {text.fieldUnmapped}</p>)}
            </div>
          )}
          <p>{text.unresolved}</p>
          {reviewError && <p className="status-message status-error" role="alert">{reviewError}</p>}
          <div className="public-document-actions">
            {citizen ? <>
              <button type="button" className="button button-primary" disabled={!selectedCandidateCount} onClick={() => acceptReview('voice')}>{te ? 'వివరాలు నిర్ధారించి మాట్లాడి కొనసాగించండి' : 'Confirm details and continue by voice'}</button>
              <button type="button" className="button button-secondary" disabled={!selectedCandidateCount} onClick={() => acceptReview('text')}>{te ? 'వివరాలు నిర్ధారించి టైప్ చేయండి' : 'Confirm details and continue by text'}</button>
            </> : <button type="button" className="button button-primary" onClick={() => acceptReview()}>{text.accept}</button>}
            {!citizen && <><button type="button" className="button button-secondary" onClick={() => cameraRef.current?.click()}>{text.retake}</button>
            <button type="button" className="button button-secondary" onClick={() => uploadRef.current?.click()}>{text.upload}</button></>}
            {citizen && <button type="button" className="button button-secondary" onClick={() => document.getElementById('public-document-input-title')?.scrollIntoView({ block: 'start' })}>{te ? 'మరో వైపు ఫోటో తీయండి / మార్చండి' : 'Add or retake a side'}</button>}
            {citizen && onContinueByVoice && <button type="button" className="button button-secondary" onClick={onContinueByVoice}>{te ? 'స్కాన్ లేకుండా మాట్లాడి కొనసాగించండి' : 'Continue by voice without this document'}</button>}
            <button type="button" className="button button-quiet" onClick={onContinueWithoutDocument}>{text.continueWithout}</button>
          </div>
        </section>
      )}
      {result?.status === 'no-text' && <p role="status">{text.noText}</p>}
      {!(mapping && result?.status === 'success') && (
        <div className="public-document-actions public-document-footer-actions">
          {citizen && onContinueByVoice && <button type="button" className="button button-secondary" onClick={onContinueByVoice}>{te ? 'స్కాన్ లేకుండా మాట్లాడి కొనసాగించండి' : 'Continue by voice without this document'}</button>}
          <button type="button" className="button button-secondary" onClick={onContinueWithoutDocument}>{text.continueWithout}</button>
        </div>
      )}
    </div>
  )
}
