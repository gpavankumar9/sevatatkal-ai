export type InterfaceLanguage = 'en-US' | 'te-IN' | 'hi-IN'

export const i18n = {
  'en-US': {
    brandTag: 'Social Good · Scan. Speak. Apply.',
    find: 'Find a form',
    how: 'How it works',
    help: 'Help',
    start: 'Start an application',
    sample: 'Try a sample experience',
    headline: 'Simplifying paperwork. Empowering every citizen.',
    subhead: 'Accessible public services through QR, voice and document intelligence.',
    intro: 'SevaTatkal AI is an independent prototype. The fictional demo offers optional browser-local OCR, voice and text; QR scanning is not implemented.',
  },
  'te-IN': {
    brandTag: 'సులభమైన ఫారం తయారీ',
    find: 'ఫారంను కనుగొనండి',
    how: 'ఎలా పనిచేస్తుంది',
    help: 'సహాయం',
    start: 'దరఖాస్తు ప్రారంభించండి',
    sample: 'నమూనాను ప్రయత్నించండి',
    headline: 'పత్రాల పని సులభం.',
    subhead: 'మీ గొంతులో. మీ భాషలో.',
    intro: 'SevaTatkal AI స్వతంత్ర నమూనా. కల్పిత డెమోలో ఐచ్ఛిక స్థానిక బ్రౌజర్ OCR, వాయిస్ మరియు టెక్స్ట్ ఉన్నాయి; QR స్కానింగ్ ఇంకా లేదు.',
  },
  'hi-IN': {
    brandTag: 'सुलभ फॉर्म तैयारी',
    find: 'फॉर्म खोजें',
    how: 'यह कैसे काम करता है',
    help: 'मदद',
    start: 'आवेदन शुरू करें',
    sample: 'नमूना अनुभव आज़माएँ',
    headline: 'कागज़ी काम आसान हुआ।',
    subhead: 'आपकी आवाज़ में। आपकी भाषा में।',
    intro: 'SevaTatkal AI एक स्वतंत्र प्रोटोटाइप है। काल्पनिक डेमो में वैकल्पिक ब्राउज़र-स्थानीय OCR, आवाज़ और टेक्स्ट उपलब्ध हैं; QR स्कैनिंग अभी लागू नहीं है।',
  },
} satisfies Record<InterfaceLanguage, Record<string, string>>
