import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { StatusMessage } from './ExperienceComponents'
import {
  confirmApplication,
  createApplicationSession,
  endApplicationConversation,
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
import { sessionCopy } from '../engine/session-copy'
import type { ConversationSession } from '../engine/session-types'
import { BrowserRecognitionAdapter, BrowserSynthesisAdapter } from '../speech/browser-speech'
import { fictionalDemoTemplate } from '../templates/demo'

const languageNames: Record<InterfaceLanguage, string> = {
  'en-US': 'English',
  'te-IN': 'తెలుగు',
  'hi-IN': 'हिन्दी',
}

function sourceLabel(source: ConversationSession['provenance'][string], language: InterfaceLanguage): string {
  if (source === 'voice') return sessionCopy[language].sourceVoice
  if (source === 'manual-text') return sessionCopy[language].sourceText
  if (source === 'ocr') return sessionCopy[language].sourceOcr
  if (source === 'calculated') return sessionCopy[language].sourceCalculated
  return sessionCopy[language].sourceNone
}

export function ConversationalApplication({ conversationLanguage, registerLanguageUpdater }: {
  conversationLanguage: InterfaceLanguage
  registerLanguageUpdater: (updater: ((language: InterfaceLanguage) => void) | null) => void
}) {
  const [session, setSession] = useState(() => createApplicationSession(fictionalDemoTemplate, conversationLanguage))
  const [mode, setMode] = useState<'voice' | 'text'>('text')
  const [active, setActive] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [listening, setListening] = useState(false)
  const [textDraft, setTextDraft] = useState('')
  const [status, setStatus] = useState(sessionCopy[conversationLanguage].statusReady)
  const [voiceVersion, setVoiceVersion] = useState(0)
  const [voiceRequest, setVoiceRequest] = useState(0)
  const recognition = useMemo(() => new BrowserRecognitionAdapter(), [])
  const synthesis = useMemo(() => new BrowserSynthesisAdapter(), [])
  const sessionRef = useRef(session)
  const activeRef = useRef(active)
  const modeRef = useRef(mode)
  const turnRef = useRef(0)
  const recognitionTimeoutRef = useRef<number | null>(null)

  const copy = sessionCopy[session.conversationLanguage]
  const capabilities = synthesis.capabilities(session.conversationLanguage)

  const applySession = (update: (current: ConversationSession) => ConversationSession) => {
    const next = update(sessionRef.current)
    sessionRef.current = next
    setSession(next)
    return next
  }

  const clearRecognitionTimeout = () => {
    if (recognitionTimeoutRef.current !== null) window.clearTimeout(recognitionTimeoutRef.current)
    recognitionTimeoutRef.current = null
  }

  useEffect(() => { sessionRef.current = session }, [session])
  useEffect(() => { activeRef.current = active }, [active])
  useEffect(() => { modeRef.current = mode }, [mode])

  const updateConversationLanguage = useCallback((language: InterfaceLanguage) => {
    if (sessionRef.current.conversationLanguage === language) return
    const recognitionError = recognition.cancel()
    const synthesisError = synthesis.stop()
    if (recognitionTimeoutRef.current !== null) window.clearTimeout(recognitionTimeoutRef.current)
    recognitionTimeoutRef.current = null
    turnRef.current++
    setListening(false)
    const next = switchConversationLanguage(sessionRef.current, language)
    sessionRef.current = next
    setSession(next)
    setStatus(recognitionError || synthesisError
      ? sessionCopy[language].statusRecognitionError
      : sessionCopy[language].statusReady)
    if (activeRef.current && modeRef.current === 'voice' && next.phase === 'collecting') {
      setVoiceRequest((current) => current + 1)
    }
  }, [recognition, synthesis])

  useEffect(() => {
    registerLanguageUpdater(updateConversationLanguage)
    return () => registerLanguageUpdater(null)
  }, [registerLanguageUpdater, updateConversationLanguage])

  const startRecognition = useCallback((questionId: string, language: InterfaceLanguage, turn: number) => {
    const result = recognition.start(language, {
      onResult: (event) => {
        if (turnRef.current !== turn || sessionRef.current.currentQuestionId !== questionId) return
        setTextDraft(event.transcript)
        if (!event.isFinal) {
          setStatus(sessionCopy[language].statusListening)
          return
        }
        const answer = event.transcript.trim()
        if (!answer) {
          setStatus(sessionCopy[language].statusEmpty)
          return
        }
        clearRecognitionTimeout()
        recognition.cancel()
        setListening(false)
        setTextDraft('')
        setStatus(sessionCopy[language].statusProcessing)
        const next = submitSessionAnswer(sessionRef.current, answer, 'voice')
        sessionRef.current = next
        setSession(next)
        if (next.phase !== 'collecting') setActive(false)
        if (next.pendingClarification === 'income-discrepancy') setStatus(sessionCopy[language].incomeMismatch)
        else if (next.fieldStates[questionId]?.validation.status === 'invalid') setStatus(sessionCopy[language].validationInvalid)
        else if (next.fieldStates[questionId]?.validation.status === 'ambiguous') setStatus(sessionCopy[language].validationAmbiguous)
        else setStatus(sessionCopy[language].statusAnswerSaved)
        if (next.phase === 'collecting' && next.currentQuestionId === questionId && activeRef.current && modeRef.current === 'voice') {
          setVoiceRequest((current) => current + 1)
        }
      },
      onError: (error) => {
        if (turnRef.current !== turn) return
        clearRecognitionTimeout()
        setListening(false)
        setMode('text')
        setStatus(error === 'not-allowed' || error === 'service-not-allowed'
          ? sessionCopy[language].statusPermissionDenied
          : sessionCopy[language].statusRecognitionError)
      },
      onEnd: () => {
        if (turnRef.current !== turn) return
        clearRecognitionTimeout()
        setListening(false)
        if (sessionRef.current.currentQuestionId === questionId && sessionRef.current.phase === 'collecting') {
          setStatus(sessionCopy[language].statusNoFinalResult)
        }
      },
    })
    if (result.status === 'unsupported') {
      setListening(false)
      setMode('text')
      setStatus(sessionCopy[language].statusUnsupportedRecognition)
      return
    }
    if (result.status === 'error') {
      setListening(false)
      setMode('text')
      setStatus(`${sessionCopy[language].statusRecognitionError} ${result.message}`)
      return
    }
    setListening(true)
    setStatus(sessionCopy[language].statusListening)
    clearRecognitionTimeout()
    recognitionTimeoutRef.current = window.setTimeout(() => {
      if (turnRef.current !== turn) return
      const error = recognition.stop()
      if (error) {
        setListening(false)
        setMode('text')
        setStatus(sessionCopy[language].statusRecognitionError)
      }
    }, 20000)
  }, [recognition])

  useEffect(() => {
    const synth = window.speechSynthesis
    const onVoicesChanged = () => setVoiceVersion((current) => current + 1)
    synth?.addEventListener('voiceschanged', onVoicesChanged)
    return () => synth?.removeEventListener('voiceschanged', onVoicesChanged)
  }, [])
  useEffect(() => () => {
    recognition.dispose()
    synthesis.dispose()
  }, [recognition, synthesis])
  void voiceVersion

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
    const synthesisError = synthesis.stop()
    if (recognitionError || synthesisError) {
      // Announce adapter failures while synchronizing the active browser speech turn.
      setStatus(sessionCopy[language].statusPlaybackError)
      return
    }
    setStatus(sessionCopy[language].statusSpeaking)
    const spoken = synthesis.speak(localizedText(field.question, language), language, {
      onEnd: () => {
        if (turnRef.current !== turn || !activeRef.current || modeRef.current !== 'voice') return
        if (sessionRef.current.currentQuestionId !== questionId) return
        startRecognition(questionId, language, turn)
      },
      onError: () => {
        if (turnRef.current === turn) setStatus(sessionCopy[language].statusPlaybackError)
      },
    })
    if (spoken.status === 'unsupported') setStatus(sessionCopy[language].statusUnsupportedSynthesis)
    else if (spoken.status === 'voice-unavailable') setStatus(sessionCopy[language].statusNoVoice)
    else if (spoken.status === 'error') setStatus(sessionCopy[language].statusPlaybackError)

    return () => {
      clearRecognitionTimeout()
      recognition.cancel()
      synthesis.stop()
    }
  }, [active, mode, session.phase, session.currentQuestionId, session.conversationLanguage, voiceRequest, recognition, synthesis, startRecognition, session.template])

  function startConversation() {
    setMode('voice')
    setActive(true)
    setHasStarted(true)
    setStatus(copy.statusSpeaking)
    setVoiceRequest((current) => current + 1)
  }

  function tapToSpeak() {
    const questionId = sessionRef.current.currentQuestionId
    if (!questionId || !activeRef.current || modeRef.current !== 'voice') return
    const language = sessionRef.current.conversationLanguage
    const recognitionError = recognition.cancel()
    const synthesisError = synthesis.stop()
    if (recognitionError || synthesisError) {
      setStatus(sessionCopy[language].statusRecognitionError)
      return
    }
    const turn = ++turnRef.current
    startRecognition(questionId, language, turn)
  }

  function pauseConversation() {
    turnRef.current++
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    const synthesisError = synthesis.stop()
    setListening(false)
    setActive(false)
    setStatus(recognitionError || synthesisError ? copy.statusRecognitionError : copy.statusPaused)
  }

  function resumeConversation() {
    setActive(true)
    if (mode === 'voice') setVoiceRequest((current) => current + 1)
    else setStatus(copy.statusReady)
  }

  function repeatQuestion() {
    setListening(false)
    setVoiceRequest((current) => current + 1)
  }

  function skipQuestion() {
    turnRef.current++
    clearRecognitionTimeout()
    recognition.cancel()
    synthesis.stop()
    setListening(false)
    applySession(skipCurrentQuestion)
  }

  function switchToText() {
    turnRef.current++
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    const synthesisError = synthesis.stop()
    setListening(false)
    setMode('text')
    setStatus(recognitionError || synthesisError ? copy.statusRecognitionError : copy.statusReady)
  }

  function switchToVoice() {
    setMode('voice')
    setActive(true)
    setHasStarted(true)
    setVoiceRequest((current) => current + 1)
  }

  function submitTextAnswer() {
    const questionId = sessionRef.current.currentQuestionId
    if (!questionId || !textDraft.trim()) return
    const next = submitSessionAnswer(sessionRef.current, textDraft, 'manual-text')
    sessionRef.current = next
    setSession(next)
    if (next.phase !== 'collecting') setActive(false)
    if (next.fieldStates[questionId]?.validation.status === 'invalid') setStatus(copy.validationInvalid)
    else if (next.fieldStates[questionId]?.validation.status === 'ambiguous') setStatus(copy.validationAmbiguous)
    else if (next.pendingClarification === 'income-discrepancy') setStatus(copy.incomeMismatch)
    else {
      setTextDraft('')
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
    synthesis.stop()
    setListening(false)
    setTextDraft(session.fieldStates[previous.id]?.value ?? '')
    applySession((current) => selectSessionQuestion(current, previous.id))
  }

  function endSession() {
    turnRef.current++
    clearRecognitionTimeout()
    const recognitionError = recognition.cancel()
    const synthesisError = synthesis.stop()
    setListening(false)
    setActive(false)
    applySession(endApplicationConversation)
    setStatus(recognitionError || synthesisError ? copy.statusRecognitionError : copy.statusEnded)
  }

  function resetSession() {
    turnRef.current++
    clearRecognitionTimeout()
    recognition.cancel()
    synthesis.stop()
    setListening(false)
    setTextDraft('')
    setMode('text')
    setActive(false)
    setHasStarted(false)
    applySession(resetApplicationSession)
    setStatus(sessionCopy[sessionRef.current.conversationLanguage].statusReady)
  }

  function confirmSample() {
    applySession(confirmApplication)
    setActive(false)
    setStatus(copy.confirmedTitle)
  }

  function readReviewAloud() {
    const lines = session.template.fields
      .filter((field) => isFieldApplicable(field, session.fieldStates) || (field.classification === 'calculated' && session.fieldStates[field.id]?.value !== null))
      .map((field) => `${localizedText(field.label, session.conversationLanguage)}: ${session.fieldStates[field.id]?.value || copy.missingValue}`)
    if (!capabilities.supported || !capabilities.matchingVoice) {
      setStatus(copy.statusNoVoice)
      return
    }
    const result = synthesis.speak(lines.join('. '), session.conversationLanguage, {
      onEnd: () => setStatus(copy.statusReady),
      onError: () => setStatus(copy.statusPlaybackError),
    })
    if (result.status === 'error' || result.status === 'unsupported') setStatus(copy.statusPlaybackError)
    else if (result.status === 'voice-unavailable') setStatus(copy.statusNoVoice)
    else setStatus(copy.statusSpeaking)
  }

  const currentField = session.template.fields.find((field) => field.id === session.currentQuestionId)
  const previousAnswerExists = currentField && session.template.fields
    .slice(0, session.template.fields.indexOf(currentField))
    .some((field) => isFieldApplicable(field, session.fieldStates) && session.fieldStates[field.id]?.answered)
  const reviewFields = session.template.fields.filter((field) =>
    isFieldApplicable(field, session.fieldStates) || (field.classification === 'calculated' && session.fieldStates[field.id]?.value != null),
  )

  return (
    <div className="page-container experience-layout conversation-layout">
      <aside className="experience-aside">
        <p>{copy.demoTitle}</p>
        <h2>{session.template.title[session.conversationLanguage]}</h2>
        <p>{copy.demoNotice}</p>
        <p><strong>{copy.documentLanguage}:</strong> {languageNames[session.documentLanguage]}</p>
        <small>{copy.documentLanguageNote}</small>
      </aside>
      <section className="question-panel conversation-panel" aria-labelledby="conversation-title">
        <header className="conversation-heading">
          <p className="section-kicker">{copy.demoTitle}</p>
          <h1 id="conversation-title">{session.phase === 'review' ? copy.reviewTitle : session.phase === 'confirmed' ? copy.confirmedTitle : localizedText(session.template.title, session.conversationLanguage)}</h1>
          <p><strong>{copy.documentLanguage}:</strong> {languageNames[session.documentLanguage]}. {copy.documentLanguageNote}</p>
          {session.phase === 'review' && <p>{copy.reviewIntro}</p>}
        </header>

        <div className="conversation-progress" aria-label={`${copy.progress}: ${session.progress.completed} / ${session.progress.total}`}>
          <div className="progress-copy"><span>{copy.progress}</span><strong>{session.progress.completed} / {session.progress.total}</strong></div>
          <progress aria-label={copy.progress} max={Math.max(session.progress.total, 1)} value={session.progress.completed} />
        </div>
        <button type="button" className="button button-quiet" onClick={resetSession}>{copy.resetSession}</button>

        {session.phase === 'confirmed' ? (
          <>
            <StatusMessage kind="success">{copy.confirmedNotice}</StatusMessage>
            <dl className="answer-review">{reviewFields.map((field) => (
              <div key={field.id}>
                <dt>{localizedText(field.label, session.conversationLanguage)}</dt>
                <dd lang={session.conversationLanguage}>{session.finalConfirmation?.answers[field.id] || copy.missingValue}</dd>
              </div>
            ))}</dl>
            <button type="button" className="button button-secondary" onClick={() => applySession(reopenApplicationReview)}>{copy.editAnswer}</button>
          </>
        ) : session.phase === 'review' ? (
          <>
            {session.incomeReconciliation?.matchesDeclared === false && <StatusMessage kind="error">{copy.incomeMismatch}</StatusMessage>}
            <div className="conversation-review">
              {reviewFields.map((field) => {
                const state = session.fieldStates[field.id]
                const inputId = `review-${field.id}`
                const validationId = `${inputId}-validation`
                const invalid = state.validation.status === 'invalid' || state.validation.status === 'ambiguous'
                return (
                  <div className="conversation-review-field" key={field.id}>
                    <label htmlFor={inputId}>{localizedText(field.label, session.conversationLanguage)}</label>
                    <input
                      id={inputId}
                      value={state.value ?? ''}
                      inputMode={field.type === 'number' || field.type === 'currency' ? 'numeric' : 'text'}
                      aria-invalid={invalid}
                      aria-describedby={`${inputId}-help${invalid ? ` ${validationId}` : ''}`}
                      onChange={(event) => applySession((current) => updateSessionField(current, field.id, event.target.value))}
                    />
                    <small id={`${inputId}-help`} lang={session.conversationLanguage}>{localizedText(field.help, session.conversationLanguage)}</small>
                    <small>{sourceLabel(state.provenance, session.conversationLanguage)}</small>
                    {invalid && <small id={validationId} role="alert">{state.validation.status === 'ambiguous' ? copy.validationAmbiguous : copy.validationInvalid}</small>}
                  </div>
                )
              })}
            </div>
            {session.missingFieldIds.length > 0 && <StatusMessage kind="error">{copy.requiredFields}</StatusMessage>}
            {session.invalidFieldIds.length > 0 && <StatusMessage kind="error">{copy.invalidFields}</StatusMessage>}
            {session.ambiguousFieldIds.length > 0 && <StatusMessage kind="error">{copy.ambiguousFields}</StatusMessage>}
            {session.incomeReconciliation?.calculatedTotal !== null && session.incomeReconciliation?.calculatedTotal !== undefined && (
              <StatusMessage>{copy.incomeTotal}: {session.incomeReconciliation.calculatedTotal}; {copy.declaredIncome}: {session.draftAnswers[session.template.incomeReconciliation?.declaredFieldId ?? ''] ?? copy.missingValue}</StatusMessage>
            )}
            {session.incomeReconciliation?.matchesDeclared === false && <StatusMessage kind="error">{copy.mismatchBlocksConfirmation}</StatusMessage>}
            <button type="button" className="button button-secondary" onClick={readReviewAloud}>{copy.readReview}</button>
            <button type="button" className="button button-primary" disabled={!isApplicationConfirmable(session)} onClick={confirmSample}>{copy.finalConfirm}</button>
            <StatusMessage>{copy.demoNotice}</StatusMessage>
          </>
        ) : (
          <>
            {currentField ? (
              <div className="current-question">
                <p className="section-kicker">{copy.demoNotice}</p>
                <h2 lang={session.conversationLanguage}>{localizedText(currentField.question, session.conversationLanguage)}</h2>
                <p lang={session.conversationLanguage}>{localizedText(currentField.help, session.conversationLanguage)}</p>
                <div className="conversation-controls">
                  {!active && <button type="button" className="button button-primary" onClick={startConversation}>{copy.startConversation}</button>}
                  {active && <button type="button" className="button button-secondary" onClick={pauseConversation}>{copy.pause}</button>}
                  {!active && hasStarted && <button type="button" className="button button-secondary" onClick={resumeConversation}>{copy.resume}</button>}
                  <button type="button" className="button button-secondary" disabled={!active || mode !== 'voice'} onClick={repeatQuestion}>{copy.repeatQuestion}</button>
                  {previousAnswerExists && <button type="button" className="button button-secondary" onClick={correctPreviousAnswer}>{copy.correctPrevious}</button>}
                  <button type="button" className="button button-secondary" onClick={switchToText}>{copy.switchToText}</button>
                  {active && mode === 'voice' && <button type="button" className="button button-secondary" disabled={listening} onClick={tapToSpeak}>{copy.tapToSpeak}</button>}
                  {mode === 'text' && active && <button type="button" className="button button-secondary" onClick={switchToVoice}>{copy.switchToVoice}</button>}
                  {(currentField.required === 'optional' || currentField.skippable === 'yes') && <button type="button" className="button button-secondary" onClick={skipQuestion}>{copy.skipOptional}</button>}
                  <button type="button" className="button button-quiet" onClick={endSession}>{copy.endSession}</button>
                </div>
                <p>{copy.startHint}</p>
                <p role="status" aria-live="polite">{status}</p>
                <p>{recognition.isAvailable() ? copy.recognitionAvailable : copy.statusUnsupportedRecognition}</p>
                <p>{!capabilities.supported ? copy.statusUnsupportedSynthesis : capabilities.matchingVoice ? `${languageNames[session.conversationLanguage]} · ${capabilities.voiceName}` : copy.statusNoVoice}</p>
                {session.pendingClarification === 'income-discrepancy' && <StatusMessage kind="error">{copy.incomeMismatch}</StatusMessage>}
                {session.pendingClarification && session.pendingClarification !== 'income-discrepancy' && <StatusMessage kind="error">{session.fieldStates[session.pendingClarification]?.validation.status === 'ambiguous' ? copy.validationAmbiguous : copy.validationInvalid}</StatusMessage>}
                {mode === 'text' && (
                  <form className="conversation-text-form" onSubmit={(event) => { event.preventDefault(); submitTextAnswer() }}>
                    <label className="answer-label" htmlFor="conversation-answer">{copy.answerLabel}</label>
                    <textarea
                      id="conversation-answer"
                      lang={session.conversationLanguage}
                      inputMode={currentField.type === 'number' || currentField.type === 'currency' ? 'numeric' : 'text'}
                      value={textDraft}
                      onChange={(event) => setTextDraft(event.target.value)}
                      aria-describedby="conversation-answer-help"
                    />
                    <small id="conversation-answer-help" lang={session.conversationLanguage}>{localizedText(currentField.help, session.conversationLanguage)}</small>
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
