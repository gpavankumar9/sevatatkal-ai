import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApplicationConfirmation, ConversationTemplate } from '../engine/session-types'
import type { InterfaceLanguage } from '../i18n'
import { loadDetailedTemplate } from '../templates/registry'
import { createTelanganaConversationDemoTemplate } from '../templates/telangana/conversation-demo'
import { ConversationalApplication } from './ConversationalApplication'
import { StatusMessage } from './ExperienceComponents'
import { createFictionalDiagnosticPdf } from '../pdf/fictional-draft'

const copy = {
  'en-US': {
    title: 'Telangana fictional development walk-through',
    intro: 'Exercise the shared OCR, conversation, review, income and PDF-diagnostic components with fictional values. This route is for development and evaluation only.',
    notice: 'The Telangana form has not passed independent source, field-meaning, requirement, mapping or Telugu-output review. No complete government application or submission is available.',
    privacy: 'OCR runs in this browser. Browser speech recognition may use an external provider. Use only fictional information; do not enter real identity or applicant data.',
    consent: 'I understand this is a fictional prototype test, will use fictional values only, and that browser speech may be processed by an external provider.',
    continue: 'Continue to fictional test',
    workflowLabel: 'Telangana fictional test',
    workflowIntro: 'Choose a fictional sample document, start voice after pressing the button, or type answers. Scanning is optional. Microsoft Edge is recommended for Telugu speech in the hackathon demo; the available voice depends on your device.',
    workflowNotice: 'Fictional diagnostic only. This does not prepare a verified government application or submit information.',
    outputNote: 'Output language and form meanings are not verified. Text is preserved as entered; no automatic translation or transliteration is performed.',
    confirm: 'Confirm fictional test record',
    personal: 'Personal information',
    address: 'Address information',
    purpose: 'Certificate purpose',
    income: 'Income information',
    draftTitle: 'Fictional draft PDF preview',
    draftNotice: 'Synthetic summary of your reviewed fictional values. This is not a government form, legal application, or submission.',
    draftGenerating: 'Generating the local fictional summary…',
    draftReady: 'Fictional PDF preview is ready. No values were submitted or saved.',
    draftError: 'The fictional PDF could not be generated.',
    openPdf: 'Open PDF to print',
    downloadPdf: 'Download fictional PDF',
    loading: 'Loading the fictional Telangana diagnostic template…',
    templateError: 'The fictional diagnostic template could not be loaded.',
    scopeLabel: 'Developer-only · fictional evaluation',
    download: 'Download diagnostic PDF',
    open: 'Open diagnostic PDF to inspect or print it in your browser',
    reset: 'Clear local source and diagnostic',
  },
  'te-IN': {
    title: 'తెలంగాణ కల్పిత అభివృద్ధి ప్రయోగం',
    intro: 'కల్పిత విలువలతో పంచుకున్న OCR, సంభాషణ, సమీక్ష, ఆదాయ లెక్కింపు మరియు PDF నిర్ధారణ భాగాలను పరీక్షించండి. ఈ మార్గం అభివృద్ధి మరియు మూల్యాంకనం కోసం మాత్రమే.',
    notice: 'తెలంగాణ ఫారమ్‌కు మూలం, ఫీల్డ్ అర్థాలు, అవసరాలు, మ్యాపింగ్ లేదా తెలుగు అవుట్‌పుట్‌పై స్వతంత్ర సమీక్ష ఇంకా పూర్తికాలేదు. పూర్తి ప్రభుత్వ దరఖాస్తు లేదా సమర్పణ అందుబాటులో లేదు.',
    privacy: 'OCR ఈ బ్రౌజర్‌లోనే పనిచేస్తుంది. బ్రౌజర్ స్పీచ్ రికగ్నిషన్ బాహ్య సేవను ఉపయోగించవచ్చు. కల్పిత సమాచారమే ఉపయోగించండి; నిజమైన గుర్తింపు లేదా దరఖాస్తుదారు వివరాలు నమోదు చేయవద్దు.',
    consent: 'ఇది కల్పిత నమూనా పరీక్ష అని, కల్పిత విలువలనే ఉపయోగిస్తానని, బ్రౌజర్ వాయిస్ బాహ్య సేవ ద్వారా ప్రాసెస్ కావచ్చని అర్థం చేసుకున్నాను.',
    continue: 'కల్పిత పరీక్షకు కొనసాగండి',
    workflowLabel: 'తెలంగాణ కల్పిత పరీక్ష',
    workflowIntro: 'కల్పిత నమూనా పత్రాన్ని ఎంచుకోండి, బటన్ నొక్కిన తర్వాత వాయిస్ ప్రారంభించండి లేదా సమాధానాలను టైప్ చేయండి. స్కానింగ్ ఐచ్ఛికం. హ్యాకథాన్ తెలుగు ప్రదర్శనలో తెలుగు స్పీచ్ కోసం Microsoft Edgeను సిఫార్సు చేస్తున్నాం; అందుబాటులో ఉన్న వాయిస్ పరికరంపై ఆధారపడి ఉంటుంది.',
    workflowNotice: 'కల్పిత నిర్ధారణ మాత్రమే. ఇది ధృవీకరించిన ప్రభుత్వ దరఖాస్తును సిద్ధం చేయదు లేదా సమాచారాన్ని సమర్పించదు.',
    outputNote: 'అవుట్‌పుట్ భాష మరియు ఫారమ్ అర్థాలు ధృవీకరించబడలేదు. నమోదు చేసిన పాఠ్యం అలాగే ఉంచబడుతుంది; స్వయంచాలక అనువాదం లేదా లిప్యంతరీకరణ లేదు.',
    confirm: 'కల్పిత పరీక్ష వివరాలను నిర్ధారించండి',
    personal: 'వ్యక్తిగత సమాచారం',
    address: 'చిరునామా సమాచారం',
    purpose: 'ధ్రువపత్రం ప్రయోజనం',
    income: 'ఆదాయ సమాచారం',
    draftTitle: 'కల్పిత డ్రాఫ్ట్ PDF ప్రివ్యూ',
    draftNotice: 'మీరు పరిశీలించిన కల్పిత విలువల సింథటిక్ సారాంశం. ఇది ప్రభుత్వ ఫారమ్, చట్టపరమైన దరఖాస్తు లేదా సమర్పణ కాదు.',
    draftGenerating: 'స్థానిక కల్పిత సారాంశాన్ని సృష్టిస్తోంది…',
    draftReady: 'కల్పిత PDF ప్రివ్యూ సిద్ధంగా ఉంది. వివరాలు సమర్పించబడలేదు లేదా సేవ్ చేయబడలేదు.',
    draftError: 'కల్పిత PDF సృష్టించలేకపోయాము.',
    openPdf: 'ముద్రించడానికి PDF తెరవండి',
    downloadPdf: 'కల్పిత PDF డౌన్‌లోడ్ చేయండి',
    loading: 'కల్పిత తెలంగాణ నిర్ధారణ టెంప్లేట్‌ను లోడ్ చేస్తోంది…',
    templateError: 'కల్పిత నిర్ధారణ టెంప్లేట్‌ను లోడ్ చేయలేకపోయాము.',
    scopeLabel: 'డెవలపర్‌లకు మాత్రమే · కల్పిత మూల్యాంకనం',
    download: 'నిర్ధారణ PDF డౌన్‌లోడ్ చేయండి',
    open: 'బ్రౌజర్‌లో నిర్ధారణ PDF‌ను పరిశీలించడానికి లేదా ముద్రించడానికి తెరవండి',
    reset: 'స్థానిక మూలం మరియు నిర్ధారణ తొలగించండి',
  },
} satisfies Record<Extract<InterfaceLanguage, 'en-US' | 'te-IN'>, Record<string, string>>

