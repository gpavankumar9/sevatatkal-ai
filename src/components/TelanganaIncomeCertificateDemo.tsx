import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApplicationConfirmation, ConversationTemplate, LocalizedText } from '../engine/session-types'
import { confirmPdfAnswers } from '../engine/session-types'
import type { InterfaceLanguage } from '../i18n'
import { loadDetailedTemplate } from '../templates/registry'
import { createTelanganaIncomeJourneyTemplate } from '../templates/telangana/conversation-demo'
import { telanganaIncomeTemplate } from '../templates/telangana/income-certificate'
import { createDemonstrationPdf } from '../pdf/calibration'
import { createFictionalDiagnosticPdf } from '../pdf/fictional-draft'
import { verifyPdfSource } from '../pdf/source-validation'
import { ConversationalApplication } from './ConversationalApplication'
import type { DocumentAssociationPolicy } from './DocumentCapture'
import { StatusMessage } from './ExperienceComponents'
import './telangana-income-certificate-demo.css'

const pageCopy = {
  'en-US': {
    scope: 'Development demonstration only',
    previewScope: 'Fictional prototype preview',
    title: 'Telangana Income Certificate',
    intro: 'A fictional-only journey through local document OCR, Telugu or English voice/text questions, answer review and a watermarked copy of the original form.',
    previewIntro: 'Explore a fictional, watermarked preview of the Telangana Income Certificate. This is not a government service and nothing can be submitted.',
    serviceLegend: 'Select service',
    service: 'Telangana Income Certificate (demonstration)',
    language: 'Conversation language',
    sourceIntro: 'The original is not bundled. Download it from the official source, then select the saved PDF here. The browser verifies it locally; it is never uploaded.',
    sourceLabel: 'Select the original Telangana PDF',
    sourceDownload: 'Download the original PDF from the official source',
    sourceFileHelp: 'After downloading, choose that PDF from your device (usually Downloads). Do not select an applicant document.',
    sourceWaiting: 'Select the local original form PDF to continue.',
    sourceChecking: 'Checking the original form…',
    sourceVerified: 'Original source verified in this browser. It remains local.',
    sourceFailed: 'The selected PDF is not the expected original form.',
    consent: 'I will use fictional values only. I understand OCR runs in this browser, speech recognition may use an external provider, and nothing is submitted to a government service.',
    start: 'Continue to demonstration',
    workflowLabel: 'Income Certificate demonstration',
    workflowIntro: 'Scan a supporting document, speak your answers, or type them. We will ask only for missing details.',
    workflowNotice: 'Development-only fictional demonstration. Field meanings and all candidate PDF placements remain pending owner verification. No government submission is available.',
    previewWorkflowNotice: 'Fictional prototype only. Field meanings and candidate PDF placements remain unverified. No government application or submission is available.',
    documentLanguageNote: 'The original form is Telugu. English answers are preserved as entered; no automatic translation is made.',
    confirm: 'Confirm reviewed fictional answers',
    privacy: 'Use fictional data only. Do not enter real applicant or identity information.',
    startJourney: 'Choose a language and acknowledge the fictional-only notice. Scanning is optional.',
    previewStartJourney: 'Choose English or Telugu and acknowledge the fictional-only notice. Scanning is optional.',
    personPrompt: 'Whose information is this supporting document for?',
    parent: 'The parent (I confirm this document belongs to them)',
    beneficiary: 'The person the certificate is for',
    uncertain: 'I am not sure',
    personNote: 'Select whose document it is. Only the parent’s document can suggest details. Check each suggestion. Confirm whether the suggested family head is the applicant’s parent; otherwise enter the names yourself.',
    personRequired: 'Choose whose document this is before extracting details.',
    reviewNotice: 'The family head is only used as the parent after explicit confirmation. The beneficiary name is asked separately. The original form does not clearly identify whose gender and date of birth are requested; check these details during review. The ration-card type, other-income description, declaration and signatures have no verified PDF placement and will be omitted. Candidate placements are still pending; they can be used only in this fictional output after confirmation.',
    outputIntro: 'This is not a government application. Every candidate placement remains unverified. No signature or declaration is completed.',
    sourceRequestNotice: 'To generate the PDF, your browser will first request the official form. The source server receives that request, but your answers are not sent.',
    includedTitle: 'Fields placed using pending candidate positions',
    omittedTitle: 'Fields omitted from the original form',
    noIncluded: 'No confirmed values have candidate positions to display.',
    noOmitted: 'No additional unmapped fields are present.',
    generate: 'Generate PDF',
    hostedTemplateUnavailable: 'The original form could not be loaded or verified. Your answers are retained in this session. Please retry PDF generation.',
    answerCopy: 'The official form was unavailable or could not be verified. Your answers are ready as a printable copy. This copy cannot be submitted.',
    optionalForm: 'Optional: use a saved blank original instead',
    draftTitle: 'Your income certificate draft',
    retry: 'Retry PDF generation',
    generating: 'Generating the local demonstration PDF…',
    ready: 'Watermarked demonstration PDF is ready. It has not been submitted or saved by the application.',
    generateError: 'The PDF could not be generated.',
    open: 'Open PDF',
    download: 'Download PDF',
  },
  'te-IN': {
    scope: 'అభివృద్ధి నమూనా మాత్రమే',
    previewScope: 'కల్పిత నమూనా ప్రివ్యూ',
    title: 'తెలంగాణ ఆదాయ ధ్రువపత్రం',
    intro: 'స్థానిక పత్ర OCR, తెలుగు లేదా ఆంగ్ల వాయిస్/టెక్స్ట్ ప్రశ్నలు, సమాధానాల సమీక్ష మరియు అసలు ఫారమ్ వాటర్‌మార్క్ కాపీతో కల్పిత ప్రయాణం.',
    previewIntro: 'తెలంగాణ ఆదాయ ధ్రువపత్రం యొక్క కల్పిత, వాటర్‌మార్క్ నమూనాను చూడండి. ఇది ప్రభుత్వ సేవ కాదు; ఏదీ సమర్పించలేరు.',
    serviceLegend: 'సేవను ఎంచుకోండి',
    service: 'తెలంగాణ ఆదాయ ధ్రువపత్రం (నమూనా)',
    language: 'సంభాషణ భాష',
    sourceIntro: 'అసలు PDF‌ను యాప్‌లో చేర్చలేదు. అధికారిక మూలం నుంచి డౌన్‌లోడ్ చేసి, సేవ్ చేసిన ఫైల్‌ను ఇక్కడ ఎంచుకోండి. బ్రౌజర్‌లోనే తనిఖీ చేస్తాం; అప్‌లోడ్ చేయము.',
    sourceLabel: 'అసలు తెలంగాణ PDF‌ను ఎంచుకోండి',
    sourceDownload: 'అధికారిక మూలం నుంచి అసలు PDF‌ను డౌన్‌లోడ్ చేయండి',
    sourceFileHelp: 'డౌన్‌లోడ్ తర్వాత మీ పరికరంలోని (సాధారణంగా Downloads) PDF‌ను ఎంచుకోండి. దరఖాస్తుదారు పత్రాన్ని ఎంచుకోవద్దు.',
    sourceWaiting: 'కొనసాగించడానికి స్థానిక అసలు ఫారమ్ PDF‌ను ఎంచుకోండి.',
    sourceChecking: 'అసలు ఫారమ్‌ను తనిఖీ చేస్తోంది…',
    sourceVerified: 'అసలు మూలాన్ని ఈ బ్రౌజర్‌లో ధృవీకరించాం. ఇది పరికరంలోనే ఉంటుంది.',
    sourceFailed: 'ఎంచుకున్న PDF ఆశించిన అసలు ఫారమ్ కాదు.',
    consent: 'కల్పిత విలువలనే ఉపయోగిస్తాను. OCR ఈ బ్రౌజర్‌లోనే జరుగుతుందని, స్పీచ్ రికగ్నిషన్ బాహ్య సేవను ఉపయోగించవచ్చని, ప్రభుత్వ సేవకు ఏదీ సమర్పించబడదని అర్థం చేసుకున్నాను.',
    start: 'నమూనాకు కొనసాగండి',
    workflowLabel: 'ఆదాయ ధ్రువపత్రం నమూనా',
    workflowIntro: 'పత్రాన్ని స్కాన్ చేయండి, మాట్లాడి సమాధానాలు చెప్పండి లేదా టైప్ చేయండి. ఇంకా అవసరమైన వివరాలనే అడుగుతాము.',
    workflowNotice: 'డెవలపర్‌లకు మాత్రమే; కల్పిత నమూనా. ఫీల్డ్ అర్థాలు, PDF స్థానాలు యజమాని సమీక్షకు పెండింగ్‌లో ఉన్నాయి. ప్రభుత్వ సమర్పణ అందుబాటులో లేదు.',
    previewWorkflowNotice: 'కల్పిత నమూనా మాత్రమే. ఫీల్డ్ అర్థాలు, PDF స్థానాలు ఇంకా ధృవీకరించలేదు. ప్రభుత్వ దరఖాస్తు లేదా సమర్పణ అందుబాటులో లేదు.',
    documentLanguageNote: 'అసలు ఫారమ్ తెలుగు. ఆంగ్ల సమాధానాలను అనువదించకుండా అలాగే ఉంచుతాము.',
    confirm: 'సమీక్షించిన కల్పిత సమాధానాలను నిర్ధారించండి',
    privacy: 'కల్పిత సమాచారమే ఉపయోగించండి. నిజమైన దరఖాస్తుదారు లేదా గుర్తింపు వివరాలు నమోదు చేయవద్దు.',
    startJourney: 'భాషను ఎంచుకుని, కల్పిత-మాత్రమే నోటీసును అంగీకరించండి. స్కానింగ్ ఐచ్ఛికం.',
    previewStartJourney: 'ఇంగ్లీష్ లేదా తెలుగు ఎంచుకుని, కల్పిత-మాత్రమే నోటీసును అంగీకరించండి. స్కానింగ్ ఐచ్ఛికం.',
    personPrompt: 'ఈ సహాయక పత్రం ఎవరిది?',
    parent: 'తండ్రి లేదా తల్లిది (ఈ పత్రం వారిదేనని నిర్ధారిస్తున్నాను)',
    beneficiary: 'ధ్రువపత్రం అవసరమైన వ్యక్తిది',
    uncertain: 'నాకు ఖచ్చితంగా తెలియదు',
    personNote: 'పత్రం ఎవరిదో ఎంచుకోండి. తండ్రి లేదా తల్లి పత్రం నుంచే వివరాలు తీసుకుంటాము. వాటిని సరిచూసుకోండి. కుటుంబ యజమాని తల్లి లేదా తండ్రి అయితే మాత్రమే పేరును నిర్ధారించండి.',
    personRequired: 'వివరాలు వెలికితీయడానికి ముందు పత్రం ఎవరిదో ఎంచుకోండి.',
    reviewNotice: 'లింగం, పుట్టిన తేదీ ఎవరివో ఫారంలో స్పష్టంగా లేదు. ఆ వివరాలను సరిచూసుకోండి. రేషన్ కార్డు రకం, ఇతర ఆదాయ వనరు వివరణ, ప్రకటన, సంతకాలు ఈ నమూనాలో చేర్చము.',
    outputIntro: 'ఈ నమూనాను ప్రభుత్వానికి సమర్పించలేరు. వివరాలు సరైన చోట కనిపిస్తున్నాయో ఇంకా ధృవీకరించలేదు.',
    sourceRequestNotice: 'PDF సృష్టించడానికి మీ బ్రౌజర్ ముందుగా అధికారిక ఫారమ్‌ను కోరుతుంది. ఆ అభ్యర్థన మూల సర్వర్‌కు వెళ్తుంది; మీ సమాధానాలు పంపబడవు.',
    includedTitle: 'నమూనాలో కనిపించే వివరాలు',
    omittedTitle: 'నమూనాలో చేర్చని వివరాలు',
    noIncluded: 'చూపించడానికి వివరాలు లేవు.',
    noOmitted: 'అన్ని వివరాలు చేర్చాం.',
    generate: 'PDF సృష్టించండి',
    hostedTemplateUnavailable: 'అసలు ఫారమ్‌ను తెరవలేకపోయాము లేదా ధృవీకరించలేకపోయాము. మీ సమాధానాలు ఈ సెషన్‌లో ఉన్నాయి. PDF సృష్టిని మళ్లీ ప్రయత్నించండి.',
    answerCopy: 'అసలు ఫారమ్ అందుబాటులో లేదు లేదా ధృవీకరణ కాలేదు. మీ సమాధానాల కాపీ సిద్ధంగా ఉంది. దీన్ని ముద్రించుకోవచ్చు. ప్రభుత్వానికి సమర్పించలేరు.',
    optionalForm: 'అసలు ఖాళీ ఫారమ్ మీ దగ్గర ఉంటే వాడండి (ఐచ్ఛికం)',
    draftTitle: 'మీ ఆదాయ ధ్రువపత్రం నమూనా',
    retry: 'PDF సృష్టిని మళ్లీ ప్రయత్నించండి',
    generating: 'స్థానిక నమూనా PDF సృష్టిస్తోంది…',
    ready: 'వాటర్‌మార్క్ నమూనా PDF సిద్ధంగా ఉంది. ఇది సమర్పించలేదు లేదా యాప్‌లో సేవ్ చేయలేదు.',
    generateError: 'PDF సృష్టించలేకపోయాము.',
    open: 'PDF తెరవండి',
    download: 'PDF డౌన్‌లోడ్ చేయండి',
  },
} satisfies Record<'en-US' | 'te-IN', Record<string, string>>

