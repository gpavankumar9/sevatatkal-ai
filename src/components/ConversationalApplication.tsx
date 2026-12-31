import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { StatusMessage } from './ExperienceComponents'
import {
  confirmApplication,
  createApplicationSession,
  endApplicationConversation,
  acceptValueCandidates,
  isApplicationConfirmable,
  isFieldApplicable,
  localizedText,
  reopenApplicationReview,
  resetApplicationSession,
  selectSessionQuestion,
  skipCurrentQuestion,
  submitSessionAnswer,
  switchConversationLanguage,
  updateSessionField,
} from '../engine/application-session'
import { measureAcceptedOcrFields } from '../engine/session-metrics'
import { sessionCopy } from '../engine/session-copy'
import type { ApplicationConfirmation, ConversationSession, ConversationTemplate, LocalizedText, ValueCandidate } from '../engine/session-types'
import { explicitIdentifierDigits, normalizePinCode, normalizeRationCardIdentifier } from '../engine/spoken-number'
import { formatDateForDisplay } from '../engine/date-normalization'
import { BrowserRecognitionAdapter, BrowserSynthesisAdapter, type SpeechDiagnosticEvent } from '../speech/browser-speech'
import { LocalAudioPlaybackAdapter } from '../speech/local-audio'
import { QuestionPlaybackController } from '../speech/question-playback'
import { fictionalDemoTemplate } from '../templates/demo'
import { DocumentCapture, type DocumentAssociationPolicy } from './DocumentCapture'

const languageNames: Record<InterfaceLanguage, string> = {
  'en-US': 'English',
  'te-IN': 'తెలుగు',
  'hi-IN': 'हिन्दी',
}

type QuestionPlaybackPhase = 'idle' | 'pending' | 'playing'

function formatSpeechDiagnostic(event: SpeechDiagnosticEvent): string {
  const time = new Date(event.timestamp).toLocaleTimeString()
  const voice = event.voiceName
    ? ` · ${event.voiceName}${event.voiceLanguage ? ` (${event.voiceLanguage})` : ''}`
    : ''
  const languages = event.availableLanguages?.length ? ` · ${event.availableLanguages.join(', ')}` : ''
  const count = event.voiceCount === undefined ? '' : ` · voices: ${event.voiceCount}`
  const error = event.errorCode ? ` · ${event.errorCode}` : ''
  return `${time} — ${event.event}${voice}${languages}${count}${error}`
}

function sourceLabel(source: ConversationSession['provenance'][string], language: InterfaceLanguage): string {
  if (source === 'voice') return sessionCopy[language].sourceVoice
  if (source === 'manual-text') return sessionCopy[language].sourceText
  if (source === 'ocr') return sessionCopy[language].sourceOcr
  if (source === 'calculated') return sessionCopy[language].sourceCalculated
  return sessionCopy[language].sourceNone
}

