import type { InterfaceLanguage } from '../i18n'

interface PosterCopy {
  kicker: string
  title: string
  intro: string
  service: string
  language: string
  destination: string
  preview: string
  instructionsHeading: string
  instructions: readonly string[]
  supportedLanguages: string
  independentDisclaimer: string
  pending: string
  localWarning: string
  copy: string
  copied: string
  download: string
  print: string
  qrAlt: string
  qrError: string
  copyError: string
  generationStatus: string
}

interface EntryCopy {
  kicker: string
  unavailable: string
  invalidLanguage: string
  invalidParameters: string
  pending: string
  demoScope: string
  continue: string
  serviceInfo: string
  browse: string
  noPermissions: string
}

export const qrCopy = {
  'en-US': {
    posters: {
      kicker: 'For public service locations and community partners',
      title: 'Application QR Codes',
      intro: 'Scan the QR code with your phone camera, or start directly on this device. Choose a language to download or print a poster for a service center.',
      service: 'Service',
      language: 'Preferred language',
      destination: 'Human-readable destination',
      preview: 'Poster preview',
      instructionsHeading: 'How to use',
      instructions: ['Scan this QR code with your phone camera.', 'Choose document scan, voice or text when offered.', 'Review every answer before confirming the fictional draft.'],
      supportedLanguages: 'Supported languages',
      independentDisclaimer: 'Independent prototype. Not affiliated with or endorsed by any government authority. A printed QR code is not proof of government issuance.',
      pending: 'Information-only preview. Guided completion for this service is unavailable.',
      localWarning: 'This QR code points to localhost and will not work from another device. Configure a trusted HTTPS deployment origin before printing for public use.',
      copy: 'Copy destination URL',
      copied: 'Destination URL copied.',
      download: 'Download PNG',
      print: 'Print A4 poster',
      qrAlt: 'QR code for the selected SevaTatkal AI service',
      qrError: 'The QR code could not be generated.',
      copyError: 'The URL could not be copied. Select and copy the destination shown above.',
      generationStatus: 'Generating QR code…',
    },
    entry: {
      kicker: 'Service entry',
      unavailable: 'This service ID is not in the service registry. No external destination was opened.',
      invalidLanguage: 'This language is not supported for the selected service. Choose one of its listed languages from the language selector.',
      invalidParameters: 'This link contains unsupported parameters. Only a supported language preference is allowed.',
      pending: 'This service is information-only. Guided application preparation is not available in this prototype.',
      demoScope: 'This is a fictional demonstration. It does not prepare a verified government form, determine eligibility, or submit an application.',
      continue: 'Continue to document, voice or text options',
      serviceInfo: 'View service information',
      browse: 'Browse services directly',
      noPermissions: 'This page does not request camera or microphone access. You can choose an option on the next page.',
    },
  },
  'te-IN': {
    posters: {
      kicker: 'ప్రజా సేవా కేంద్రాలు మరియు సమాజ భాగస్వాముల కోసం',
      title: 'దరఖాస్తు క్యూఆర్ కోడ్‌లు',
      intro: 'ఫోన్ కెమెరాతో క్యూఆర్ కోడ్ స్కాన్ చేయండి లేదా ఈ పరికరంలోనే డెమో ప్రారంభించండి. భాష ఎంచుకుని పోస్టర్ డౌన్‌లోడ్ లేదా ప్రింట్ చేయండి.',
      service: 'సేవ',
      language: 'ప్రాధాన్య భాష',
      destination: 'చదవగల గమ్యస్థానం',
      preview: 'పోస్టర్ ప్రివ్యూ',
      instructionsHeading: 'ఎలా ఉపయోగించాలి',
      instructions: ['మీ ఫోన్ కెమెరాతో ఈ QR కోడ్‌ను స్కాన్ చేయండి.', 'అందుబాటులో ఉన్నప్పుడు పత్ర స్కాన్, వాయిస్ లేదా టెక్స్ట్‌ను ఎంచుకోండి.', 'కల్పిత ముసాయిదాను నిర్ధారించే ముందు ప్రతి సమాధానాన్ని పరిశీలించండి.'],
      supportedLanguages: 'మద్దతు ఉన్న భాషలు',
      independentDisclaimer: 'స్వతంత్ర నమూనా. ఏ ప్రభుత్వ సంస్థతోనూ అనుబంధం లేదా ఆమోదం లేదు. ముద్రించిన QR కోడ్ ప్రభుత్వ జారీకి రుజువు కాదు.',
      pending: 'సమాచారం కోసం మాత్రమే ప్రివ్యూ. ఈ సేవకు మార్గదర్శక దరఖాస్తు సౌకర్యం అందుబాటులో లేదు.',
      localWarning: 'ఈ QR కోడ్ localhost‌కు సూచిస్తుంది; ఇతర పరికరంలో పనిచేయదు. ప్రజలకు ముద్రించే ముందు విశ్వసనీయ HTTPS అమలు మూలాన్ని కాన్ఫిగర్ చేయండి.',
      copy: 'గమ్యస్థాన URL‌ను కాపీ చేయండి',
      copied: 'గమ్యస్థాన URL కాపీ చేయబడింది.',
      download: 'PNG డౌన్‌లోడ్ చేయండి',
      print: 'A4 పోస్టర్‌ను ముద్రించండి',
      qrAlt: 'ఎంచుకున్న SevaTatkal AI సేవ కోసం QR కోడ్',
      qrError: 'QR కోడ్ రూపొందించలేకపోయాము.',
      copyError: 'URL‌ను కాపీ చేయలేకపోయాము. పై గమ్యస్థానాన్ని ఎంచుకుని కాపీ చేయండి.',
      generationStatus: 'QR కోడ్ రూపొందుతోంది…',
    },
    entry: {
      kicker: 'సేవ ప్రవేశం',
      unavailable: 'ఈ సేవ ID సేవల జాబితాలో లేదు. బాహ్య గమ్యస్థానాన్ని తెరవలేదు.',
      invalidLanguage: 'ఎంచుకున్న సేవకు ఈ భాష మద్దతు లేదు. భాష ఎంపికలో జాబితా చేసిన భాషను ఎంచుకోండి.',
      invalidParameters: 'ఈ లింక్‌లో మద్దతు లేని పరామితులు ఉన్నాయి. మద్దతు ఉన్న భాష ప్రాధాన్యత మాత్రమే అనుమతించబడుతుంది.',
      pending: 'ఈ సేవ సమాచారం కోసం మాత్రమే. ఈ నమూనాలో మార్గదర్శక దరఖాస్తు తయారీ అందుబాటులో లేదు.',
      demoScope: 'ఇది కల్పిత ప్రదర్శన మాత్రమే. ఇది ధృవీకరించిన ప్రభుత్వ ఫారాన్ని తయారు చేయదు, అర్హతను నిర్ణయించదు లేదా దరఖాస్తును సమర్పించదు.',
      continue: 'పత్రం, వాయిస్ లేదా టెక్స్ట్ ఎంపికలకు కొనసాగండి',
      serviceInfo: 'సేవ సమాచారాన్ని చూడండి',
      browse: 'సేవలను నేరుగా చూడండి',
      noPermissions: 'ఈ పేజీ కెమెరా లేదా మైక్రోఫోన్ అనుమతిని అడగదు. తదుపరి పేజీలో మీరు ఒక ఎంపికను ఎంచుకోవచ్చు.',
    },
  },
  'hi-IN': {
    posters: {
      kicker: 'सार्वजनिक सेवा केंद्रों और सामुदायिक भागीदारों के लिए',
      title: 'आवेदन के QR कोड',
      intro: 'फोन कैमरे से QR कोड स्कैन करें या इसी डिवाइस पर डेमो शुरू करें। भाषा चुनकर पोस्टर डाउनलोड या प्रिंट करें।',
      service: 'सेवा',
      language: 'पसंदीदा भाषा',
      destination: 'पढ़ने योग्य गंतव्य',
      preview: 'पोस्टर पूर्वावलोकन',
      instructionsHeading: 'उपयोग कैसे करें',
      instructions: ['अपने फ़ोन कैमरे से इस QR कोड को स्कैन करें।', 'विकल्प मिलने पर दस्तावेज़ स्कैन, आवाज़ या टेक्स्ट चुनें।', 'काल्पनिक मसौदे की पुष्टि से पहले हर उत्तर की समीक्षा करें।'],
      supportedLanguages: 'समर्थित भाषाएँ',
      independentDisclaimer: 'स्वतंत्र प्रोटोटाइप। किसी सरकारी प्राधिकरण से संबद्ध या अनुमोदित नहीं। छपा QR कोड सरकारी जारी होने का प्रमाण नहीं है।',
      pending: 'केवल जानकारी के लिए पूर्वावलोकन। इस सेवा के लिए निर्देशित आवेदन उपलब्ध नहीं है।',
      localWarning: 'यह QR कोड localhost पर जाता है और दूसरे डिवाइस से काम नहीं करेगा। सार्वजनिक उपयोग के लिए छापने से पहले विश्वसनीय HTTPS परिनियोजन मूल कॉन्फ़िगर करें।',
      copy: 'गंतव्य URL कॉपी करें',
      copied: 'गंतव्य URL कॉपी हो गया।',
      download: 'PNG डाउनलोड करें',
      print: 'A4 पोस्टर प्रिंट करें',
      qrAlt: 'चुनी गई SevaTatkal AI सेवा का QR कोड',
      qrError: 'QR कोड नहीं बनाया जा सका।',
      copyError: 'URL कॉपी नहीं हो सका। ऊपर दिए गए गंतव्य को चुनकर कॉपी करें।',
      generationStatus: 'QR कोड बनाया जा रहा है…',
    },
    entry: {
      kicker: 'सेवा प्रवेश',
      unavailable: 'यह सेवा ID सेवा सूची में नहीं है। कोई बाहरी गंतव्य नहीं खोला गया।',
      invalidLanguage: 'चुनी गई सेवा के लिए यह भाषा समर्थित नहीं है। भाषा चयन में सूचीबद्ध भाषा चुनें।',
      invalidParameters: 'इस लिंक में असमर्थित पैरामीटर हैं। केवल समर्थित भाषा प्राथमिकता की अनुमति है।',
      pending: 'यह सेवा केवल जानकारी के लिए है। इस प्रोटोटाइप में निर्देशित आवेदन तैयारी उपलब्ध नहीं है।',
      demoScope: 'यह काल्पनिक प्रदर्शन है। यह सत्यापित सरकारी फॉर्म तैयार नहीं करता, पात्रता तय नहीं करता या आवेदन जमा नहीं करता।',
      continue: 'दस्तावेज़, आवाज़ या टेक्स्ट विकल्पों पर जाएँ',
      serviceInfo: 'सेवा जानकारी देखें',
      browse: 'सेवाएँ सीधे देखें',
      noPermissions: 'यह पेज कैमरा या माइक्रोफ़ोन की अनुमति नहीं माँगता। अगले पेज पर आप विकल्प चुन सकते हैं।',
    },
  },
} satisfies Record<InterfaceLanguage, { posters: PosterCopy; entry: EntryCopy }>