const reviewGroups = [
  { id: 'people', label: { 'en-US': 'People and personal details', 'te-IN': 'వ్యక్తులు మరియు వ్యక్తిగత వివరాలు' }, fieldIds: ['opening-blank-1', 'opening-blank-2', 'gender', 'date-of-birth'] },
  { id: 'address', label: { 'en-US': 'Parent’s address', 'te-IN': 'తండ్రి లేదా తల్లి చిరునామా' }, fieldIds: ['locality-landmark', 'mandal', 'ward-village', 'house-number', 'ration-card-number', 'ration-card-type', 'district', 'pin-code'] },
  { id: 'purpose', label: { 'en-US': 'Certificate purpose', 'te-IN': 'ధ్రువపత్రం ప్రయోజనం' }, fieldIds: ['certificate-purpose'] },
  { id: 'income', label: { 'en-US': 'Annual income', 'te-IN': 'వార్షిక ఆదాయం' }, fieldIds: ['land-building-income', 'business-income-present', 'business-description', 'business-income', 'salary-income-present', 'salary-income', 'daily-wage-income-present', 'daily-wage-description', 'daily-wage-income', 'other-income-present', 'other-income', 'other-income-description', 'annual-income-figures', 'annual-income-words', 'income-total'] },
] as const

const documentAssociation: Partial<Record<InterfaceLanguage, DocumentAssociationPolicy>> = {
  'en-US': {
    prompt: pageCopy['en-US'].personPrompt,
    declaringParent: pageCopy['en-US'].parent,
    beneficiary: pageCopy['en-US'].beneficiary,
    uncertain: pageCopy['en-US'].uncertain,
    privacyNote: pageCopy['en-US'].personNote,
    required: pageCopy['en-US'].personRequired,
  },
  'te-IN': {
    prompt: pageCopy['te-IN'].personPrompt,
    declaringParent: pageCopy['te-IN'].parent,
    beneficiary: pageCopy['te-IN'].beneficiary,
    uncertain: pageCopy['te-IN'].uncertain,
    privacyNote: pageCopy['te-IN'].personNote,
    required: pageCopy['te-IN'].personRequired,
  },
}

