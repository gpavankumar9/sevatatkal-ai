import { useCallback, useEffect, useRef, useState } from 'react'
import type { ApplicationConfirmation, ConversationTemplate, LocalizedText } from '../engine/session-types'
import { confirmPdfAnswers } from '../engine/session-types'
import type { InterfaceLanguage } from '../i18n'
import { loadDetailedTemplate } from '../templates/registry'
import { createTelanganaIncomeJourneyTemplate } from '../templates/telangana/conversation-demo'
import { telanganaIncomeTemplate } from '../templates/telangana/income-certificate'
import { createDemonstrationPdf } from '../pdf/calibration'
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
    sourceTitle: 'Verify the original form',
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
    workflowIntro: 'Scan a fictional supporting document and review its suggestions, or skip scanning. Only unanswered questions follow. Use Telugu or English voice, or type every answer.',
    workflowNotice: 'Development-only fictional demonstration. Field meanings and all candidate PDF placements remain pending owner verification. No government submission is available.',
    previewWorkflowNotice: 'Fictional prototype only. Field meanings and candidate PDF placements remain unverified. No government application or submission is available.',
    documentLanguageNote: 'The original form is Telugu. English answers are preserved as entered; no automatic translation is made.',
    confirm: 'Confirm reviewed fictional answers',
    privacy: 'Use fictional data only. Do not enter real applicant or identity information.',
    startJourney: 'Choose a language and acknowledge the fictional-only notice. Scanning is optional.',
    previewStartJourney: 'Choose English or Telugu and acknowledge the fictional-only notice. Scanning is optional.',
    sourceFallback: 'Automatic retrieval is unavailable or the source could not be verified. Download and select the original PDF to generate the demonstration.',
    personPrompt: 'Whose information is this supporting document for?',
    parent: 'The declaring parent (I have confirmed this document belongs to them)',
    beneficiary: 'The named beneficiary',
    uncertain: 'I am not sure',
    personNote: 'A document name is never assigned to the parent or beneficiary. Only when you explicitly identify it as the declaring parent’s document can supported fields be suggested for that person. Gender and date of birth are still asked separately because the form does not identify their subject.',
    personRequired: 'Choose whose document this is before extracting details.',
    reviewNotice: 'Names are asked separately and are never inferred from OCR. The ration-card type, other-income description, declaration and signatures have no verified PDF placement and will be omitted. Candidate placements are still pending; they can be used only in this fictional output after the separate acknowledgement below.',
    outputTitle: 'Watermarked original-form demonstration',
    outputIntro: 'This is not a government application. Every candidate placement remains unverified. No signature or declaration is completed.',
    sourceRequestNotice: 'To generate the PDF, your browser will first request the official form. The source server receives that request, but your answers are not sent.',
    includedTitle: 'Fields placed using pending candidate positions',
    omittedTitle: 'Fields omitted from the original form',
    noIncluded: 'No confirmed values have candidate positions to display.',
    noOmitted: 'No additional unmapped fields are present.',
    pendingAck: 'I understand the positions used below are unverified candidates and authorize their use only in this fictional watermarked demonstration. This does not verify mappings or authorize government use.',
    generate: 'Generate watermarked demonstration PDF',
    retry: 'Retry PDF generation',
    generating: 'Generating the local demonstration PDF…',
    ready: 'Watermarked demonstration PDF is ready. It has not been submitted or saved by the application.',
    generateError: 'The PDF could not be generated.',
    open: 'Open PDF',
    download: 'Download PDF',
    outputDisclaimer: 'DEMONSTRATION DRAFT — NOT FOR SUBMISSION',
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
    sourceTitle: 'అసలు ఫారమ్‌ను ధృవీకరించండి',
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
    workflowIntro: 'కల్పిత సహాయక పత్రాన్ని స్కాన్ చేసి సూచనలను సమీక్షించండి లేదా స్కాన్ దాటవేయండి. సమాధానం లేని ప్రశ్నలే వస్తాయి. తెలుగు లేదా ఆంగ్ల వాయిస్ ఉపయోగించండి, లేదా టైప్ చేయండి.',
    workflowNotice: 'డెవలపర్‌లకు మాత్రమే; కల్పిత నమూనా. ఫీల్డ్ అర్థాలు, PDF స్థానాలు యజమాని సమీక్షకు పెండింగ్‌లో ఉన్నాయి. ప్రభుత్వ సమర్పణ అందుబాటులో లేదు.',
    previewWorkflowNotice: 'కల్పిత నమూనా మాత్రమే. ఫీల్డ్ అర్థాలు, PDF స్థానాలు ఇంకా ధృవీకరించలేదు. ప్రభుత్వ దరఖాస్తు లేదా సమర్పణ అందుబాటులో లేదు.',
    documentLanguageNote: 'అసలు ఫారమ్ తెలుగు. ఆంగ్ల సమాధానాలను అనువదించకుండా అలాగే ఉంచుతాము.',
    confirm: 'సమీక్షించిన కల్పిత సమాధానాలను నిర్ధారించండి',
    privacy: 'కల్పిత సమాచారమే ఉపయోగించండి. నిజమైన దరఖాస్తుదారు లేదా గుర్తింపు వివరాలు నమోదు చేయవద్దు.',
    startJourney: 'భాషను ఎంచుకుని, కల్పిత-మాత్రమే నోటీసును అంగీకరించండి. స్కానింగ్ ఐచ్ఛికం.',
    previewStartJourney: 'ఇంగ్లీష్ లేదా తెలుగు ఎంచుకుని, కల్పిత-మాత్రమే నోటీసును అంగీకరించండి. స్కానింగ్ ఐచ్ఛికం.',
    sourceFallback: 'స్వయంచాలకంగా పొందడం లేదా ధృవీకరించడం సాధ్యం కాలేదు. నమూనాను సృష్టించడానికి అసలు PDF‌ను డౌన్‌లోడ్ చేసి ఎంచుకోండి.',
    personPrompt: 'ఈ సహాయక పత్రం ఎవరిది?',
    parent: 'ప్రకటన చేసే తండ్రి లేదా తల్లిది (ఈ పత్రం వారిదని నిర్ధారించాను)',
    beneficiary: 'పేర్కొన్న లబ్ధిదారుది',
    uncertain: 'నాకు ఖచ్చితంగా తెలియదు',
    personNote: 'పత్రంలోని పేరును తండ్రి/తల్లి లేదా లబ్ధిదారునికి స్వయంచాలకంగా కేటాయించము. ప్రకటన చేసే తల్లిదండ్రుల పత్రం అని మీరు స్పష్టంగా ఎంచుకుంటేనే ఆ వ్యక్తికి మద్దతు ఉన్న వివరాలు సూచిస్తాము. ఫారమ్‌లో విషయం స్పష్టంగా లేనందున లింగం, పుట్టిన తేదీని వేరుగా అడుగుతాము.',
    personRequired: 'వివరాలు వెలికితీయడానికి ముందు పత్రం ఎవరిదో ఎంచుకోండి.',
    reviewNotice: 'పేర్లు OCR నుంచి ఊహించము; వేర్వేరుగా అడుగుతాము. రేషన్ కార్డు రకం, ఇతర ఆదాయ వివరణ, ప్రకటన, సంతకాలకు ధృవీకరించిన PDF స్థానం లేదు; వీటిని వదిలేస్తాము. ఇతర అభ్యర్థిత స్థానాలు ఇంకా పెండింగ్‌లోనే ఉన్నాయి; క్రింది అంగీకారం తర్వాత ఈ కల్పిత వాటర్‌మార్క్ నమూనాలో మాత్రమే ఉపయోగిస్తాము.',
    outputTitle: 'వాటర్‌మార్క్ అసలు ఫారమ్ నమూనా',
    outputIntro: 'ఇది ప్రభుత్వ దరఖాస్తు కాదు. ప్రతి అభ్యర్థిత స్థానం ధృవీకరించబడలేదు. సంతకం లేదా ప్రకటన పూర్తి చేయలేదు.',
    sourceRequestNotice: 'PDF సృష్టించడానికి మీ బ్రౌజర్ ముందుగా అధికారిక ఫారమ్‌ను కోరుతుంది. ఆ అభ్యర్థన మూల సర్వర్‌కు వెళ్తుంది; మీ సమాధానాలు పంపబడవు.',
    includedTitle: 'పెండింగ్ అభ్యర్థిత స్థానాలతో చూపిన ఫీల్డ్‌లు',
    omittedTitle: 'అసలు ఫారమ్‌లో వదిలిన ఫీల్డ్‌లు',
    noIncluded: 'చూపడానికి అభ్యర్థిత స్థానాలున్న నిర్ధారించిన విలువలు లేవు.',
    noOmitted: 'అదనపు మ్యాపింగ్ లేని ఫీల్డ్‌లు లేవు.',
    pendingAck: 'క్రింద ఉపయోగించే స్థానాలు ధృవీకరించని అభ్యర్థనలు అని, ఈ కల్పిత వాటర్‌మార్క్ నమూనా కోసం మాత్రమే వాడేందుకు అనుమతిస్తున్నానని అర్థం చేసుకున్నాను. ఇది మ్యాపింగ్‌ను ధృవీకరించదు లేదా ప్రభుత్వ వినియోగానికి అనుమతి కాదు.',
    generate: 'వాటర్‌మార్క్ నమూనా PDF సృష్టించండి',
    retry: 'PDF సృష్టిని మళ్లీ ప్రయత్నించండి',
    generating: 'స్థానిక నమూనా PDF సృష్టిస్తోంది…',
    ready: 'వాటర్‌మార్క్ నమూనా PDF సిద్ధంగా ఉంది. ఇది సమర్పించలేదు లేదా యాప్‌లో సేవ్ చేయలేదు.',
    generateError: 'PDF సృష్టించలేకపోయాము.',
    open: 'PDF తెరవండి',
    download: 'PDF డౌన్‌లోడ్ చేయండి',
    outputDisclaimer: 'నమూనా డ్రాఫ్ట్ — సమర్పణ కోసం కాదు',
  },
} satisfies Record<'en-US' | 'te-IN', Record<string, string>>

