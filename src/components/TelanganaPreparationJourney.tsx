import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApplicationConfirmation, ConversationTemplate } from '../engine/session-types'
import { confirmPdfAnswers } from '../engine/session-types'
import type { CompleteTemplate } from '../engine/form-contract'
import { createCalibrationPdf } from '../pdf/calibration'
import { verifyPdfSource } from '../pdf/source-validation'
import type { InterfaceLanguage } from '../i18n'
import { loadDetailedTemplate } from '../templates/registry'
import { createTelanganaConversationDemoTemplate } from '../templates/telangana/conversation-demo'
import { ConversationalApplication } from './ConversationalApplication'
import { StatusMessage } from './ExperienceComponents'

const copy = {
  'en-US': {
    title: 'Telangana fictional development walk-through',
    intro: 'Exercise the shared OCR, conversation, review, income and PDF-diagnostic components with fictional values. This route is for development and evaluation only.',
    notice: 'The Telangana form has not passed independent source, field-meaning, requirement, mapping or Telugu-output review. No complete government application or submission is available.',
    privacy: 'OCR runs in this browser. Browser speech recognition may use an external provider. Use only fictional information; do not enter real identity or applicant data.',
    consent: 'I understand this is a fictional prototype test, will use fictional values only, and that browser speech may be processed by an external provider.',
    continue: 'Continue to fictional test',
    workflowLabel: 'Telangana fictional test',
    workflowIntro: 'Choose a fictional sample document, start voice after pressing the button, or type answers. Scanning is optional.',
    workflowNotice: 'Fictional diagnostic only. This does not prepare a verified government application or submit information.',
    outputNote: 'Output language and form meanings are not verified. Text is preserved as entered; no automatic translation or transliteration is performed.',
    confirm: 'Confirm fictional test record',
    personal: 'Personal information',
    address: 'Address information',
    purpose: 'Certificate purpose',
    income: 'Income information',
    diagnosticTitle: 'Local source and calibration diagnostic',
    diagnosticNotice: 'Only a calibration diagnostic is available while independent verification is pending. It is not a completed application, is not searchable or screen-reader-accessible as image-overlay text, and must not be submitted.',
    selectPdf: 'Select the exact local official source PDF',
    sourceHelp: 'The file is checked against the configured SHA-256, page geometry, rotation and zero expected AcroForm fields. The source PDF is not uploaded or saved.',
    sourceError: 'The selected PDF could not be verified.',
    pdfLimit: 'Choose a PDF smaller than 10 MB.',
    pdfSignature: 'The selected file is not a PDF.',
    generate: 'Create calibration-only diagnostic',
    working: 'Checking the source PDF…',
    generating: 'Creating a diagnostic copy…',
    verified: 'Source checksum, page count, geometry, rotation and AcroForm field count match. Field semantics and positions remain unverified.',
    ready: 'Calibration-only diagnostic created. Inspect every red grid, blue proposed field position, original printed area and Indic rendering manually.',
    fileLabel: 'Verified local file:',
    loading: 'Loading the pending Telangana diagnostic template…',
    templateError: 'The diagnostic template could not be loaded.',
    scopeLabel: 'Developer-only · fictional evaluation',
    download: 'Download diagnostic PDF',
    open: 'Open diagnostic PDF to inspect or print it in your browser',
    reset: 'Clear local source and diagnostic',
    unmapped: 'Fields without proposed coordinates are omitted from this diagnostic. The calculated total is not mapped.',
    pending: 'All 21 existing coordinate proposals remain pending independent review; coordinates have not been changed.',
  },
  'te-IN': {
    title: 'తెలంగాణ కల్పిత అభివృద్ధి ప్రయోగం',
    intro: 'కల్పిత విలువలతో పంచుకున్న OCR, సంభాషణ, సమీక్ష, ఆదాయ లెక్కింపు మరియు PDF నిర్ధారణ భాగాలను పరీక్షించండి. ఈ మార్గం అభివృద్ధి మరియు మూల్యాంకనం కోసం మాత్రమే.',
    notice: 'తెలంగాణ ఫారమ్‌కు మూలం, ఫీల్డ్ అర్థాలు, అవసరాలు, మ్యాపింగ్ లేదా తెలుగు అవుట్‌పుట్‌పై స్వతంత్ర సమీక్ష ఇంకా పూర్తికాలేదు. పూర్తి ప్రభుత్వ దరఖాస్తు లేదా సమర్పణ అందుబాటులో లేదు.',
    privacy: 'OCR ఈ బ్రౌజర్‌లోనే పనిచేస్తుంది. బ్రౌజర్ స్పీచ్ రికగ్నిషన్ బాహ్య సేవను ఉపయోగించవచ్చు. కల్పిత సమాచారమే ఉపయోగించండి; నిజమైన గుర్తింపు లేదా దరఖాస్తుదారు వివరాలు నమోదు చేయవద్దు.',
    consent: 'ఇది కల్పిత నమూనా పరీక్ష అని, కల్పిత విలువలనే ఉపయోగిస్తానని, బ్రౌజర్ వాయిస్ బాహ్య సేవ ద్వారా ప్రాసెస్ కావచ్చని అర్థం చేసుకున్నాను.',
    continue: 'కల్పిత పరీక్షకు కొనసాగండి',
    workflowLabel: 'తెలంగాణ కల్పిత పరీక్ష',
    workflowIntro: 'కల్పిత నమూనా పత్రాన్ని ఎంచుకోండి, బటన్ నొక్కిన తర్వాత వాయిస్ ప్రారంభించండి లేదా సమాధానాలను టైప్ చేయండి. స్కానింగ్ ఐచ్ఛికం.',
    workflowNotice: 'కల్పిత నిర్ధారణ మాత్రమే. ఇది ధృవీకరించిన ప్రభుత్వ దరఖాస్తును సిద్ధం చేయదు లేదా సమాచారాన్ని సమర్పించదు.',
    outputNote: 'అవుట్‌పుట్ భాష మరియు ఫారమ్ అర్థాలు ధృవీకరించబడలేదు. నమోదు చేసిన పాఠ్యం అలాగే ఉంచబడుతుంది; స్వయంచాలక అనువాదం లేదా లిప్యంతరీకరణ లేదు.',
    confirm: 'కల్పిత పరీక్ష వివరాలను నిర్ధారించండి',
    personal: 'వ్యక్తిగత సమాచారం',
    address: 'చిరునామా సమాచారం',
    purpose: 'ధ్రువపత్రం ప్రయోజనం',
    income: 'ఆదాయ సమాచారం',
    diagnosticTitle: 'స్థానిక మూలం మరియు కాలిబ్రేషన్ నిర్ధారణ',
    diagnosticNotice: 'స్వతంత్ర ధృవీకరణ పెండింగ్‌లో ఉన్నంత వరకు కాలిబ్రేషన్ నిర్ధారణ మాత్రమే అందుబాటులో ఉంటుంది. ఇది పూర్తి దరఖాస్తు కాదు; చిత్రంగా ఉంచిన పాఠ్యం శోధించదగినది లేదా స్క్రీన్-రీడర్‌కు అందుబాటులో ఉండదు; సమర్పించకండి.',
    selectPdf: 'ఖచ్చితమైన స్థానిక అధికారిక మూల PDF ఎంచుకోండి',
    sourceHelp: 'కాన్ఫిగర్ చేసిన SHA-256, పేజీ పరిమాణం, రొటేషన్ మరియు ఆశించిన సున్నా AcroForm ఫీల్డ్‌లతో ఫైల్‌ను తనిఖీ చేస్తుంది. మూల PDF అప్‌లోడ్ లేదా సేవ్ చేయబడదు.',
    sourceError: 'ఎంచుకున్న PDF‌ను ధృవీకరించలేకపోయాము.',
    pdfLimit: '10 MB కంటే చిన్న PDF ఎంచుకోండి.',
    pdfSignature: 'ఎంచుకున్న ఫైల్ PDF కాదు.',
    generate: 'కాలిబ్రేషన్ నిర్ధారణ మాత్రమే సృష్టించండి',
    working: 'మూల PDF‌ను తనిఖీ చేస్తోంది…',
    generating: 'నిర్ధారణ కాపీని సృష్టిస్తోంది…',
    verified: 'మూల చెక్సమ్, పేజీల సంఖ్య, పరిమాణం, రొటేషన్ మరియు AcroForm ఫీల్డ్ సంఖ్య సరిపోతున్నాయి. ఫీల్డ్ అర్థాలు మరియు స్థానాలు ఇంకా ధృవీకరించబడలేదు.',
    ready: 'కాలిబ్రేషన్ నిర్ధారణ సిద్ధమైంది. ఎరుపు గ్రిడ్, నీలి ప్రతిపాదిత ఫీల్డ్ స్థానం, అసలు ముద్రిత భాగం మరియు Indic రెండరింగ్‌ను స్వయంగా పరిశీలించండి.',
    fileLabel: 'ధృవీకరించిన స్థానిక ఫైల్:',
    loading: 'పెండింగ్ తెలంగాణ నిర్ధారణ టెంప్లేట్‌ను లోడ్ చేస్తోంది…',
    templateError: 'నిర్ధారణ టెంప్లేట్‌ను లోడ్ చేయలేకపోయాము.',
    scopeLabel: 'డెవలపర్‌లకు మాత్రమే · కల్పిత మూల్యాంకనం',
    download: 'నిర్ధారణ PDF డౌన్‌లోడ్ చేయండి',
    open: 'బ్రౌజర్‌లో నిర్ధారణ PDF‌ను పరిశీలించడానికి లేదా ముద్రించడానికి తెరవండి',
    reset: 'స్థానిక మూలం మరియు నిర్ధారణ తొలగించండి',
    unmapped: 'ప్రతిపాదిత కోఆర్డినేట్లు లేని ఫీల్డ్‌లు ఈ నిర్ధారణలో ఉండవు. లెక్కించిన మొత్తానికి మ్యాపింగ్ లేదు.',
    pending: 'ఇప్పటికే ఉన్న 21 కోఆర్డినేట్ ప్రతిపాదనలన్నీ స్వతంత్ర సమీక్ష పెండింగ్‌లో ఉన్నాయి; కోఆర్డినేట్లు మార్చలేదు.',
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

function TelanganaDiagnosticOutput({
  confirmation,
  language,
  template,
}: {
  confirmation: ApplicationConfirmation
  language: 'en-US' | 'te-IN'
  template: CompleteTemplate
}) {
  const text = copy[language]
  const [source, setSource] = useState<Uint8Array | null>(null)
  const [sourceName, setSourceName] = useState('')
  const [url, setUrl] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const operation = useRef(0)
  const urlRef = useRef<string | null>(null)

  function revokeOutput() {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setUrl(null)
  }

  useEffect(() => () => {
    operation.current++
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  async function selectSource(file: File | undefined) {
    const request = ++operation.current
    revokeOutput()
    setSource(null)
    setSourceName('')
    if (!file) return
    setBusy(true)
    setStatus(text.working)
    try {
      if (file.size > 10 * 1024 * 1024) throw new Error('size')
      const signature = new Uint8Array(await file.slice(0, 5).arrayBuffer())
      if (new TextDecoder().decode(signature) !== '%PDF-') throw new Error('signature')
      const bytes = new Uint8Array(await file.arrayBuffer())
      await verifyPdfSource(bytes, template)
      if (request !== operation.current) return
      setSource(bytes)
      setSourceName(file.name)
      setStatus(text.verified)
    } catch (error) {
      if (request !== operation.current) return
      const message = error instanceof Error && error.message === 'size'
        ? text.pdfLimit
        : error instanceof Error && error.message === 'signature'
          ? text.pdfSignature
          : `${text.sourceError} ${error instanceof Error ? error.message : ''}`.trim()
      setStatus(message)
    } finally {
      if (request === operation.current) setBusy(false)
    }
  }

  async function generateDiagnostic() {
    if (!source) return
    const request = ++operation.current
    revokeOutput()
    setBusy(true)
    setStatus(text.generating)
    try {
      const mappedAnswers = Object.fromEntries(Object.entries(confirmation.answers).filter(([fieldId]) => {
        const field = template.fields.find((item) => item.id === fieldId)
        return field?.mapping?.kind === 'coordinate' && ['applicant', 'conditional'].includes(field.classification)
      }))
      const bytes = await createCalibrationPdf(source, template, confirmPdfAnswers(mappedAnswers))
      if (request !== operation.current) return
      const next = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      urlRef.current = next
      setUrl(next)
      setStatus(text.ready)
    } catch (error) {
      if (request === operation.current) {
        setStatus(`${text.sourceError} ${error instanceof Error ? error.message : ''}`.trim())
      }
    } finally {
      if (request === operation.current) setBusy(false)
    }
  }

  function resetDiagnostic() {
    operation.current++
    revokeOutput()
    setSource(null)
    setSourceName('')
    setBusy(false)
    setStatus('')
  }

  return (
    <section className="diagnostic-card telangana-diagnostic-output" aria-labelledby="telangana-output-title" lang={language}>
      <h2 id="telangana-output-title">{text.diagnosticTitle}</h2>
      <StatusMessage>{text.diagnosticNotice}</StatusMessage>
      <StatusMessage>{text.pending}</StatusMessage>
      <StatusMessage>{text.unmapped}</StatusMessage>
      <label htmlFor="telangana-original-pdf">{text.selectPdf}</label>
      <input id="telangana-original-pdf" type="file" accept=".pdf,application/pdf" disabled={busy} onChange={(event) => {
        const file = event.currentTarget.files?.[0]
        event.currentTarget.value = ''
        void selectSource(file)
      }} />
      <p>{text.sourceHelp}</p>
      {sourceName && <p>{text.fileLabel} {sourceName}</p>}
      <p role="status" aria-live="polite">{status}</p>
      <button className="button button-secondary" type="button" disabled={!source || busy} onClick={() => void generateDiagnostic()}>{text.generate}</button>
      {url && (
        <div className="telangana-diagnostic-links">
          <a className="button button-secondary" href={url} target="_blank" rel="noreferrer">{text.open}</a>
          <a className="button button-secondary" href={url} download="telangana-calibration-only.pdf">{text.download}</a>
        </div>
      )}
      <button className="button button-quiet" type="button" disabled={!source && !url} onClick={resetDiagnostic}>{text.reset}</button>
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
  const [templates, setTemplates] = useState<{ pdf: CompleteTemplate; conversation: ConversationTemplate } | null>(null)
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
      if (current) setTemplates({ pdf: loaded, conversation: conversationTemplate })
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
      {confirmation && <div className="page-container"><TelanganaDiagnosticOutput confirmation={confirmation} language={language} template={templates.pdf} /></div>}
    </div>
  )
}