function isCoordinateMapping(field: typeof telanganaIncomeTemplate.fields[number]): boolean {
  return field.mapping?.kind === 'coordinate' || field.mapping?.kind === 'coordinate-multiline'
}

function createCandidateSnapshot(
  confirmation: ApplicationConfirmation,
): ReturnType<typeof confirmPdfAnswers> {
  const answers: Record<string, string> = {}
  for (const field of telanganaIncomeTemplate.fields) {
    const value = confirmation.answers[field.id]
    if (value && isCoordinateMapping(field)) answers[field.id] = value
  }
  const presenceByCategory: Readonly<Record<string, string>> = {
    'land-building-income': 'land-income-present',
    'business-income': 'business-income-present',
    'salary-income': 'salary-income-present',
    'daily-wage-income': 'daily-wage-income-present',
    'other-income': 'other-income-present',
  }
  for (const [fieldId, presenceId] of Object.entries(presenceByCategory)) {
    if (!answers[fieldId] && confirmation.answers[presenceId] === 'no') answers[fieldId] = '0'
  }
  return confirmPdfAnswers(answers)
}

export function TelanganaIncomeCertificateDemo({
  conversationLanguage,
  registerLanguageUpdater,
  onLanguageChange,
  publicPreview = false,
}: {
  conversationLanguage: InterfaceLanguage
  registerLanguageUpdater: (updater: ((language: InterfaceLanguage) => void) | null) => void
  onLanguageChange: (language: InterfaceLanguage) => void
  publicPreview?: boolean
}) {
  const language = conversationLanguage === 'te-IN' ? 'te-IN' : 'en-US'
  const text = pageCopy[language]
  const [serviceSelected, setServiceSelected] = useState(publicPreview)
  const [fictionalConsent, setFictionalConsent] = useState(false)
  const [source, setSource] = useState<Uint8Array | null>(null)
  const [sourceStatus, setSourceStatus] = useState(text.sourceWaiting)
  const [sourceFallback, setSourceFallback] = useState(false)
  const [sourceBusy, setSourceBusy] = useState(false)
  const [started, setStarted] = useState(false)
  const [template, setTemplate] = useState<ConversationTemplate | null>(null)
  const [templateError, setTemplateError] = useState('')
  const [confirmation, setConfirmation] = useState<ApplicationConfirmation | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pdfStatus, setPdfStatus] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const sourceRequest = useRef(0)
  const pdfRequest = useRef(0)
  const pdfUrlRef = useRef<string | null>(null)
  const outputRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (confirmation) outputRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }, [confirmation])

  useEffect(() => {
    let active = true
    void loadDetailedTemplate('in-telangana-income-certificate').then((loaded) => {
      if (!loaded) throw new Error('The local Income Certificate field inventory is unavailable.')
      if (active) setTemplate(createTelanganaIncomeJourneyTemplate(loaded))
    }).catch((error: unknown) => {
      if (active) setTemplateError(error instanceof Error ? error.message : 'Unknown template loading error.')
    })
    return () => { active = false }
  }, [])

  useEffect(() => () => {
    sourceRequest.current++
    pdfRequest.current++
    if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
  }, [])

  const revokePdf = useCallback((): void => {
    pdfRequest.current++
    if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
    pdfUrlRef.current = null
    setPdfUrl(null)
    setPdfStatus('')
    setPdfError('')
    setSourceFallback(false)
    setPdfBusy(false)
  }, [])

  const resetJourney = useCallback((): void => {
    sourceRequest.current++
    setStarted(false)
    setServiceSelected(publicPreview)
    setFictionalConsent(false)
    setSource(null)
    setSourceFallback(false)
    setSourceBusy(false)
    setSourceStatus(pageCopy['en-US'].sourceWaiting)
    setConfirmation(null)
    revokePdf()
  }, [publicPreview, revokePdf])

  async function verifySelectedSource(file: File | undefined): Promise<void> {
    const request = ++sourceRequest.current
    if (!file) {
      setSourceBusy(false)
      setSourceStatus(text.sourceWaiting)
      return
    }
    setSourceBusy(true)
    setSourceStatus(text.sourceChecking)
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      await verifyPdfSource(bytes, telanganaIncomeTemplate)
      if (request !== sourceRequest.current) return
      revokePdf()
      setSource(bytes)
      setSourceStatus(text.sourceVerified)
    } catch {
      if (request !== sourceRequest.current) return
      setSourceStatus(text.sourceFailed)
    } finally {
      if (request === sourceRequest.current) setSourceBusy(false)
    }
  }

  const handleConfirmationChange = useCallback((next: ApplicationConfirmation | null) => {
    sourceRequest.current++
    setSourceBusy(false)
    setConfirmation(next)
    revokePdf()
  }, [revokePdf])

  async function generatePdf(): Promise<void> {
    if (!confirmation || !template || pdfBusy || sourceBusy) return
    const request = ++pdfRequest.current
    setPdfBusy(true)
    setPdfError('')
    setPdfStatus(text.generating)
    try {
      let verifiedSource = source
      if (!verifiedSource) {
        const controller = new AbortController()
        const hosted = import.meta.env.VITE_TELANGANA_USE_HOSTED_FORM === 'true'
        const timeout = window.setTimeout(() => controller.abort(), hosted ? 12000 : 4500)
        try {
          const sourceUrl = hosted
            ? '/forms/approved/telangana-income.pdf'
            : telanganaIncomeTemplate.sourceUrl
          const response = await fetch(sourceUrl, { mode: 'cors', credentials: 'omit', signal: controller.signal })
          if (!response.ok) throw new Error(`HTTP ${response.status}`)
          const downloaded = new Uint8Array(await response.arrayBuffer())
          await verifyPdfSource(downloaded, telanganaIncomeTemplate)
          if (request !== pdfRequest.current) return
          verifiedSource = downloaded
          setSource(downloaded)
          setSourceStatus(text.sourceVerified)
          setSourceFallback(false)
        } catch {
          if (request !== pdfRequest.current) return
          // Never render into unverified bytes. A local answer copy needs no template download.
          setSourceStatus('')
          if (hosted) {
            setPdfStatus('')
            setPdfError(text.hostedTemplateUnavailable)
            return
          }
        } finally {
          window.clearTimeout(timeout)
        }
      }
      const snapshot = createCandidateSnapshot(confirmation)
      const bytes = verifiedSource
        ? await createDemonstrationPdf(verifiedSource, telanganaIncomeTemplate, snapshot)
        : await createFictionalDiagnosticPdf({
            ...confirmation,
            answers: { ...confirmation.answers, ...snapshot.answers },
          }, template)
      if (request !== pdfRequest.current) return
      const nextUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
      pdfUrlRef.current = nextUrl
      setPdfUrl(nextUrl)
      setSourceFallback(!verifiedSource)
      setPdfStatus(verifiedSource ? text.ready : text.answerCopy)
    } catch (error) {
      if (request === pdfRequest.current) {
        setPdfStatus('')
        setPdfError(`${text.generateError} ${error instanceof Error ? error.message : ''}`.trim())
      }
    } finally {
      if (request === pdfRequest.current) setPdfBusy(false)
    }
  }

  function selectLanguage(value: string): void {
    if (value === 'en-US' || value === 'te-IN') onLanguageChange(value)
  }

  if (!started) {
    return (
      <div className="page-container telangana-income-demo" lang={language}>
        <header className="page-heading">
          <p>{language === 'te-IN' ? 'దశ 1: భాష మరియు గోప్యత' : 'Step 1: Language and privacy'}</p>
          <p className="section-kicker">{publicPreview ? text.previewScope : text.scope}</p>
          <h1>{text.title}</h1>
          <p>{publicPreview ? text.previewIntro : text.intro}</p>
        </header>
        <StatusMessage>{publicPreview ? text.previewStartJourney : text.startJourney}</StatusMessage>
        {!publicPreview && (
          <fieldset className="income-demo-card">
            <legend>{text.serviceLegend}</legend>
            <label className="income-demo-option">
              <input type="radio" name="income-demo-service" checked={serviceSelected} onChange={(event) => setServiceSelected(event.currentTarget.checked)} />
              <span>{text.service}</span>
            </label>
          </fieldset>
        )}
        <div className="income-demo-card">
          <label htmlFor="income-demo-language">{text.language}</label>
          <select id="income-demo-language" value={language} onChange={(event) => selectLanguage(event.currentTarget.value)}>
            <option value="en-US">English</option>
            <option value="te-IN">తెలుగు</option>
          </select>
        </div>
        <label className="income-demo-card income-demo-consent">
          <input type="checkbox" checked={fictionalConsent} onChange={(event) => setFictionalConsent(event.currentTarget.checked)} />
          <span>{text.consent}</span>
        </label>
        {templateError && <StatusMessage kind="error">{templateError}</StatusMessage>}
        <button className="button button-primary" type="button" disabled={!serviceSelected || !fictionalConsent || !template} onClick={() => setStarted(true)}>{text.start}</button>
      </div>
    )
  }

  if (!template) {
    return <div className="page-container telangana-income-demo"><StatusMessage kind="error">{templateError || text.sourceFailed}</StatusMessage></div>
  }

  const mappedAnswers = confirmation ? createCandidateSnapshot(confirmation).answers : {}
  const includedFields = telanganaIncomeTemplate.fields.filter((field) => isCoordinateMapping(field) && mappedAnswers[field.id])
  const omittedFields = telanganaIncomeTemplate.fields.filter((field) => !isCoordinateMapping(field))
  const unansweredMappedFields = telanganaIncomeTemplate.fields.filter((field) => isCoordinateMapping(field) && !mappedAnswers[field.id])

  const reviewNotice: LocalizedText = {
    'en-US': pageCopy['en-US'].reviewNotice,
    'te-IN': pageCopy['te-IN'].reviewNotice,
  }

  return (
    <div className="telangana-income-demo" lang={language}>
      <div className="page-container income-demo-context">
        <p className="section-kicker">{publicPreview ? text.previewScope : text.scope}</p>
        <StatusMessage>{text.privacy}</StatusMessage>
      </div>
      <ConversationalApplication
        conversationLanguage={language}
        registerLanguageUpdater={registerLanguageUpdater}
        template={template}
        workflowLabel={{ 'en-US': pageCopy['en-US'].workflowLabel, 'te-IN': pageCopy['te-IN'].workflowLabel }}
        workflowIntro={{ 'en-US': pageCopy['en-US'].workflowIntro, 'te-IN': pageCopy['te-IN'].workflowIntro }}
        workflowNotice={{
          'en-US': publicPreview ? pageCopy['en-US'].previewWorkflowNotice : pageCopy['en-US'].workflowNotice,
          'te-IN': publicPreview ? pageCopy['te-IN'].previewWorkflowNotice : pageCopy['te-IN'].workflowNotice,
        }}
        documentLanguageNote={{ 'en-US': pageCopy['en-US'].documentLanguageNote, 'te-IN': pageCopy['te-IN'].documentLanguageNote }}
        confirmLabel={{ 'en-US': pageCopy['en-US'].confirm, 'te-IN': pageCopy['te-IN'].confirm }}
        documentAssociation={documentAssociation}
        citizenJourney
        reviewNotice={reviewNotice}
        reviewGroups={reviewGroups}
        onConfirmationChange={handleConfirmationChange}
        onReset={resetJourney}
      />
      {confirmation && (
        <section ref={outputRef} className="page-container income-demo-output" aria-labelledby="income-demo-output-title" lang={language}>
          <p>{language === 'te-IN' ? 'దశ 5: నమూనా PDF' : 'Step 5: Demonstration PDF'}</p>
          <h2 id="income-demo-output-title">{text.draftTitle}</h2>
          <p>{text.outputIntro}</p>
          {!pdfUrl && !source && import.meta.env.VITE_TELANGANA_USE_HOSTED_FORM !== 'true' && <p>{text.sourceRequestNotice}</p>}
          {source && !pdfUrl && <p role="status">{sourceStatus}</p>}
          {!pdfUrl && (
            <button className="button button-primary" type="button" disabled={pdfBusy || sourceBusy} onClick={() => void generatePdf()}>
              {pdfBusy ? text.generating : pdfError ? text.retry : text.generate}
            </button>
          )}
          {pdfError && <StatusMessage kind="error">{pdfError}</StatusMessage>}
          {pdfStatus && <p role="status" aria-live="polite">{pdfStatus}</p>}
          {pdfUrl && (
            <div className="income-demo-downloads">
              <a className="button button-secondary" href={pdfUrl} target="_blank" rel="noreferrer">{text.open}</a>
              <a className="button button-primary" href={pdfUrl} download={sourceFallback ? 'Telangana-Answer-Copy-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf' : 'Telangana-Income-Certificate-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf'}>{text.download}</a>
              {/* Loading a PDF iframe can trigger an unsolicited download on browsers without an inline viewer. Preview is intentionally an explicit action. */}
            </div>
          )}
          {sourceFallback && (
            <details className="income-demo-field-list">
              <summary>{text.optionalForm}</summary>
              <p>{text.sourceIntro}</p>
              <p><a href={telanganaIncomeTemplate.sourceUrl} target="_blank" rel="noreferrer">{text.sourceDownload}</a></p>
              <p>{text.sourceFileHelp}</p>
              <label htmlFor="income-demo-source">{text.sourceLabel}</label>
              <input id="income-demo-source" type="file" disabled={pdfBusy || sourceBusy} accept=".pdf,application/pdf" onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                void verifySelectedSource(file)
              }} />
              <p role="status" aria-live="polite">{sourceStatus}</p>
            </details>
          )}
          {!sourceFallback && <>
          <details className="income-demo-field-list">
            <summary>{text.includedTitle} ({includedFields.length})</summary>
            {includedFields.length
              ? <ul>{includedFields.map((field) => <li key={field.id}>{field.label[language] ?? field.label['en-US']}</li>)}</ul>
              : <p>{text.noIncluded}</p>}
          </details>
          <details className="income-demo-field-list">
            <summary>{text.omittedTitle} ({omittedFields.length + unansweredMappedFields.length})</summary>
            {omittedFields.length + unansweredMappedFields.length
              ? <ul>{[...omittedFields, ...unansweredMappedFields].map((field) => (
                <li key={field.id}>{field.label[language] ?? field.label['en-US']}</li>
              ))}</ul>
              : <p>{text.noOmitted}</p>}
          </details>
          </>}
        </section>
      )}
    </div>
  )
}