const reviewGroups = [
  { id: 'people', label: { 'en-US': 'People and personal details', 'te-IN': 'వ్యక్తులు మరియు వ్యక్తిగత వివరాలు' }, fieldIds: ['opening-blank-1', 'opening-blank-2', 'gender', 'date-of-birth'] },
  { id: 'address', label: { 'en-US': 'Declaring parent address', 'te-IN': 'ప్రకటన చేసే తల్లిదండ్రుల చిరునామా' }, fieldIds: ['locality-landmark', 'mandal', 'ward-village', 'house-number', 'ration-card-number', 'ration-card-type', 'district', 'pin-code'] },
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
  const [pendingAcknowledged, setPendingAcknowledged] = useState(false)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [pdfStatus, setPdfStatus] = useState('')
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfError, setPdfError] = useState('')
  const sourceRequest = useRef(0)
  const pdfRequest = useRef(0)
  const pdfUrlRef = useRef<string | null>(null)
  const outputRef = useRef<HTMLElement>(null)
  const sourceFallbackRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (confirmation) outputRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }, [confirmation])

  useEffect(() => {
    if (sourceFallback) sourceFallbackRef.current?.scrollIntoView({ block: 'start', behavior: 'auto' })
  }, [sourceFallback])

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
    setPendingAcknowledged(false)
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
    setSource(null)
    pdfRequest.current++
    if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
    pdfUrlRef.current = null
    setPdfUrl(null)
    setPdfError('')
    setPdfStatus('')
    setPdfBusy(false)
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
      setSource(bytes)
      setSourceStatus(text.sourceVerified)
    } catch (error) {
      if (request !== sourceRequest.current) return
      setSourceStatus(`${text.sourceFailed} ${error instanceof Error ? error.message : ''}`.trim())
    } finally {
      if (request === sourceRequest.current) setSourceBusy(false)
    }
  }

  const handleConfirmationChange = useCallback((next: ApplicationConfirmation | null) => {
    setConfirmation(next)
    revokePdf()
  }, [revokePdf])

  async function generatePdf(): Promise<void> {
    if (!confirmation || !pendingAcknowledged) return
    const request = ++pdfRequest.current
    setPdfBusy(true)
    setPdfError('')
    setPdfStatus(text.generating)
    try {
      let verifiedSource = source
      if (!verifiedSource) {
        const controller = new AbortController()
        const timeout = window.setTimeout(() => controller.abort(), 10_000)
        try {
          const response = await fetch(telanganaIncomeTemplate.sourceUrl, { mode: 'cors', credentials: 'omit', signal: controller.signal })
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
          setSourceFallback(true)
          setPdfStatus('')
          setSourceStatus(text.sourceFallback)
          return
        } finally {
          window.clearTimeout(timeout)
        }
      }
      const bytes = await createDemonstrationPdf(verifiedSource, telanganaIncomeTemplate, createCandidateSnapshot(confirmation))
      if (request !== pdfRequest.current) return
      const nextUrl = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current)
      pdfUrlRef.current = nextUrl
      setPdfUrl(nextUrl)
      setPdfStatus(text.ready)
    } catch (error) {
      if (request === pdfRequest.current) setPdfError(`${text.generateError} ${error instanceof Error ? error.message : ''}`.trim())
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
          <h2 id="income-demo-output-title">{text.outputTitle}</h2>
          <StatusMessage>{text.outputIntro} {text.outputDisclaimer}</StatusMessage>
          <p>{text.sourceRequestNotice}</p>
          {sourceFallback && (
            <section ref={sourceFallbackRef} className="income-demo-card" aria-labelledby="income-demo-source-title">
              <h3 id="income-demo-source-title">{text.sourceTitle}</h3>
              <p>{text.sourceFallback}</p>
              <p>{text.sourceIntro}</p>
              <p><a href={telanganaIncomeTemplate.sourceUrl} target="_blank" rel="noreferrer">{text.sourceDownload}</a></p>
              <p>{text.sourceFileHelp}</p>
              <label htmlFor="income-demo-source">{text.sourceLabel}</label>
              <input id="income-demo-source" type="file" accept=".pdf,application/pdf" onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ''
                void verifySelectedSource(file)
              }} />
              <p role="status" aria-live="polite">{sourceStatus}</p>
            </section>
          )}
          <details className="income-demo-field-list">
            <summary>{text.includedTitle} ({includedFields.length})</summary>
            {includedFields.length
              ? <ul>{includedFields.map((field) => <li key={field.id}>{field.label[language] ?? field.label['en-US']} — pending</li>)}</ul>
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
          <label className="income-demo-consent income-demo-pending-ack">
            <input type="checkbox" checked={pendingAcknowledged} onChange={(event) => {
              if (event.currentTarget.checked) setPendingAcknowledged(true)
              else revokePdf()
            }} />
            <span>{text.pendingAck}</span>
          </label>
          <button className="button button-primary" type="button" disabled={!pendingAcknowledged || pdfBusy || sourceBusy || (sourceFallback && !source)} onClick={() => void generatePdf()}>{pdfBusy ? text.generating : pdfError ? text.retry : text.generate}</button>
          {pdfError && <StatusMessage kind="error">{pdfError}</StatusMessage>}
          {pdfStatus && <p role="status" aria-live="polite">{pdfStatus}</p>}
          {pdfUrl && (
            <div className="income-demo-downloads">
              <a className="button button-secondary" href={pdfUrl} target="_blank" rel="noreferrer">{text.open}</a>
              <a className="button button-primary" href={pdfUrl} download="Telangana-Income-Certificate-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf">{text.download}</a>
              <iframe className="income-demo-preview" title={text.outputTitle} src={pdfUrl} />
            </div>
          )}
        </section>
      )}
    </div>
  )
}
