export type InterfaceLanguage = 'en-US' | 'te-IN' | 'hi-IN'

export const i18n = {
  'en-US': {
    brandTag: 'Accessible form preparation',
    find: 'Find a form',
    how: 'How it works',
    help: 'Help',
    start: 'Start an application',
    sample: 'Try a sample experience',
    headline: 'Paperwork made simple.',
    subhead: 'In your voice. In your language.',
    intro: 'FormBridge helps people prepare government and NGO application drafts with plain-language questions, voice or text, and clear review.',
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
    intro: 'సులభ ప్రశ్నలు, వాయిస్ లేదా టెక్స్ట్ మరియు స్పష్టమైన సమీక్షతో ప్రభుత్వ మరియు NGO దరఖాస్తుల డ్రాఫ్టులను తయారు చేయడంలో FormBridge సహాయపడుతుంది.',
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
    intro: 'FormBridge सरल प्रश्नों, आवाज़ या टेक्स्ट और स्पष्ट समीक्षा के साथ सरकारी और NGO आवेदन ड्राफ्ट तैयार करने में मदद करता है।',
  },
} satisfies Record<InterfaceLanguage, Record<string, string>>