const reviewGroups = [
  {
    id: 'personal',
    label: { 'en-US': copy['en-US'].personal, 'te-IN': copy['te-IN'].personal },
    fieldIds: ['opening-blank-1', 'opening-blank-2', 'gender', 'date-of-birth'],
  },
  {
    id: 'address',
    label: { 'en-US': copy['en-US'].address, 'te-IN': copy['te-IN'].address },
    fieldIds: ['locality-landmark', 'mandal', 'ward-village', 'house-number', 'ration-card-number', 'district', 'pin-code'],
  },
  {
    id: 'purpose',
    label: { 'en-US': copy['en-US'].purpose, 'te-IN': copy['te-IN'].purpose },
    fieldIds: ['certificate-purpose'],
  },
  {
    id: 'income',
    label: { 'en-US': copy['en-US'].income, 'te-IN': copy['te-IN'].income },
    fieldIds: [
      'annual-income-figures', 'annual-income-words', 'land-building-income',
      'business-income-present', 'business-description', 'business-income',
      'salary-income', 'daily-wage-income-present', 'daily-wage-description',
      'daily-wage-income', 'other-income', 'other-income-description', 'income-total',
    ],
  },
] as const

function TelanganaFictionalOutput({
  confirmation,
  language,
  template,
}: {
  confirmation: ApplicationConfirmation
  language: 'en-US' | 'te-IN'
  template: ConversationTemplate
}) {
  const text = copy[language]
  const [url, setUrl] = useState<string | null>(null)
  const [status, setStatus] = useState(text.draftGenerating)
  const [busy, setBusy] = useState(true)
  const operation = useRef(0)

  useEffect(() => {
    const request = ++operation.current
    let cancelled = false
    let createdUrl: string | null = null
    void createFictionalDiagnosticPdf(confirmation, template).then((bytes) => {
      if (cancelled || request !== operation.current) return
      const next = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      createdUrl = next
      setUrl(next)
      setStatus(text.draftReady)
    }).catch((error: unknown) => {
      if (!cancelled && request === operation.current) {
        setStatus(`${text.draftError} ${error instanceof Error ? error.message : ''}`.trim())
      }
    }).finally(() => {
      if (!cancelled && request === operation.current) setBusy(false)
    })
    return () => {
      cancelled = true
      if (createdUrl) URL.revokeObjectURL(createdUrl)
    }
  }, [confirmation, language, template, text.draftError, text.draftReady])

  return (
    <section className="diagnostic-card telangana-diagnostic-output" aria-labelledby="telangana-output-title" lang={language}>
      <h2 id="telangana-output-title">{text.draftTitle}</h2>
      <StatusMessage>{text.draftNotice}</StatusMessage>
      <p role="status" aria-live="polite">{busy ? text.draftGenerating : status}</p>
      {url && (
        <div className="telangana-diagnostic-links">
          <a className="button button-secondary" href={url} target="_blank" rel="noreferrer">{text.openPdf}</a>
          <a className="button button-secondary" href={url} download="fictional-telangana-diagnostic.pdf">{text.downloadPdf}</a>
        </div>
      )}
      {url && <iframe className="telangana-draft-preview" title={text.draftTitle} src={url} />}
    </section>
  )
}