function formatAnswerValue(value: string, field: ConversationSession['template']['fields'][number], session: ConversationSession): string {
  if (field.type === 'date') return formatDateForDisplay(value, session.template.dateFormat)
  if (field.type === 'currency' && Number.isSafeInteger(Number(value))) {
    return new Intl.NumberFormat(session.conversationLanguage, { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(value))
  }
  return value
}

function voiceAnswerFeedback(
  transcript: string,
  value: string,
  field: ConversationSession['template']['fields'][number],
  session: ConversationSession,
): string {
  const copy = sessionCopy[session.conversationLanguage]
  return `${copy.heard}: “${transcript}”. ${copy.understood}: “${formatAnswerValue(value, field, session)}”.`
}

function localizedCorrection(message: string | null | undefined, fallback: string, field: ConversationTemplate['fields'][number], language: InterfaceLanguage): string {
  if (message && (language !== 'te-IN' || /[\u0C00-\u0C7F]/u.test(message))) return message
  return [fallback, localizedText(field.help, language)].filter(Boolean).join(' ')
}

interface ReviewGroup {
  id: string
  label: LocalizedText
  fieldIds: readonly string[]
}

export function ConversationalApplication({
  conversationLanguage,
  registerLanguageUpdater,
  template = fictionalDemoTemplate,
  workflowLabel,
  workflowNotice,
  workflowIntro,
  documentLanguageNote,
  confirmLabel,
  reviewGroups,
  documentAssociation,
  reviewNotice,
  onConfirmationChange,
  onReset,
  citizenJourney = false,
}: {
  conversationLanguage: InterfaceLanguage
  registerLanguageUpdater: (updater: ((language: InterfaceLanguage) => void) | null) => void
  template?: ConversationTemplate
  workflowLabel?: LocalizedText
  workflowNotice?: LocalizedText
  workflowIntro?: LocalizedText
  documentLanguageNote?: LocalizedText
  confirmLabel?: LocalizedText
  reviewGroups?: readonly ReviewGroup[]
  documentAssociation?: Partial<Record<InterfaceLanguage, DocumentAssociationPolicy>>
  reviewNotice?: LocalizedText
  onConfirmationChange?: (confirmation: ApplicationConfirmation | null) => void
  onReset?: () => void
  citizenJourney?: boolean
}) {
  const initialLanguage = template.interactionLanguages.includes(conversationLanguage)
    ? conversationLanguage
    : template.interactionLanguages[0] ?? conversationLanguage
  const [session, setSession] = useState(() => createApplicationSession(template, initialLanguage))
  const [flow, setFlow] = useState<'entry' | 'document' | 'conversation'>('entry')
  const [metrics, setMetrics] = useState(() => ({
    acceptedOcrFields: 0,
    ocrCompletedFieldIds: [] as string[],
    questionsAvoided: 0,
    errorsOrConflictsDetected: 0,
    startedAt: performance.now(),
    completionSeconds: null as number | null,
  }))
  const [mode, setMode] = useState<'voice' | 'text'>('text')
  const [active, setActive] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [listening, setListening] = useState(false)
  const [recognitionPreparing, setRecognitionPreparing] = useState(false)
  const [playbackFailed, setPlaybackFailed] = useState(false)
  const [manualAnswer, setManualAnswer] = useState(false)
  const [questionPlaybackPhase, setQuestionPlaybackPhase] = useState<QuestionPlaybackPhase>('idle')
  const [speechDiagnosticEvents, setSpeechDiagnosticEvents] = useState<SpeechDiagnosticEvent[]>([])
  const [answerFeedback, setAnswerFeedback] = useState('')
  const [textDraft, setTextDraft] = useState('')
  const [pinEnglishRecognition, setPinEnglishRecognition] = useState(false)
  const [status, setStatus] = useState(sessionCopy[conversationLanguage].statusReady)
  const [, setVoiceVersion] = useState(0)
  const [voiceRequest, setVoiceRequest] = useState(0)
  const recognition = useMemo(() => new BrowserRecognitionAdapter(), [])
  const synthesis = useMemo(() => new BrowserSynthesisAdapter(), [])
  const localAudio = useMemo(() => new LocalAudioPlaybackAdapter(), [])
  const questionPlayback = useMemo(() => new QuestionPlaybackController(synthesis, localAudio), [synthesis, localAudio])
  const sessionRef = useRef(session)
  const activeRef = useRef(active)
  const modeRef = useRef(mode)
  const playbackInProgressRef = useRef(false)
  const recognitionPendingRef = useRef(false)
  const recognitionReadyRef = useRef(false)
  const startRecognitionRef = useRef<(
    questionId: string,
    language: InterfaceLanguage,
    turn: number,
    noSpeechAttempt?: number,
    fromTransition?: boolean,
  ) => void>(() => undefined)
  const voiceIntroductionRef = useRef(false)
  const turnRef = useRef(0)
  const recognitionTimeoutRef = useRef<number | null>(null)
  const listeningHintRef = useRef<number | null>(null)
  const silenceTimeoutRef = useRef<number | null>(null)
  const listeningWindowRef = useRef(0)
  const identifierPrefixRef = useRef('')
  const correctionRef = useRef<{ text: string; questionId: string; language: InterfaceLanguage; resumeAttempt: number | null } | null>(null)
  const silenceRepromptRef = useRef<{ questionId: string; language: string } | null>(null)
  const transitionTimeoutRef = useRef<number | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const questionRef = useRef<HTMLDivElement>(null)
  const conversationHeaderRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (citizenJourney && session.phase !== 'confirmed') {
      const target = flow === 'conversation'
        ? session.phase === 'review' ? conversationHeaderRef.current : questionRef.current
        : stageRef.current
      target?.scrollIntoView({ block: 'start', behavior: 'auto' })
    }
  }, [citizenJourney, flow, session.phase, session.currentQuestionId])

  const copy = sessionCopy[session.conversationLanguage]
  const visibleWorkflowLabel = workflowLabel?.[session.conversationLanguage] ?? copy.demoTitle
  const visibleWorkflowNotice = workflowNotice?.[session.conversationLanguage] ?? copy.demoNotice
  const visibleWorkflowIntro = workflowIntro?.[session.conversationLanguage] ?? copy.startOptionsIntro
  const visibleDocumentLanguageNote = documentLanguageNote?.[session.conversationLanguage] ?? copy.documentLanguageNote
  const visibleConfirmLabel = confirmLabel?.[session.conversationLanguage] ?? copy.finalConfirm
  const capabilities = synthesis.capabilities(session.conversationLanguage)

  const recordSpeechDiagnostic = useCallback((event: SpeechDiagnosticEvent) => {
    setSpeechDiagnosticEvents((events) => [...events.slice(-19), event])
  }, [])

  const applySession = (update: (current: ConversationSession) => ConversationSession) => {
    const next = update(sessionRef.current)
    sessionRef.current = next
    setSession(next)
    return next
  }

  const clearRecognitionTimeout = () => {
    if (recognitionTimeoutRef.current !== null) window.clearTimeout(recognitionTimeoutRef.current)
    recognitionTimeoutRef.current = null
    if (listeningHintRef.current !== null) window.clearTimeout(listeningHintRef.current)
    listeningHintRef.current = null
    if (silenceTimeoutRef.current !== null) window.clearTimeout(silenceTimeoutRef.current)
    silenceTimeoutRef.current = null
  }

  const clearTransitionTimeout = () => {
    if (transitionTimeoutRef.current !== null) window.clearTimeout(transitionTimeoutRef.current)
    transitionTimeoutRef.current = null
    recognitionPendingRef.current = false
  }

  useEffect(() => { sessionRef.current = session }, [session])
  useEffect(() => { activeRef.current = active }, [active])
  useEffect(() => { modeRef.current = mode }, [mode])

  const stopQuestionPlayback = useCallback(() => {
    clearTransitionTimeout()
    setRecognitionPreparing(false)
    if (playbackInProgressRef.current) {
      recordSpeechDiagnostic({
        event: 'playback-stopped',
        timestamp: Date.now(),
        language: sessionRef.current.conversationLanguage,
      })
    }
    playbackInProgressRef.current = false
    setQuestionPlaybackPhase('idle')
    correctionRef.current = null
    return questionPlayback.stop()
  }, [questionPlayback, recordSpeechDiagnostic])

  const queueQuestionPlayback = useCallback((correction?: { text: string; questionId: string; language: InterfaceLanguage; resumeAttempt: number | null }) => {
    correctionRef.current = correction ?? null
    setManualAnswer(correction?.resumeAttempt === null)
    setListening(false)
    playbackInProgressRef.current = true
    setQuestionPlaybackPhase('pending')
    setVoiceRequest((current) => current + 1)
  }, [])

  const updateConversationLanguage = useCallback((language: InterfaceLanguage) => {
    if (sessionRef.current.conversationLanguage === language) return
    const recognitionError = recognition.cancel()
    const synthesisError = stopQuestionPlayback()
    clearRecognitionTimeout()
    turnRef.current++
    setListening(false)
    setPlaybackFailed(false)
    setAnswerFeedback('')
    const next = switchConversationLanguage(sessionRef.current, language)
    sessionRef.current = next
    setSession(next)
    setStatus(recognitionError || synthesisError
      ? sessionCopy[language].statusRecognitionError
      : activeRef.current && modeRef.current === 'voice' && next.phase === 'collecting'
        ? sessionCopy[language].statusSpeaking
        : sessionCopy[language].statusReady)
    if (activeRef.current && modeRef.current === 'voice' && next.phase === 'collecting') {
      queueQuestionPlayback()
    }
  }, [recognition, stopQuestionPlayback, queueQuestionPlayback])

  useEffect(() => {
    registerLanguageUpdater(updateConversationLanguage)
    return () => registerLanguageUpdater(null)
  }, [registerLanguageUpdater, updateConversationLanguage])

  const startRecognition = useCallback((questionId: string, language: InterfaceLanguage, turn: number, noSpeechAttempt = 0, fromTransition = false) => {
    if (playbackInProgressRef.current || (recognitionPendingRef.current && !fromTransition)) return
    recognitionPendingRef.current = false
    transitionTimeoutRef.current = null
    const field = sessionRef.current.template.fields.find((item) => item.id === questionId)
    if (!field) throw new Error(`Unknown conversation question ${questionId}.`)
    recognitionReadyRef.current = false
    const identifier = citizenJourney && (field.documentField === 'pinCode' || field.documentField === 'rationCardNumber')
    const normalizeIdentifier = field.documentField === 'pinCode' ? normalizePinCode : normalizeRationCardIdentifier
    let lastFinal = ''
    if (noSpeechAttempt === 0) {
      listeningWindowRef.current = 0
      identifierPrefixRef.current = ''
    }
    setManualAnswer(false)
    setRecognitionPreparing(true)
    setStatus(sessionCopy[language].statusPreparing)
    clearRecognitionTimeout()
    recognitionTimeoutRef.current = window.setTimeout(() => {
      if (turnRef.current !== turn) return
      if (!recognitionReadyRef.current) {
        recognition.cancel()
        setListening(false)
        setRecognitionPreparing(false)
        setMode('text')
        setStatus(sessionCopy[language].statusRecognitionError)
        return
      }
      const error = recognition.stop()
      if (error) {
        setListening(false)
        setRecognitionPreparing(false)
        setMode('text')
        setStatus(sessionCopy[language].statusRecognitionError)
      }
    }, 8000)
    const recoverFromSilence = () => {
      clearRecognitionTimeout()
      setListening(false)
      setRecognitionPreparing(false)
      recognitionPendingRef.current = false
      if (!listeningWindowRef.current) listeningWindowRef.current = performance.now()
      const elapsed = performance.now() - listeningWindowRef.current
      const partial = identifier && (lastFinal || identifierPrefixRef.current)
      const retry = citizenJourney ? elapsed < (partial ? 30000 : 10000) && noSpeechAttempt < 20 : noSpeechAttempt < 1
      // Carry only explicit digit segments from ended recognizers, never malformed grouping or guessed digits.
      if (identifier && lastFinal) {
        const segment = explicitIdentifierDigits(lastFinal)
        const length = field.documentField === 'pinCode' ? 6 : 12
        const combined = identifierPrefixRef.current + (segment ?? '')
        identifierPrefixRef.current = segment && combined.length < length ? combined : ''
      }
      if (retry && activeRef.current && modeRef.current === 'voice') {
        if (citizenJourney && identifier && lastFinal) {
          const length = field.documentField === 'pinCode' ? 6 : 12
          const count = identifierPrefixRef.current.length
          queueQuestionPlayback({ questionId, language, resumeAttempt: noSpeechAttempt + 1,
            text: !count ? (language === 'te-IN' ? 'మొత్తం నంబర్ మళ్లీ చెప్పండి లేదా టైప్ చేయండి.' : 'Repeat the full number or type it.') : language === 'te-IN'
              ? `${length}లో ${count} అంకెలు విన్నాను. మిగిలిన అంకెలు చెప్పండి లేదా మొత్తం నంబర్ మళ్లీ చెప్పండి.`
              : `Heard ${count} of ${length} digits. Say the remaining digits or repeat the full number.` })
          return
        }
        setStatus(partial ? (language === 'te-IN' ? 'మిగిలిన అంకెలు చెప్పండి లేదా మొత్తం నంబర్ మళ్లీ చెప్పండి.' : 'Say the remaining digits or repeat the full number.') : sessionCopy[language].statusNoSpeechRetry)
        recognitionPendingRef.current = true
        setRecognitionPreparing(true)
        transitionTimeoutRef.current = window.setTimeout(() => {
          if (turnRef.current !== turn || sessionRef.current.currentQuestionId !== questionId
            || !activeRef.current || modeRef.current !== 'voice') return
          startRecognitionRef.current(questionId, language, turn, noSpeechAttempt + 1, true)
        }, 650)
        return
      }
      if (citizenJourney && !partial && activeRef.current && modeRef.current === 'voice'
        && (silenceRepromptRef.current?.questionId !== questionId || silenceRepromptRef.current.language !== language)) {
        silenceRepromptRef.current = { questionId, language }
        queueQuestionPlayback()
        return
      }
      if (citizenJourney) {
        const message = partial ? (field.documentField === 'pinCode' ? sessionCopy[language].pinInvalid : language === 'te-IN' ? 'రేషన్ కార్డు పన్నెండు అంకెలు చెప్పండి లేదా టైప్ చేయండి.' : 'Say or type all twelve ration card digits.') : sessionCopy[language].statusNoSpeech
        setManualAnswer(true)
        setStatus(message)
        if (activeRef.current && modeRef.current === 'voice') queueQuestionPlayback({ text: message, questionId, language, resumeAttempt: null })
      }
      else { setMode('text'); setStatus(sessionCopy[language].statusNoSpeech) }
    }
    const recognitionLanguage = field.documentField === 'pinCode' && pinEnglishRecognition ? 'en-US' : language
    const result = recognition.start(recognitionLanguage, {
      onStart: () => {
        if (turnRef.current !== turn || sessionRef.current.currentQuestionId !== questionId) return
        recognitionReadyRef.current = true
        setRecognitionPreparing(false)
        setListening(true)
        if (!listeningWindowRef.current) listeningWindowRef.current = performance.now()
        const elapsed = performance.now() - listeningWindowRef.current
        setStatus(identifierPrefixRef.current ? (language === 'te-IN' ? 'మిగిలిన అంకెలు చెప్పండి.' : 'Say the remaining digits.') : citizenJourney && elapsed >= 5000 ? sessionCopy[language].statusStillListening : sessionCopy[language].statusListening)
        clearRecognitionTimeout()
        if (citizenJourney && elapsed < 5000) {
          listeningHintRef.current = window.setTimeout(() => {
            if (turnRef.current === turn && sessionRef.current.currentQuestionId === questionId)
              setStatus(sessionCopy[language].statusStillListening)
          }, 5000 - elapsed)
        }
        const stopListening = () => {
          if (turnRef.current !== turn) return
          clearRecognitionTimeout()
          setListening(false)
          if (citizenJourney) {
            // Some mobile engines never send an end event after stop.
            recognitionTimeoutRef.current = window.setTimeout(() => {
              if (turnRef.current !== turn) return
              recognition.cancel()
              recoverFromSilence()
            }, 2000)
          }
          const error = recognition.stop()
          if (error) {
            recognition.cancel()
            recoverFromSilence()
          }
        }
        recognitionTimeoutRef.current = window.setTimeout(stopListening, identifier ? Math.max(1000, 30000 - elapsed) : 20000)
        if (citizenJourney && !identifierPrefixRef.current) silenceTimeoutRef.current = window.setTimeout(stopListening, Math.max(1000, 10000 - elapsed))
      },
      onResult: (event) => {
        if (turnRef.current !== turn || sessionRef.current.currentQuestionId !== questionId) return
        setTextDraft(event.transcript)
        if (event.transcript.trim() && silenceTimeoutRef.current !== null) {
          window.clearTimeout(silenceTimeoutRef.current)
          silenceTimeoutRef.current = null
        }
        if (!event.isFinal) {
          if (event.transcript.trim() && listeningHintRef.current !== null) {
            window.clearTimeout(listeningHintRef.current)
            listeningHintRef.current = null
          }
          setStatus(sessionCopy[language].statusListening)
          return
        }
        let answer = event.transcript.trim()
        if (!answer) {
          setStatus(sessionCopy[language].statusEmpty)
          return
        }
        let alternatives = event.alternatives
        if (identifier) {
          lastFinal = answer
          const direct = [answer, ...alternatives].some((value) => normalizeIdentifier(value) !== null)
          if (!direct) {
            const prefix = identifierPrefixRef.current
            const segment = explicitIdentifierDigits(answer)
            const joined = prefix && segment ? prefix + segment : ''
            if (joined && normalizeIdentifier(joined)) {
              answer = joined
              alternatives = alternatives.flatMap((value) => {
                const digits = explicitIdentifierDigits(value)
                return digits ? [prefix + digits] : []
              })
            } else {
              setTextDraft(prefix && segment ? prefix + segment : answer)
              const count = (prefix && segment ? prefix + segment : segment)?.length
              const length = field.documentField === 'pinCode' ? 6 : 12
              setStatus(count && count < length
                ? (language === 'te-IN' ? `${length}లో ${count} అంకెలు విన్నాను. మిగిలిన అంకెలు చెప్పండి లేదా మొత్తం నంబర్ మళ్లీ చెప్పండి.` : `Heard ${count} of ${length} digits. Say the remaining digits or repeat the full number.`)
                : (language === 'te-IN' ? 'మొత్తం నంబర్ మళ్లీ చెప్పండి లేదా టైప్ చేయండి.' : 'Repeat the full number or type it.'))
              // Give the citizen time to finish a digit group. Do not wait the
              // entire 30-second window after the engine has returned a short final.
              silenceTimeoutRef.current = window.setTimeout(() => {
                if (turnRef.current !== turn || sessionRef.current.currentQuestionId !== questionId) return
                setListening(false)
                silenceTimeoutRef.current = window.setTimeout(() => {
                  if (turnRef.current !== turn) return
                  recognition.cancel()
                  recoverFromSilence()
                }, 2000)
                if (recognition.stop()) {
                  recognition.cancel()
                  recoverFromSilence()
                }
              }, 3500)
              return
            }
          }
        }
        silenceRepromptRef.current = null
        identifierPrefixRef.current = ''
        clearRecognitionTimeout()
        recognition.cancel()
        setListening(false)
        setPlaybackFailed(false)
        setStatus(sessionCopy[language].statusProcessing)
        const next = submitSessionAnswer(sessionRef.current, answer, 'voice', { alternatives })
        sessionRef.current = next
        setSession(next)
        const answerState = next.fieldStates[questionId]
        if (answerState?.validation.status === 'invalid' || answerState?.validation.status === 'ambiguous') {
          const validationMessage = localizedCorrection(answerState.validation.message, answerState.validation.status === 'ambiguous' ? sessionCopy[language].validationAmbiguous : sessionCopy[language].validationInvalid, field, language)
          setMetrics((current) => ({ ...current, errorsOrConflictsDetected: current.errorsOrConflictsDetected + 1 }))
          setTextDraft(answer)
          if (citizenJourney) setManualAnswer(true)
          else {
            setMode('text')
            setActive(false)
          }
          setPlaybackFailed(false)
          setAnswerFeedback(`${sessionCopy[language].heard}: “${answer}”. ${validationMessage}`)
          setStatus(validationMessage)
          if (citizenJourney && activeRef.current && modeRef.current === 'voice') {
            queueQuestionPlayback({ text: validationMessage, questionId, language, resumeAttempt: 0 })
          }
          return
        }
        setTextDraft('')
        setAnswerFeedback(answerState?.value && answerState.originalTranscript
          ? voiceAnswerFeedback(answerState.originalTranscript, answerState.value, field, next)
          : '')
        if (next.phase !== 'collecting') setActive(false)
        if (next.pendingClarification === 'income-discrepancy') setStatus(sessionCopy[language].incomeMismatch)
        else setStatus(sessionCopy[language].statusAnswerSaved)
        if (next.phase === 'collecting' && next.currentQuestionId === questionId && activeRef.current && modeRef.current === 'voice') {
          queueQuestionPlayback()
        } else if (next.phase === 'collecting' && activeRef.current && modeRef.current === 'voice') {
          setStatus(sessionCopy[language].statusSpeaking)
          queueQuestionPlayback()
        }
      },
      onError: (error) => {
        if (turnRef.current !== turn) return
        clearRecognitionTimeout()
        setListening(false)
        setRecognitionPreparing(false)
        recognitionPendingRef.current = false
        if (error === 'no-speech') {
          recoverFromSilence()
          return
        }
        setMode('text')
        setStatus(error === 'not-allowed' || error === 'service-not-allowed'
          ? sessionCopy[language].statusPermissionDenied
          : sessionCopy[language].statusRecognitionError)
      },
      onEnd: () => {
        if (turnRef.current !== turn) return
        clearRecognitionTimeout()
        setListening(false)
        setRecognitionPreparing(false)
        if (sessionRef.current.currentQuestionId === questionId && sessionRef.current.phase === 'collecting') {
          if (citizenJourney) recoverFromSilence()
          else setStatus(sessionCopy[language].statusNoFinalResult)
        }
      },
    }, identifier)
    if (result.status === 'unsupported') {
      clearRecognitionTimeout()
      setListening(false)
      setRecognitionPreparing(false)
      setMode('text')
      setStatus(sessionCopy[language].statusUnsupportedRecognition)
      return
    }
    if (result.status === 'error') {
      clearRecognitionTimeout()
      setListening(false)
      setRecognitionPreparing(false)
      setMode('text')
      setStatus(`${sessionCopy[language].statusRecognitionError} ${result.message}`)
      return
    }
  }, [recognition, queueQuestionPlayback, pinEnglishRecognition, citizenJourney])
  useEffect(() => {
    startRecognitionRef.current = startRecognition
  }, [startRecognition])

  useEffect(() => {
    const synth = window.speechSynthesis
    const onVoicesChanged = () => setVoiceVersion((current) => current + 1)
    synth?.addEventListener('voiceschanged', onVoicesChanged)
    return () => synth?.removeEventListener('voiceschanged', onVoicesChanged)
  }, [])
  useEffect(() => () => {
    recognition.dispose()
    questionPlayback.dispose()
  }, [recognition, questionPlayback])
  useEffect(() => {
    if (!active || mode !== 'voice' || session.phase !== 'collecting' || !session.currentQuestionId) {
      return
    }
    const questionId = session.currentQuestionId
    const field = session.template.fields.find((item) => item.id === questionId)
    if (!field) throw new Error(`Unknown conversation question ${questionId}.`)
    const language = session.conversationLanguage
    const turn = ++turnRef.current
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    if (recognitionError) {
      window.setTimeout(() => {
        if (turnRef.current !== turn) return
        playbackInProgressRef.current = false
        setQuestionPlaybackPhase('idle')
        setPlaybackFailed(true)
        setStatus(sessionCopy[language].statusPlaybackError)
      }, 0)
      return
    }
    playbackInProgressRef.current = true
    const pendingCorrection = correctionRef.current
    const correction = pendingCorrection?.questionId === questionId && pendingCorrection.language === language ? pendingCorrection : null
    correctionRef.current = null
    const introduce = citizenJourney && !voiceIntroductionRef.current
    const introduction = language === 'te-IN'
      ? 'నమస్కారం! ఆదాయ ధ్రువపత్రం కోసం నేను అడిగే ప్రశ్నలకు తెలుగులో సమాధానం చెప్పండి.'
      : 'Hello! Please answer my questions in English to fill in the income certificate form.'
    const question = localizedText(field.question, language)
    const choices = citizenJourney && field.id !== 'ration-card-type' && field.choices?.length
      ? field.choices.map((choice) => field.choiceLabels?.[choice]?.[language] ?? choice).join(', ')
      : ''
    const example = citizenJourney && field.type === 'date' ? localizedText(field.help, language) : ''
    const spokenQuestion = [introduce ? introduction : '', question, choices, example].filter(Boolean).join(' ')
    const cancelPlayback = questionPlayback.start({
      questionId: field.questionId,
      audioSource: citizenJourney ? undefined : field.audio?.[language],
      text: correction?.text ?? spokenQuestion,
      language,
      isCurrent: () => turnRef.current === turn && activeRef.current && modeRef.current === 'voice'
        && sessionRef.current.currentQuestionId === questionId,
      callbacks: {
        onDiagnostic: recordSpeechDiagnostic,
        onVoiceDetected: () => {
          if (turnRef.current === turn) setStatus(sessionCopy[language].statusVoiceDetected)
        },
        onStart: () => {
          if (turnRef.current !== turn) return
          playbackInProgressRef.current = true
          setQuestionPlaybackPhase('playing')
          setPlaybackFailed(false)
          setStatus(correction?.text ?? sessionCopy[language].statusSpeaking)
        },
        onRetry: () => {
          if (turnRef.current === turn) setStatus(sessionCopy[language].statusPlaybackRetrying)
        },
        onEnd: () => {
          if (turnRef.current !== turn || !activeRef.current || modeRef.current !== 'voice') return
          if (sessionRef.current.currentQuestionId !== questionId) return
          if (introduce) voiceIntroductionRef.current = true
          playbackInProgressRef.current = false
          setQuestionPlaybackPhase('idle')
          if (correction?.resumeAttempt === null) {
            setManualAnswer(true)
            setRecognitionPreparing(false)
            setStatus(correction.text)
            return
          }
          setRecognitionPreparing(true)
          setStatus(sessionCopy[language].statusPreparing)
          clearTransitionTimeout()
          recognitionPendingRef.current = true
          transitionTimeoutRef.current = window.setTimeout(() => {
            startRecognition(questionId, language, turn, correction?.resumeAttempt ?? 0, true)
          }, 650)
        },
        onNoRecording: () => {
          if (turnRef.current !== turn) return
          playbackInProgressRef.current = false
          setQuestionPlaybackPhase('idle')
          setPlaybackFailed(true)
          setStatus(sessionCopy[language].statusNoRecording)
        },
        onError: (error) => {
          if (turnRef.current !== turn) return
          playbackInProgressRef.current = false
          setQuestionPlaybackPhase('idle')
          setPlaybackFailed(true)
          setStatus(error === 'playback-timeout' || error === 'recorded-audio-timeout'
            ? sessionCopy[language].statusPlaybackTimeout
            : sessionCopy[language].statusPlaybackError)
        },
      },
    })

    return () => {
      clearRecognitionTimeout()
      clearTransitionTimeout()
      recognition.cancel()
      playbackInProgressRef.current = false
      cancelPlayback()
    }
  }, [active, mode, session.phase, session.currentQuestionId, session.conversationLanguage, voiceRequest, recognition, questionPlayback, startRecognition, session.template, recordSpeechDiagnostic, citizenJourney])

  function startConversation() {
    setFlow('conversation')
    setMode('voice')
    setActive(true)
    setHasStarted(true)
    setPlaybackFailed(false)
    setAnswerFeedback('')
    setStatus(copy.statusVoiceWaiting)
    queueQuestionPlayback()
  }

  function startTextAnswers() {
    setManualAnswer(false)
    setFlow('conversation')
    setMode('text')
    setActive(false)
    setHasStarted(false)
    setPlaybackFailed(false)
    setAnswerFeedback('')
    setStatus(copy.statusReady)
  }

  function openDocumentFlow() {
    turnRef.current++
    clearRecognitionTimeout()
    recognition.cancel()
    stopQuestionPlayback()
    setListening(false)
    setActive(false)
    setMode('text')
    setPlaybackFailed(false)
    setAnswerFeedback('')
    setFlow('document')
    onConfirmationChange?.(null)
  }

  function returnToOptions() {
    turnRef.current++
    clearRecognitionTimeout()
    recognition.cancel()
    stopQuestionPlayback()
    setListening(false)
    setActive(false)
    setFlow('entry')
  }

  function continueWithoutDocument() {
    turnRef.current++
    setFlow('conversation')
    setMode('text')
    setActive(false)
    setStatus(sessionCopy[sessionRef.current.conversationLanguage].statusReady)
  }

  function acceptReviewedDocumentValues(
    candidates: readonly ValueCandidate[],
    replaceExistingFieldIds: readonly string[],
    details: { conflictCount: number; invalidCount: number },
    nextMode: 'voice' | 'text' = 'text',
  ) {
    const previous = sessionRef.current
    const next = acceptValueCandidates(previous, candidates, replaceExistingFieldIds)
    sessionRef.current = next
    setSession(next)
    onConfirmationChange?.(null)
    const accepted = candidates.filter((candidate) =>
      next.fieldStates[candidate.fieldId]?.acceptedCandidate?.id === candidate.id,
    )
    setMetrics((current) => {
      const impact = measureAcceptedOcrFields(accepted, previous, next, current.ocrCompletedFieldIds)
      return {
        ...current,
        acceptedOcrFields: current.acceptedOcrFields + impact.newlyCompletedFieldIds.length,
        ocrCompletedFieldIds: [...current.ocrCompletedFieldIds, ...impact.newlyCompletedFieldIds],
        questionsAvoided: current.questionsAvoided + impact.questionsAvoided,
        errorsOrConflictsDetected: current.errorsOrConflictsDetected + details.conflictCount + details.invalidCount,
      }
    })
    if (nextMode === 'voice' && next.phase === 'collecting') {
      setManualAnswer(false)
      startConversation()
    } else {
      startTextAnswers()
      setStatus(sessionCopy[next.conversationLanguage].statusAnswerSaved)
    }
  }

  function tapToSpeak() {
    const questionId = sessionRef.current.currentQuestionId
    if (!questionId || !activeRef.current || modeRef.current !== 'voice' || playbackInProgressRef.current
      || recognitionPendingRef.current || listening || recognitionPreparing) return
    const language = sessionRef.current.conversationLanguage
    const recognitionError = recognition.cancel()
    const synthesisError = stopQuestionPlayback()
    if (recognitionError || synthesisError) {
      setStatus(sessionCopy[language].statusRecognitionError)
      return
    }
    const turn = ++turnRef.current
    clearTransitionTimeout()
    startRecognition(questionId, language, turn)
  }

  function pauseConversation() {
    turnRef.current++
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    const synthesisError = stopQuestionPlayback()
    setListening(false)
    setActive(false)
    setStatus(recognitionError || synthesisError ? copy.statusRecognitionError : copy.statusPaused)
  }

  function resumeConversation() {
    setActive(true)
    if (mode === 'voice') {
      setStatus(copy.statusVoiceWaiting)
      queueQuestionPlayback()
    }
    else setStatus(copy.statusReady)
  }

  function repeatQuestion() {
    if (questionPlaybackPhase !== 'idle') return
    turnRef.current++
    clearRecognitionTimeout()
    clearTransitionTimeout()
    recognition.cancel()
    stopQuestionPlayback()
    setListening(false)
    setStatus(copy.statusVoiceWaiting)
    queueQuestionPlayback()
  }

  function skipQuestion() {
    turnRef.current++
    clearRecognitionTimeout()
    recognition.cancel()
    stopQuestionPlayback()
    setListening(false)
    const next = applySession(skipCurrentQuestion)
    if (activeRef.current && modeRef.current === 'voice' && next.phase === 'collecting') queueQuestionPlayback()
  }

  function switchToText() {
    turnRef.current++
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    const synthesisError = stopQuestionPlayback()
    setListening(false)
    if (citizenJourney && activeRef.current && modeRef.current === 'voice') setManualAnswer(true)
    else setMode('text')
    setPlaybackFailed(false)
    setStatus(recognitionError || synthesisError ? copy.statusRecognitionError : copy.statusReady)
  }

  function switchToVoice() {
    setMode('voice')
    setActive(true)
    setHasStarted(true)
    setPlaybackFailed(false)
    setStatus(copy.statusVoiceWaiting)
    queueQuestionPlayback()
  }

  function submitTextAnswer() {
    const questionId = sessionRef.current.currentQuestionId
    if (!questionId || !textDraft.trim()) return
    if (citizenJourney && mode === 'voice') {
      turnRef.current++
      clearRecognitionTimeout()
      recognition.cancel()
      stopQuestionPlayback()
      setListening(false)
      setRecognitionPreparing(false)
    }
    const next = submitSessionAnswer(sessionRef.current, textDraft, 'manual-text')
    const validation = next.fieldStates[questionId]?.validation
    sessionRef.current = next
    setSession(next)
    setAnswerFeedback('')
    if (next.fieldStates[questionId]?.validation.status === 'invalid' || next.fieldStates[questionId]?.validation.status === 'ambiguous') {
      setMetrics((current) => ({ ...current, errorsOrConflictsDetected: current.errorsOrConflictsDetected + 1 }))
    }
    if (next.phase !== 'collecting') setActive(false)
    if (next.fieldStates[questionId]?.validation.status === 'valid') setPlaybackFailed(false)
    if (citizenJourney && active && mode === 'voice' && next.phase === 'collecting'
      && validation?.status === 'valid') queueQuestionPlayback()
    if (citizenJourney && active && mode === 'voice' && (validation?.status === 'invalid' || validation?.status === 'ambiguous')) {
      queueQuestionPlayback({ text: localizedCorrection(validation.message, validation.status === 'invalid' ? copy.validationInvalid : copy.validationAmbiguous, next.template.fields.find((field) => field.id === questionId)!, session.conversationLanguage),
        questionId, language: session.conversationLanguage, resumeAttempt: null })
    }
    if (validation?.status === 'invalid') setStatus(validation.message ?? copy.validationInvalid)
    else if (validation?.status === 'ambiguous') setStatus(validation.message ?? copy.validationAmbiguous)
    else if (next.pendingClarification === 'income-discrepancy') setStatus(copy.incomeMismatch)
    else {
      setTextDraft('')
      setAnswerFeedback('')
      setStatus(copy.statusAnswerSaved)
    }
  }

  function correctPreviousAnswer() {
    const currentQuestionId = session.currentQuestionId
    const currentIndex = session.template.fields.findIndex((field) => field.id === currentQuestionId)
    const previous = session.template.fields.slice(0, currentIndex).reverse().find((field) =>
      isFieldApplicable(field, session.fieldStates) && session.fieldStates[field.id]?.answered,
    )
    if (!previous) return
    turnRef.current++
    clearRecognitionTimeout()
    recognition.cancel()
    stopQuestionPlayback()
    setListening(false)
    setTextDraft(session.fieldStates[previous.id]?.value ?? '')
    const next = applySession((current) => selectSessionQuestion(current, previous.id))
    if (activeRef.current && modeRef.current === 'voice' && next.phase === 'collecting') queueQuestionPlayback()
  }

  function endSession() {
    turnRef.current++
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    const synthesisError = stopQuestionPlayback()
    setListening(false)
    setActive(false)
    applySession(endApplicationConversation)
    setStatus(recognitionError || synthesisError ? copy.statusRecognitionError : copy.statusEnded)
  }

  function resetSession() {
    turnRef.current++
    clearRecognitionTimeout()
    clearTransitionTimeout()
    recognition.cancel()
    stopQuestionPlayback()
    setListening(false)
    setRecognitionPreparing(false)
    setTextDraft('')
    setMode('text')
    setActive(false)
    setHasStarted(false)
    setPlaybackFailed(false)
    voiceIntroductionRef.current = false
    setManualAnswer(false)
    applySession(resetApplicationSession)
    setAnswerFeedback('')
    setSpeechDiagnosticEvents([])
    onConfirmationChange?.(null)
    setFlow('entry')
    setMetrics({
      acceptedOcrFields: 0,
      ocrCompletedFieldIds: [],
      questionsAvoided: 0,
      errorsOrConflictsDetected: 0,
      startedAt: performance.now(),
      completionSeconds: null,
    })
    setStatus(sessionCopy[sessionRef.current.conversationLanguage].statusReady)
    onReset?.()
  }

  function confirmSample() {
    const next = applySession(confirmApplication)
    onConfirmationChange?.(next.finalConfirmation)
    setMetrics((current) => ({
      ...current,
      completionSeconds: Math.max(0, (performance.now() - current.startedAt) / 1000),
    }))
    setActive(false)
    setStatus(copy.confirmedTitle)
  }

  function readReviewAloud() {
    stopQuestionPlayback()
    const lines = session.template.fields
      .filter((field) => isFieldApplicable(field, session.fieldStates) || (field.classification === 'calculated' && session.fieldStates[field.id]?.value !== null))
      .map((field) => `${localizedText(field.label, session.conversationLanguage)}: ${session.fieldStates[field.id]?.value || copy.missingValue}`)
    if (!capabilities.supported) {
      setStatus(copy.statusUnsupportedSynthesis)
      return
    }
    const result = synthesis.speak(lines.join('. '), session.conversationLanguage, {
      onVoiceDetected: () => setStatus(copy.statusVoiceDetected),
      onStart: () => setStatus(copy.statusSpeaking),
      onRetry: () => setStatus(copy.statusPlaybackRetrying),
      onEnd: () => setStatus(copy.statusPlaybackComplete),
      onError: (error) => setStatus(error === 'voice-unavailable'
        ? copy.statusNoVoice
        : error === 'playback-timeout'
          ? copy.statusPlaybackTimeout
          : copy.statusPlaybackError),
    })
    if (result.status === 'unsupported') setStatus(copy.statusUnsupportedSynthesis)
    else if (result.status === 'error') setStatus(copy.statusPlaybackError)
    else if (result.status === 'pending') setStatus(copy.statusVoiceWaiting)
  }

  const currentField = session.template.fields.find((field) => field.id === session.currentQuestionId)
  const previousAnswerExists = currentField && session.template.fields
    .slice(0, session.template.fields.indexOf(currentField))
    .some((field) => isFieldApplicable(field, session.fieldStates) && session.fieldStates[field.id]?.answered)
  const selectedVoiceEvent = [...speechDiagnosticEvents].reverse().find((event) =>
    event.event === 'voice-selected' || event.event === 'language-fallback',
  )
  const selectedVoiceDescription = selectedVoiceEvent?.event === 'voice-selected'
    ? `${selectedVoiceEvent.voiceName ?? 'Voice'} (${selectedVoiceEvent.voiceLanguage ?? selectedVoiceEvent.language})`
    : selectedVoiceEvent?.event === 'language-fallback'
      ? `Native browser selection via ${selectedVoiceEvent.language}`
      : copy.speechNoSelectedVoice
  const reviewFields = session.template.fields.filter((field) =>
    isFieldApplicable(field, session.fieldStates) || (field.classification === 'calculated' && session.fieldStates[field.id]?.value != null),
  )
  const groupedReviewFields = reviewGroups?.length
    ? reviewGroups.map((group) => ({
      ...group,
      fields: reviewFields.filter((field) => group.fieldIds.includes(field.id)),
    })).filter((group) => group.fields.length > 0)
    : [{ id: 'all', label: {}, fieldIds: [], fields: reviewFields }]

  function reopenReview() {
    applySession(reopenApplicationReview)
    onConfirmationChange?.(null)
  }

  if (flow === 'entry') {
    return (
      <div ref={stageRef} className={`page-container simple-page public-application-entry${citizenJourney ? ' citizen-entry' : ''}`}>
        {citizenJourney && <p>{session.conversationLanguage === 'te-IN' ? 'దశ 2: ప్రారంభ విధానం' : 'Step 2: Choose how to begin'}</p>}
        {!citizenJourney && <p className="section-kicker">{visibleWorkflowLabel}</p>}
        <h1>{copy.startOptionsTitle}</h1>
        <p>{visibleWorkflowIntro}</p>
        <StatusMessage>{visibleWorkflowNotice}</StatusMessage>
        <div className="public-entry-options" role="group" aria-label={copy.startOptionsTitle}>
          <button type="button" className="button button-primary" onClick={openDocumentFlow}>{citizenJourney ? (session.conversationLanguage === 'te-IN' ? 'సహాయక పత్రాన్ని స్కాన్ చేయండి' : 'Scan supporting document') : copy.scanDocumentOption}</button>
          <button type="button" className="button button-secondary" onClick={startConversation}>{copy.voiceOption}</button>
          <button type="button" className="button button-secondary" onClick={startTextAnswers}>{copy.textOption}</button>
        </div>
      </div>
    )
  }

  if (flow === 'document') {
    return (
      <div ref={stageRef} className="page-container citizen-document-stage">
        {citizenJourney && <p>{session.conversationLanguage === 'te-IN' ? 'దశ 3: పత్రాన్ని స్కాన్ చేసి సమీక్షించండి' : 'Step 3: Scan and review the document'}</p>}
        {citizenJourney && <button type="button" className="button button-quiet" onClick={returnToOptions}>{session.conversationLanguage === 'te-IN' ? 'ప్రారంభ ఎంపికలకు తిరిగి వెళ్లండి' : 'Back to start options'}</button>}
        <p>{copy.resetPrivacyNotice}</p>
        <button type="button" className="button button-quiet" onClick={resetSession}>{copy.resetSession}</button>
        <DocumentCapture
          key={session.sessionId}
          language={session.conversationLanguage}
          template={session.template}
          sessionId={session.sessionId}
          getCurrentSessionId={() => sessionRef.current.sessionId}
          fieldStates={session.fieldStates}
          documentAssociation={documentAssociation}
          onAccept={acceptReviewedDocumentValues}
          onContinueWithoutDocument={continueWithoutDocument}
          onContinueByVoice={citizenJourney ? startConversation : undefined}
        />
      </div>
    )
  }

  return (
    <div ref={stageRef} className={`page-container experience-layout conversation-layout${citizenJourney ? ' citizen-conversation' : ''}`}>
      {!citizenJourney && <aside className="experience-aside">
        <p>{visibleWorkflowLabel}</p>
        <h2>{session.template.title[session.conversationLanguage]}</h2>
        <p>{visibleWorkflowNotice}</p>
        <p><strong>{copy.documentLanguage}:</strong> {languageNames[session.documentLanguage]}</p>
        <small>{visibleDocumentLanguageNote}</small>
      </aside>}
      <section className="question-panel conversation-panel" aria-labelledby="conversation-title">
        <header ref={conversationHeaderRef} className="conversation-heading">
          {citizenJourney && <p>{session.conversationLanguage === 'te-IN'
            ? session.phase === 'review' || session.phase === 'confirmed' ? 'దశ 4: సమాధానాలను సమీక్షించండి' : 'దశ 3: ప్రశ్నలకు సమాధానాలు'
            : session.phase === 'review' || session.phase === 'confirmed' ? 'Step 4: Review answers' : 'Step 3: Answer questions'}</p>}
          {!citizenJourney && <p className="section-kicker">{visibleWorkflowLabel}</p>}
          <h1 id="conversation-title">{session.phase === 'review' ? copy.reviewTitle : session.phase === 'confirmed' ? copy.confirmedTitle : localizedText(session.template.title, session.conversationLanguage)}</h1>
          {(!citizenJourney || session.phase !== 'collecting') && <p><strong>{copy.documentLanguage}:</strong> {languageNames[session.documentLanguage]}. {visibleDocumentLanguageNote}</p>}
          {session.phase === 'review' && <p>{copy.reviewIntro}</p>}
          {session.phase === 'review' && reviewNotice && <StatusMessage>{localizedText(reviewNotice, session.conversationLanguage)}</StatusMessage>}
          {answerFeedback && <StatusMessage>{answerFeedback}</StatusMessage>}
        </header>

        <div className="conversation-progress" aria-label={`${copy.progress}: ${session.progress.completed} / ${session.progress.total}`}>
          <div className="progress-copy"><span>{copy.progress}</span><strong>{session.progress.completed} / {session.progress.total}</strong></div>
          <progress aria-label={copy.progress} max={Math.max(session.progress.total, 1)} value={session.progress.completed} />
        </div>
        <div className="conversation-journey-actions">
        <button type="button" className="button button-quiet" onClick={resetSession}>{copy.resetSession}</button>
        {citizenJourney && session.phase !== 'confirmed' && <button type="button" className="button button-quiet" onClick={returnToOptions}>{session.conversationLanguage === 'te-IN' ? 'ప్రారంభ ఎంపికలకు తిరిగి వెళ్లండి' : 'Back to start options'}</button>}
        <button type="button" className="button button-secondary" onClick={openDocumentFlow}>{copy.scanAnotherDocument}</button>
        </div>

        {session.phase === 'confirmed' ? (
          <>
            <StatusMessage kind="success">{copy.confirmedNotice}</StatusMessage>
            {groupedReviewFields.map((group) => (
              <section className="application-review-group" key={group.id}>
                {reviewGroups?.length && <h2>{localizedText(group.label, session.conversationLanguage)}</h2>}
                <dl className="answer-review">{group.fields.map((field) => (
                  <div key={field.id}>
                    <dt>{localizedText(field.label, session.conversationLanguage)}</dt>
                    <dd lang={session.conversationLanguage}>{session.finalConfirmation?.answers[field.id]
                      ? formatAnswerValue(session.finalConfirmation.answers[field.id]!, field, session)
                      : copy.missingValue}</dd>
                    <dd>{sourceLabel(session.fieldStates[field.id]?.provenance ?? null, session.conversationLanguage)}</dd>
                    {session.fieldStates[field.id]?.acceptedCandidate?.evidence && (
                      <dd>
                        {copy.documentEvidenceSource}: {session.fieldStates[field.id]?.acceptedCandidate?.evidence?.sourceDocumentId}
                        <br />{copy.originalOcrValue}: {session.fieldStates[field.id]?.acceptedCandidate?.evidence?.originalValue}
                      </dd>
                    )}
                  </div>
                ))}</dl>
              </section>
            ))}
            {!citizenJourney && <section className="session-metrics" aria-labelledby="session-metrics-title">
              <h2 id="session-metrics-title">{copy.metricsTitle}</h2>
              <dl>
                <div><dt>{copy.metricsApplicable}</dt><dd>{session.progress.total}</dd></div>
                <div><dt>{copy.metricsAnswered}</dt><dd>{Object.values(session.fieldStates).filter((state) => state.answered && !state.skipped && state.provenance !== 'calculated').length}</dd></div>
                <div><dt>{copy.metricsCalculated}</dt><dd>{Object.values(session.fieldStates).filter((state) => state.value !== null && state.provenance === 'calculated').length}</dd></div>
                <div><dt>{copy.metricsOcrAccepted}</dt><dd>{metrics.acceptedOcrFields}</dd></div>
                <div><dt>{copy.metricsAvoided}</dt><dd>{metrics.questionsAvoided}</dd></div>
                <div><dt>{copy.metricsIssues}</dt><dd>{metrics.errorsOrConflictsDetected}</dd></div>
                <div><dt>{copy.metricsDuration}</dt><dd>{metrics.completionSeconds?.toFixed(1) ?? '—'}</dd></div>
              </dl>
            </section>}
            <button type="button" className="button button-secondary" onClick={reopenReview}>{copy.editAnswer}</button>
          </>
        ) : session.phase === 'review' ? (
          <>
            {session.incomeReconciliation?.matchesDeclared === false && <StatusMessage kind="error">{copy.incomeMismatch}</StatusMessage>}
            <div className="conversation-review">
              {groupedReviewFields.map((group) => (
                <section className="application-review-group" key={group.id}>
                  {reviewGroups?.length && <h2>{localizedText(group.label, session.conversationLanguage)}</h2>}
                  {group.fields.map((field) => {
                const state = session.fieldStates[field.id]
                const inputId = `review-${field.id}`
                const validationId = `${inputId}-validation`
                const invalid = state.validation.status === 'invalid' || state.validation.status === 'ambiguous'
                return (
                  <div className="conversation-review-field" key={field.id}>
                    <label htmlFor={inputId}>{localizedText(field.label, session.conversationLanguage)}</label>
                    {field.choices ? (
                      <select id={inputId} value={state.value ?? ''} disabled={field.classification === 'calculated' || field.type === 'calculated'} aria-invalid={invalid} aria-describedby={`${inputId}-help${invalid ? ` ${validationId}` : ''}`} onChange={(event) => applySession((current) => updateSessionField(current, field.id, event.target.value))}>
                        <option value="">{copy.missingValue}</option>
                        {field.choices.map((choice) => <option key={choice} value={choice}>{field.choiceLabels?.[choice]?.[session.conversationLanguage] ?? choice}</option>)}
                      </select>
                    ) : (
                      <input
                        id={inputId}
                        type={field.type === 'date' ? 'date' : 'text'}
                        value={state.value ?? ''}
                        inputMode={field.type === 'number' || field.type === 'currency' ? 'numeric' : 'text'}
                        readOnly={field.classification === 'calculated' || field.type === 'calculated'}
                        aria-readonly={field.classification === 'calculated' || field.type === 'calculated'}
                        aria-invalid={invalid}
                        aria-describedby={`${inputId}-help${invalid ? ` ${validationId}` : ''}`}
                        onChange={(event) => applySession((current) => updateSessionField(current, field.id, event.target.value))}
                      />
                    )}
                    <small id={`${inputId}-help`} lang={session.conversationLanguage}>{localizedText(field.help, session.conversationLanguage)}</small>
                    <small>{sourceLabel(state.provenance, session.conversationLanguage)}</small>
                    {state.acceptedCandidate?.evidence && (
                      <small>{copy.documentEvidenceSource}: {state.acceptedCandidate.evidence.sourceDocumentId}; {copy.originalOcrValue}: {state.acceptedCandidate.evidence.originalValue}</small>
                    )}
                    {invalid && <small id={validationId} role="alert">{state.validation.status === 'ambiguous' ? copy.validationAmbiguous : copy.validationInvalid}</small>}
                  </div>
                )
                  })}
                </section>
              ))}
            </div>
            {session.missingFieldIds.length > 0 && <StatusMessage kind="error">{copy.requiredFields}</StatusMessage>}
            {session.invalidFieldIds.length > 0 && <StatusMessage kind="error">{copy.invalidFields}</StatusMessage>}
            {session.ambiguousFieldIds.length > 0 && <StatusMessage kind="error">{copy.ambiguousFields}</StatusMessage>}
            {session.incomeReconciliation?.calculatedTotal !== null && session.incomeReconciliation?.calculatedTotal !== undefined && (
              <StatusMessage>{copy.incomeTotal}: {session.incomeReconciliation.calculatedTotal}; {copy.declaredIncome}: {session.draftAnswers[session.template.incomeReconciliation?.declaredFieldId ?? ''] ?? copy.missingValue}</StatusMessage>
            )}
            {session.incomeReconciliation?.matchesDeclared === false && <StatusMessage kind="error">{copy.mismatchBlocksConfirmation}</StatusMessage>}
            {session.incomeWordsConsistency?.status !== 'ready' && session.template.incomeWordsConsistency && (
              <StatusMessage kind="error">{copy.incomeWordsUnresolved}</StatusMessage>
            )}
            {session.incomeWordsConsistency?.matchesAmount === false && <StatusMessage kind="error">{copy.incomeWordsMismatch}</StatusMessage>}
            <button type="button" className="button button-secondary" onClick={readReviewAloud}>{copy.readReview}</button>
            <button type="button" className="button button-primary" disabled={!isApplicationConfirmable(session)} onClick={confirmSample}>{visibleConfirmLabel}</button>
          </>
        ) : (
          <>
            {currentField ? (
              <div ref={questionRef} className="current-question" aria-current="step">
                {!citizenJourney && <p className="section-kicker">{visibleWorkflowLabel}</p>}
                {citizenJourney && mode === 'voice' && <p className="citizen-voice-guide">{session.conversationLanguage === 'te-IN' ? 'తెలుగులో సమాధానం చెప్పండి. చివరలో వివరాలను సరిచూసుకోవచ్చు.' : 'Answer in English. You can review your answers at the end.'}</p>}
                <h2 lang={session.conversationLanguage}>{localizedText(currentField.question, session.conversationLanguage)}</h2>
                {(!citizenJourney || (mode === 'voice' && !playbackFailed && !currentField.choices && localizedText(currentField.help, session.conversationLanguage))) && <p lang={session.conversationLanguage}>{localizedText(currentField.help, session.conversationLanguage)}</p>}
                {citizenJourney && mode === 'voice' && <div className="citizen-mic-indicator" role="status" aria-live="polite" data-listening={active && listening && questionPlaybackPhase === 'idle'}>
                  <span className="citizen-mic-dot" aria-hidden="true" />
                  {active && listening && questionPlaybackPhase === 'idle'
                    ? session.conversationLanguage === 'te-IN' ? 'మైక్ ఆన్‌లో ఉంది — మాట్లాడండి' : 'Mic on — speak now'
                    : session.conversationLanguage === 'te-IN' ? 'మైక్ ఆఫ్‌లో ఉంది — వేచి ఉండండి' : 'Mic off — wait'}
                </div>}
                <div className="conversation-controls">
                  {!active && <button type="button" className="button button-primary" onClick={startConversation}>{copy.startConversation}</button>}
                  {active && <button type="button" className="button button-secondary" onClick={pauseConversation}>{copy.pause}</button>}
                  {!active && hasStarted && <button type="button" className="button button-secondary" onClick={resumeConversation}>{copy.resume}</button>}
                  <button type="button" className="button button-secondary" disabled={!active || mode !== 'voice' || questionPlaybackPhase !== 'idle'} onClick={repeatQuestion}>{copy.repeatQuestion}</button>
                  {previousAnswerExists && <button type="button" className="button button-secondary" onClick={correctPreviousAnswer}>{copy.correctPrevious}</button>}
                  {(!citizenJourney || mode !== 'text') && <button type="button" className="button button-secondary" onClick={switchToText}>{citizenJourney && active && mode === 'voice' ? copy.typeThisAnswer : copy.switchToText}</button>}
                  {active && mode === 'voice' && <button type="button" className="button button-secondary" disabled={listening || recognitionPreparing || questionPlaybackPhase !== 'idle'} onClick={tapToSpeak}>{copy.tapToSpeak}</button>}
                  {mode === 'text' && active && <button type="button" className="button button-secondary" onClick={switchToVoice}>{copy.switchToVoice}</button>}
                  {(currentField.required === 'optional' || currentField.skippable === 'yes') && <button type="button" className="button button-secondary" onClick={skipQuestion}>{copy.skipOptional}</button>}
                  <button type="button" className="button button-quiet" onClick={endSession}>{copy.endSession}</button>
                </div>
                {citizenJourney && mode === 'voice' && !manualAnswer && (currentField.documentField === 'pinCode' || currentField.documentField === 'rationCardNumber') && textDraft && <p aria-live="polite">{copy.heard}: <bdi>{textDraft}</bdi></p>}
                {!citizenJourney && <p>{copy.startHint}</p>}
                <p className="conversation-status" role="status" aria-live="polite">{status}</p>
                {(!citizenJourney || !recognition.isAvailable()) && <p>{recognition.isAvailable() ? copy.recognitionAvailable : copy.statusUnsupportedRecognition}</p>}
                {currentField.documentField === 'pinCode' && (!citizenJourney || mode === 'voice') && (
                  <label className="pin-recognition-option" lang={session.conversationLanguage}>
                    <input
                      type="checkbox"
                      checked={pinEnglishRecognition}
                      onChange={(event) => setPinEnglishRecognition(event.currentTarget.checked)}
                    />
                    {copy.pinEnglishRecognition}
                  </label>
                )}
                {citizenJourney && mode === 'voice' && (currentField.documentField === 'pinCode' || currentField.documentField === 'rationCardNumber') && <p>{session.conversationLanguage === 'te-IN' ? 'ఒకే అంకె వరుసగా వస్తే “మూడు సున్నాలు” లేదా “మూడు ఐదులు” అని చెప్పవచ్చు. నంబరును భాగాలుగా కూడా చెప్పవచ్చు.' : 'For repeated digits, say “three zeros” or “three fives”. You can also say the number in groups.'}</p>}
                {!capabilities.supported && <p>{copy.statusUnsupportedSynthesis}</p>}
                {!citizenJourney && capabilities.matchingVoice && <p>{languageNames[session.conversationLanguage]} · {capabilities.voiceName}</p>}
                <details className="speech-diagnostics">
                  <summary>{copy.speechDiagnostics}</summary>
                  <div className="speech-diagnostics-content">
                    <p><strong>{copy.speechVoiceCount}:</strong> {capabilities.voiceCount}</p>
                    <p><strong>{copy.speechVoiceLanguages}:</strong> {capabilities.availableLanguages.join(', ') || copy.speechNoVoiceLanguages}</p>
                    <p><strong>{copy.speechSelectedVoice}:</strong> {selectedVoiceDescription}</p>
                    <p>{copy.speechDiagnosticPrivacy}</p>
                    <h3>{copy.speechDiagnosticEvents}</h3>
                    {speechDiagnosticEvents.length
                      ? <ol aria-label={copy.speechDiagnosticEvents}>{speechDiagnosticEvents.map((event, index) => (
                        <li key={`${event.timestamp}-${index}`}>{formatSpeechDiagnostic(event)}</li>
                      ))}</ol>
                      : <p>{copy.speechNoDiagnosticEvents}</p>}
                  </div>
                </details>
                {session.pendingClarification === 'income-discrepancy' && <StatusMessage kind="error">{copy.incomeMismatch}</StatusMessage>}
                {session.pendingClarification && session.pendingClarification !== 'income-discrepancy' && <StatusMessage kind="error">{session.fieldStates[session.pendingClarification]?.validation.status === 'ambiguous' ? copy.validationAmbiguous : copy.validationInvalid}</StatusMessage>}
                {(mode === 'text' || manualAnswer || playbackFailed || (citizenJourney && Boolean(currentField.choices?.length))) && (
                  <form className="conversation-text-form" onSubmit={(event) => { event.preventDefault(); submitTextAnswer() }}>
                    {currentField.choices ? (
                      <fieldset className="conversation-choice-fieldset" lang={session.conversationLanguage} aria-describedby="conversation-answer-help">
                        <legend className="answer-label">{copy.answerLabel}</legend>
                        <div className="conversation-choice-grid">
                          {currentField.choices.map((choice) => (
                            <label className="conversation-choice" key={choice}>
                              <input
                                type="radio"
                                name="conversation-answer"
                                value={choice}
                                checked={textDraft === choice}
                                onChange={() => {
                                  if (citizenJourney && mode === 'voice') {
                                    // A tap takes precedence over a late recognition result.
                                    turnRef.current++
                                    clearRecognitionTimeout()
                                    recognition.cancel()
                                    stopQuestionPlayback()
                                    setListening(false)
                                    setStatus(copy.statusReady)
                                  }
                                  setTextDraft(choice)
                                }}
                              />
                              <span>{currentField.choiceLabels?.[choice]?.[session.conversationLanguage] ?? choice}</span>
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    ) : (
                      <>
                        <label className="answer-label" htmlFor="conversation-answer">{copy.answerLabel}</label>
                        {currentField.documentField === 'pinCode' ? (
                          <input
                            id="conversation-answer"
                            className="conversation-pin-input"
                            type="text"
                            lang={session.conversationLanguage}
                            inputMode="numeric"
                            autoComplete="off"
                            value={textDraft}
                            onChange={(event) => setTextDraft(event.target.value)}
                            aria-describedby="conversation-answer-help"
                          />
                        ) : (
                          <textarea
                            id="conversation-answer"
                            lang={session.conversationLanguage}
                            inputMode={currentField.type === 'number' || currentField.type === 'currency' ? 'numeric' : 'text'}
                            value={textDraft}
                            onChange={(event) => setTextDraft(event.target.value)}
                            aria-describedby="conversation-answer-help"
                          />
                        )}
                      </>
                    )}
                    <small id="conversation-answer-help" lang={session.conversationLanguage}>
                      {localizedText(currentField.help, session.conversationLanguage)}
                      {currentField.documentField === 'pinCode' && <> {copy.pinNumericHelp}</>}
                      {citizenJourney && (mode === 'text' || manualAnswer || playbackFailed) && currentField.type === 'date' && <> {session.conversationLanguage === 'te-IN' ? 'రోజు-నెల-సంవత్సరం (DD-MM-YYYY)' : 'Day-month-year (DD-MM-YYYY)'}</>}
                    </small>
                    <button className="button button-primary" type="submit" disabled={!textDraft.trim()}>{copy.submitResponse}</button>
                  </form>
                )}
              </div>
            ) : <StatusMessage>{copy.statusReady}</StatusMessage>}
          </>
        )}
      </section>
    </div>
  )
}
