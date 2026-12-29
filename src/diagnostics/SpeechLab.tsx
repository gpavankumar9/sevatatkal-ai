import { useEffect, useMemo, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { BrowserRecognitionAdapter, BrowserSynthesisAdapter } from '../speech/browser-speech'

const languages = {
  'en-US': { name: 'English', question: 'What is your full name?' },
  'te-IN': { name: 'Telugu', question: 'మీ పూర్తి పేరు ఏమిటి?' },
  'hi-IN': { name: 'Hindi', question: 'आपका पूरा नाम क्या है?' },
} satisfies Record<InterfaceLanguage, { name: string; question: string }>

type RecognitionState = 'ready' | 'preparing' | 'listening' | 'processing'

export function SpeechLab({ language, transcript, setTranscript }: {
  language: InterfaceLanguage
  transcript: string
  setTranscript: (value: string) => void
}) {
  const [status, setStatus] = useState('Ready. Type or tap to speak.')
  const [recognitionState, setRecognitionState] = useState<RecognitionState>('ready')
  const [voiceVersion, setVoiceVersion] = useState(0)
  const [playbackStatus, setPlaybackStatus] = useState('Ready for playback.')
  const recognition = useMemo(() => new BrowserRecognitionAdapter(), [])
  const synthesis = useMemo(() => new BrowserSynthesisAdapter(), [])
  const recognitionActive = useRef(false)
  const recognitionReady = useRef(false)
  const timeoutRef = useRef<number | null>(null)
  const supported = recognition.isAvailable()
  const capabilities = synthesis.capabilities(language)
  void voiceVersion

  function clearTimer() {
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)
    timeoutRef.current = null
  }

  function cancelRecognition() {
    clearTimer()
    const error = recognition.cancel()
    recognitionActive.current = false
    recognitionReady.current = false
    setRecognitionState('ready')
    if (error) setStatus(`Could not cancel recognition: ${error}`)
  }

  useEffect(() => {
    const synth = window.speechSynthesis
    const loadVoices = () => setVoiceVersion((current) => current + 1)
    synth?.addEventListener('voiceschanged', loadVoices)
    return () => {
      synth?.removeEventListener('voiceschanged', loadVoices)
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)
      recognitionActive.current = false
      recognition.dispose()
      synthesis.dispose()
    }
  }, [recognition, synthesis])

  function start() {
    if (!recognition.isAvailable()) {
      setStatus('Speech recognition is unsupported in this browser. You can still type.')
      return
    }
    if (recognitionActive.current) return
    recognitionActive.current = true
    recognitionReady.current = false
    setRecognitionState('preparing')
    setStatus('Preparing the microphone…')
    clearTimer()
    timeoutRef.current = window.setTimeout(() => {
      if (!recognitionActive.current || recognitionReady.current) return
      const error = recognition.cancel()
      recognitionActive.current = false
      recognitionReady.current = false
      setRecognitionState('ready')
      setStatus(error ? `Recognition did not start: ${error}. You can still type.` : 'Recognition did not start. You can still type.')
    }, 8000)
    const result = recognition.start(language, {
      onStart: () => {
        recognitionReady.current = true
        setRecognitionState('listening')
        setStatus('Listening…')
        clearTimer()
        timeoutRef.current = window.setTimeout(() => {
          if (!recognitionActive.current) return
          setRecognitionState('processing')
          setStatus('Recognition timed out. Processing any captured speech…')
          const error = recognition.stop()
          if (error) {
            recognitionActive.current = false
            recognitionReady.current = false
            setRecognitionState('ready')
            setStatus(`Could not stop recognition: ${error}`)
          }
        }, 15000)
      },
      onResult: (event) => {
        setTranscript(event.transcript)
        if (event.isFinal) setStatus('Final transcription received. Review and edit the text.')
        else setStatus('Unconfirmed transcription. Review and edit the text.')
      },
      onError: (error) => {
        clearTimer()
        recognitionActive.current = false
        recognitionReady.current = false
        setRecognitionState('ready')
        setStatus(error === 'not-allowed' || error === 'service-not-allowed'
        ? 'Microphone permission denied or speech service blocked. You can still type.'
        : `Recognition error: ${error}. You can still type.`)
      },
      onEnd: () => {
        clearTimer()
        recognitionActive.current = false
        recognitionReady.current = false
        setRecognitionState('ready')
        setStatus((current) => current === 'Listening…'
          ? 'Recognition stopped. Review any unconfirmed text.' : current)
      },
    })
    if (result.status === 'unsupported') {
      clearTimer()
      recognitionActive.current = false
      setRecognitionState('ready')
      setStatus('Speech recognition is unsupported in this browser. You can still type.')
      return
    }
    if (result.status === 'error') {
      clearTimer()
      recognitionActive.current = false
      setRecognitionState('ready')
      setStatus(`Could not start recognition: ${result.message}`)
      return
    }
  }

  function stop() {
    if (!recognitionActive.current || recognitionState !== 'listening') return
    clearTimer()
    setRecognitionState('processing')
    setStatus('Processing speech…')
    const error = recognition.stop()
    if (error) {
      recognitionActive.current = false
      recognitionReady.current = false
      setRecognitionState('ready')
      setStatus(`Could not stop recognition: ${error}`)
    }
  }

  function speak() {
    const cancelError = recognition.cancel()
    const playbackError = synthesis.stop()
    recognitionActive.current = false
    setRecognitionState('ready')
    if (cancelError || playbackError) {
      setPlaybackStatus(`Could not stop speech before playback: ${cancelError ?? playbackError}.`)
      return
    }
    const result = synthesis.speak(languages[language].question, language, {
      onVoiceDetected: (voice) => setPlaybackStatus(`Matching voice detected: ${voice.name} (${voice.lang}; ${voice.localService ? 'local' : 'remote'}).`),
      onStart: () => setPlaybackStatus('Playing question…'),
      onRetry: () => setPlaybackStatus('Playback failed to start. Retrying once…'),
      onEnd: () => setPlaybackStatus('Playback finished.'),
      onError: (error) => setPlaybackStatus(error === 'voice-unavailable'
        ? `No ${languages[language].name} speech voice became available. Recognition and text remain available.`
        : error === 'playback-timeout'
          ? 'Playback timed out. Retry the question or use recognition and text.'
          : `Playback failed (${error}). Retry the question or use recognition and text.`),
    })
    if (result.status === 'unsupported') {
      setPlaybackStatus('Speech synthesis is unavailable in this browser.')
      return
    }
    if (result.status === 'error') {
      setPlaybackStatus(`Playback error: ${result.message}.`)
      return
    }
    if (result.status === 'pending') setPlaybackStatus(`Checking for a matching ${languages[language].name} voice…`)
    else if (result.status === 'already-speaking') setPlaybackStatus('This question is already playing.')
  }

  const localService = capabilities.localService === true ? 'local' : 'remote'
  return (
    <section className="diagnostic-card lab" aria-labelledby="speech-lab-heading">
      <h2 id="speech-lab-heading">2. Speak or type applicant information</h2>
      <p>Microphone use is optional and starts only when you tap to speak. Browser speech recognition may send audio to an external provider. Use fictional data only.</p>
      <p>Browser recognition API: <strong>{supported ? 'Available' : 'Unavailable'}</strong></p>
      <p>{!capabilities.supported ? 'Speech synthesis is unavailable in this browser.' : capabilities.discoveryError
        ? `Speech voice discovery failed: ${capabilities.discoveryError}`
        : capabilities.matchingVoice
          ? `${languages[language].name} voice available: ${capabilities.voiceName} (${language}; ${localService}).`
          : `No ${languages[language].name} speech voice available on this device.`}</p>
      <p><strong>Sample question:</strong> <span lang={language}>{languages[language].question}</span></p>
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!capabilities.supported} onClick={speak}>Listen to question</button>
        <button type="button" className="button button-secondary" disabled={!capabilities.supported} onClick={speak}>Repeat question</button>
        <button type="button" className="button button-secondary" onClick={() => { const error = synthesis.stop(); setPlaybackStatus(error ? `Could not stop playback: ${error}.` : 'Playback stopped.') }}>Stop playback</button>
      </div>
      <p role="status">{playbackStatus}</p>
      <div className="lab-actions">
        <button type="button" className="button button-primary" disabled={recognitionState !== 'ready'} onClick={start}>Tap to speak</button>
        <button type="button" className="button button-secondary" disabled={recognitionState !== 'listening'} onClick={stop}>Stop recognition</button>
        <button type="button" className="button button-secondary" onClick={() => { cancelRecognition(); setTranscript(''); setStatus('Cleared. Type or tap to speak.') }}>Clear / reset</button>
      </div>
      <p role="status" aria-live="polite">{status}</p>
      <label htmlFor="speech-transcript">Editable transcription (unconfirmed)</label>
      <textarea id="speech-transcript" value={transcript} onChange={(event) => setTranscript(event.target.value)} />
    </section>
  )
}