export function TelanganaPreparationJourney({
  conversationLanguage,
  registerLanguageUpdater,
}: {
  conversationLanguage: InterfaceLanguage
  registerLanguageUpdater: (updater: ((language: InterfaceLanguage) => void) | null) => void
}) {
  const language = conversationLanguage === 'te-IN' ? 'te-IN' : 'en-US'
  const text = copy[language]
  const [consentAcknowledged, setConsentAcknowledged] = useState(false)
  const [consented, setConsented] = useState(false)
  const [confirmation, setConfirmation] = useState<ApplicationConfirmation | null>(null)
  const [templates, setTemplates] = useState<{ conversation: ConversationTemplate } | null>(null)
  const [templateError, setTemplateError] = useState('')

  const registerWorkflowLanguageUpdater = useCallback((updater: ((language: InterfaceLanguage) => void) | null) => {
    registerLanguageUpdater(updater ? (nextLanguage) => {
      setConfirmation(null)
      updater(nextLanguage)
    } : null)
  }, [registerLanguageUpdater])

  useEffect(() => {
    let current = true
    void loadDetailedTemplate('in-telangana-income-certificate').then((loaded) => {
      if (!loaded) throw new Error('The detailed Telangana template is unavailable.')
      const conversationTemplate = createTelanganaConversationDemoTemplate(loaded)
      if (current) setTemplates({ conversation: conversationTemplate })
    }).catch((error: unknown) => {
      if (current) setTemplateError(error instanceof Error ? error.message : 'Unknown template loading error.')
    })
    return () => { current = false }
  }, [])

  if (!consented) {
    return (
      <div className="page-container telangana-journey" lang={language}>
        <header className="page-heading">
          <p className="section-kicker">{text.scopeLabel}</p>
          <h1 lang={language}>{text.title}</h1>
          <p lang={language}>{text.intro}</p>
        </header>
        <StatusMessage>{text.notice}</StatusMessage>
        <StatusMessage>{text.privacy}</StatusMessage>
        <label className="telangana-consent">
          <input type="checkbox" checked={consentAcknowledged} onChange={(event) => setConsentAcknowledged(event.target.checked)} />
          <span lang={language}>{text.consent}</span>
        </label>
        <button className="button button-primary" type="button" disabled={!consentAcknowledged} onClick={() => setConsented(true)}>{text.continue}</button>
      </div>
    )
  }

  if (!templates) {
    return (
      <div className="page-container telangana-journey" lang={language}>
        <StatusMessage kind={templateError ? 'error' : undefined}>
          {templateError ? `${text.templateError} ${templateError}` : text.loading}
        </StatusMessage>
      </div>
    )
  }

  return (
    <div className="telangana-journey" lang={language}>
      <ConversationalApplication
        conversationLanguage={language}
        registerLanguageUpdater={registerWorkflowLanguageUpdater}
        template={templates.conversation}
        workflowLabel={{ 'en-US': copy['en-US'].workflowLabel, 'te-IN': copy['te-IN'].workflowLabel }}
        workflowIntro={{ 'en-US': copy['en-US'].workflowIntro, 'te-IN': copy['te-IN'].workflowIntro }}
        workflowNotice={{ 'en-US': copy['en-US'].workflowNotice, 'te-IN': copy['te-IN'].workflowNotice }}
        documentLanguageNote={{ 'en-US': copy['en-US'].outputNote, 'te-IN': copy['te-IN'].outputNote }}
        confirmLabel={{ 'en-US': copy['en-US'].confirm, 'te-IN': copy['te-IN'].confirm }}
        reviewGroups={reviewGroups}
        onConfirmationChange={setConfirmation}
      />
      {confirmation && <div className="page-container"><TelanganaFictionalOutput confirmation={confirmation} language={language} template={templates.conversation} /></div>}
    </div>
  )
}
