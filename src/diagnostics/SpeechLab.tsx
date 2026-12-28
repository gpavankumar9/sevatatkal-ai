import { useEffect, useMemo, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { BrowserRecognitionAdapter, BrowserSynthesisAdapter } from '../speech/browser-speech'

const languages = {
  'en-US': { name: 'English', question: 'What is your full name?' },
  'te-IN': { name: 'Telugu', question: 'మీ పూర్తి పేరు ఏమిటి?' },
  'hi-IN': { name: 'Hindi', question: 'आपका पूरा नाम क्या है?' },
} satisfies Record<InterfaceLanguage, { name: string; question: string }>

type RecognitionState = 'ready' | 'listening' | 'processing'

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
    const result = recognition.start(language, {
      onResult: (event) => {
        setTranscript(event.transcript)
        if (event.isFinal) setStatus('Final transcription received. Review and edit the text.')
        else setStatus('Unconfirmed transcription. Review and edit the text.')
      },
      onError: (error) => {
        recognitionActive.current = false
        setRecognitionState('ready')
        setStatus(error === 'not-allowed' || error === 'service-not-allowed'
        ? 'Microphone permission denied or speech service blocked. You can still type.'
        : `Recognition error: ${error}. You can still type.`)
      },
      onEnd: () => {
        clearTimer()
        recognitionActive.current = false
        setRecognitionState('ready')
        setStatus((current) => current === 'Listening…'
          ? 'Recognition stopped. Review any unconfirmed text.' : current)
      },
    })
    if (result.status === 'unsupported') {
      recognitionActive.current = false
      setRecognitionState('ready')
      setStatus('Speech recognition is unsupported in this browser. You can still type.')
      return
    }
    if (result.status === 'error') {
      recognitionActive.current = false
      setRecognitionState('ready')
      setStatus(`Could not start recognition: ${result.message}`)
      return
    }
    setRecognitionState('listening')
    setStatus('Listening…')
    timeoutRef.current = window.setTimeout(() => {
      if (!recognitionActive.current) return
      setRecognitionState('processing')
      setStatus('Recognition timed out. Processing any captured speech…')
      const error = recognition.stop()
      if (error) {
        recognitionActive.current = false
        setRecognitionState('ready')
        setStatus(`Could not stop recognition: ${error}`)
      }
    }, 15000)
  }

  function stop() {
    if (!recognitionActive.current || recognitionState !== 'listening') return
    clearTimer()
    setRecognitionState('processing')
    setStatus('Processing speech…')
    const error = recognition.stop()
    if (error) {
      recognitionActive.current = false
      setRecognitionState('ready')
      setStatus(`Could not stop recognition: ${error}`)
    }
  }

  function speak() {
    const cancelError = recognition.cancel()
    recognitionActive.current = false
    setRecognitionState('ready')
    if (cancelError) {
      setPlaybackStatus(`Could not stop recognition: ${cancelError}.`)
      return
    }
    const result = synthesis.speak(languages[language].question, language, {
      onEnd: () => setPlaybackStatus('Playback finished.'),
      onError: (error) => setPlaybackStatus(`Playback error: ${error}.`),
    })
    if (result.status === 'unsupported') {
      setPlaybackStatus('Speech synthesis is unavailable in this browser.')
      return
    }
    if (result.status === 'voice-unavailable') {
      setPlaybackStatus(`No ${languages[language].name} speech voice available on this device.`)
      return
    }
    if (result.status === 'error') {
      setPlaybackStatus(`Playback error: ${result.message}.`)
      return
    }
    setPlaybackStatus('Playing question…')
  }

  const localService = capabilities.localService === true ? 'local' : 'remote'
  return (
    <section className="diagnostic-card lab" aria-labelledby="speech-lab-heading">
      <h2 id="speech-lab-heading">2. Speak or type applicant information</h2>
      <p>Microphone use is optional and starts only when you tap to speak. Browser speech recognition may send audio to an external provider. Use fictional data only.</p>
      <p>Browser recognition API: <strong>{supported ? 'Available' : 'Unavailable'}</strong></p>
      <p>{!capabilities.supported ? 'Speech synthesis is unavailable in this browser.' : capabilities.matchingVoice
        ? `${languages[language].name} voice available: ${capabilities.voiceName} (${language}; ${localService}).`
        : `No ${languages[language].name} speech voice available on this device.`}</p>
      <p><strong>Sample question:</strong> <span lang={language}>{languages[language].question}</span></p>
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!capabilities.matchingVoice || !capabilities.supported} onClick={speak}>Listen to question</button>
        <button type="button" className="button button-secondary" disabled={!capabilities.matchingVoice || !capabilities.supported} onClick={speak}>Repeat question</button>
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
