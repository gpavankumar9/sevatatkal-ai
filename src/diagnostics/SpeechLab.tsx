import { useEffect, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'

const languages = {
  'en-US': { name: 'English', question: 'What is your full name?' },
  'te-IN': { name: 'Telugu', question: 'మీ పూర్తి పేరు ఏమిటి?' },
  'hi-IN': { name: 'Hindi', question: 'आपका पूरा नाम क्या है?' },
} satisfies Record<InterfaceLanguage, { name: string; question: string }>

type Recognition = InstanceType<NonNullable<Window['SpeechRecognition']>>
type RecognitionState = 'ready' | 'listening' | 'processing'

export function SpeechLab({ language, transcript, setTranscript }: {
  language: InterfaceLanguage
  transcript: string
  setTranscript: (value: string) => void
}) {
  const [status, setStatus] = useState('Ready. Type or tap to speak.')
  const [recognitionState, setRecognitionState] = useState<RecognitionState>('ready')
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [playbackStatus, setPlaybackStatus] = useState('Ready for playback.')
  const recognitionRef = useRef<Recognition | null>(null)
  const timeoutRef = useRef<number | null>(null)
  const supported = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  const synthesisSupported = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance)
  const selectedVoice = voices.find((voice) => voice.lang.toLowerCase() === language.toLowerCase())
    ?? voices.find((voice) => voice.lang.toLowerCase().split('-')[0] === language.split('-')[0])

  function clearTimer() {
    if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)
    timeoutRef.current = null
  }

  function cancelRecognition() {
    clearTimer()
    const active = recognitionRef.current
    recognitionRef.current = null
    active?.abort()
    setRecognitionState('ready')
  }

  useEffect(() => {
    const synth = window.speechSynthesis
    const loadVoices = () => setVoices(synth?.getVoices() ?? [])
    loadVoices()
    synth?.addEventListener('voiceschanged', loadVoices)
    return () => {
      synth?.removeEventListener('voiceschanged', loadVoices)
      synth?.cancel()
      if (timeoutRef.current !== null) window.clearTimeout(timeoutRef.current)
      const active = recognitionRef.current
      recognitionRef.current = null
      active?.abort()
    }
  }, [])

  function start() {
    const Constructor = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Constructor) {
      setStatus('Speech recognition is unsupported in this browser. You can still type.')
      return
    }
    if (recognitionRef.current) return
    const recognition = new Constructor()
    recognition.lang = language
    recognition.interimResults = true
    recognition.continuous = false
    recognitionRef.current = recognition
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return
      setTranscript(Array.from(event.results).map((result) => result[0].transcript).join(' '))
      setStatus('Unconfirmed transcription. Review and edit the text.')
    }
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return
      setStatus(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Microphone permission denied or speech service blocked. You can still type.'
        : `Recognition error: ${event.error}. You can still type.`)
    }
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return
      clearTimer()
      recognitionRef.current = null
      setRecognitionState('ready')
      setStatus((current) => current === 'Listening…' || current === 'Processing speech…'
        ? 'Recognition stopped. Review any unconfirmed text.' : current)
    }
    try {
      recognition.start()
      setRecognitionState('listening')
      setStatus('Listening…')
      timeoutRef.current = window.setTimeout(() => {
        if (recognitionRef.current !== recognition) return
        setRecognitionState('processing')
        setStatus('Recognition timed out. Processing any captured speech…')
        try {
          recognition.stop()
        } catch (error) {
          recognitionRef.current = null
          setRecognitionState('ready')
          setStatus(`Could not stop recognition: ${error instanceof Error ? error.message : 'Unknown error.'}`)
        }
      }, 15000)
    } catch (error) {
      recognitionRef.current = null
      setRecognitionState('ready')
      setStatus(`Could not start recognition: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    }
  }

  function stop() {
    if (!recognitionRef.current || recognitionState !== 'listening') return
    clearTimer()
    const active = recognitionRef.current
    setRecognitionState('processing')
    setStatus('Processing speech…')
    try {
      active.stop()
    } catch (error) {
      recognitionRef.current = null
      setRecognitionState('ready')
      setStatus(`Could not stop recognition: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    }
  }

  function speak() {
    if (!synthesisSupported || !selectedVoice) {
      setPlaybackStatus(`No ${languages[language].name} speech voice available on this device.`)
      return
    }
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(languages[language].question)
    utterance.lang = language
    utterance.voice = selectedVoice
    utterance.onend = () => setPlaybackStatus('Playback finished.')
    utterance.onerror = (event) => setPlaybackStatus(`Playback error: ${event.error}.`)
    setPlaybackStatus('Playing question…')
    window.speechSynthesis.speak(utterance)
  }

  return (
    <section className="diagnostic-card lab" aria-labelledby="speech-lab-heading">
      <h2 id="speech-lab-heading">2. Speak or type applicant information</h2>
      <p>Microphone use is optional and starts only when you tap to speak. Browser speech recognition may send audio to an external provider. Use fictional data only.</p>
      <p>Browser recognition API: <strong>{supported ? 'Available' : 'Unavailable'}</strong></p>
      <p>{!synthesisSupported ? 'Speech synthesis is unavailable in this browser.' : selectedVoice
        ? `${languages[language].name} voice available: ${selectedVoice.name} (${selectedVoice.lang}; ${selectedVoice.localService ? 'local' : 'remote'}).`
        : `No ${languages[language].name} speech voice available on this device.`}</p>
      <p><strong>Sample question:</strong> <span lang={language}>{languages[language].question}</span></p>
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!selectedVoice || !synthesisSupported} onClick={speak}>Listen to question</button>
        <button type="button" className="button button-secondary" disabled={!selectedVoice || !synthesisSupported} onClick={speak}>Repeat question</button>
        <button type="button" className="button button-secondary" onClick={() => { window.speechSynthesis?.cancel(); setPlaybackStatus('Playback stopped.') }}>Stop playback</button>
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
