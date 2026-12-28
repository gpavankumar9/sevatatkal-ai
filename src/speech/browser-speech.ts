import type { InterfaceLanguage } from '../i18n'

export interface RecognitionResultItem {
  0: { transcript: string }
  isFinal: boolean
}

export interface RecognitionResultEvent extends Event {
  results: ArrayLike<RecognitionResultItem>
  resultIndex?: number
}

export interface RecognitionErrorEvent extends Event {
  error: string
}

export interface BrowserRecognitionInstance {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((event: RecognitionResultEvent) => void) | null
  onerror: ((event: RecognitionErrorEvent) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

declare global {
  interface Window {
    SpeechRecognition?: new () => BrowserRecognitionInstance
    webkitSpeechRecognition?: new () => BrowserRecognitionInstance
  }
}

export interface RecognitionCallbacks {
  onResult: (result: { transcript: string; isFinal: boolean }) => void
  onError: (error: string) => void
  onEnd: () => void
}

export type AdapterStartResult =
  | { status: 'started' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string }

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

export class BrowserRecognitionAdapter {
  private generation = 0
  private recognition: BrowserRecognitionInstance | null = null

  isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition)
  }

  start(language: InterfaceLanguage, callbacks: RecognitionCallbacks): AdapterStartResult {
    const stopResult = this.cancel()
    if (stopResult) return { status: 'error', message: stopResult }
    const Constructor = typeof window === 'undefined' ? undefined : window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Constructor) return { status: 'unsupported' }

    const generation = ++this.generation
    const recognition = new Constructor()
    recognition.lang = language
    recognition.interimResults = true
    recognition.continuous = false
    this.recognition = recognition
    recognition.onresult = (event) => {
      if (this.generation !== generation || this.recognition !== recognition) return
      const finalParts: string[] = []
      const interimParts: string[] = []
      for (let index = 0; index < event.results.length; index++) {
        const result = event.results[index]
        if (!result) continue
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) finalParts.push(transcript)
        else interimParts.push(transcript)
      }
      const finalTranscript = finalParts.join(' ').trim()
      callbacks.onResult({
        transcript: finalTranscript || interimParts.join(' ').trim(),
        isFinal: finalTranscript.length > 0,
      })
    }
    recognition.onerror = (event) => {
      if (this.generation !== generation || this.recognition !== recognition) return
      this.recognition = null
      this.generation++
      callbacks.onError(event.error)
    }
    recognition.onend = () => {
      if (this.generation !== generation || this.recognition !== recognition) return
      this.recognition = null
      callbacks.onEnd()
    }
    try {
      recognition.start()
      return { status: 'started' }
    } catch (error) {
      if (this.generation === generation) this.recognition = null
      return { status: 'error', message: errorMessage(error) }
    }
  }

  stop(): string | null {
    const active = this.recognition
    if (!active) return null
    try {
      active.stop()
      return null
    } catch (error) {
      return errorMessage(error)
    }
  }

  cancel(): string | null {
    const active = this.recognition
    this.generation++
    this.recognition = null
    if (!active) return null
    try {
      active.abort()
      return null
    } catch (error) {
      return errorMessage(error)
    }
  }

  dispose(): string | null {
    return this.cancel()
  }
}

export interface SynthesisCallbacks {
  onEnd: () => void
  onError: (error: string) => void
}

export interface SynthesisCapabilities {
  supported: boolean
  matchingVoice: boolean
  voiceName: string | null
  localService: boolean | null
}

export type SpeakResult =
  | { status: 'speaking' }
  | { status: 'unsupported' }
  | { status: 'voice-unavailable' }
  | { status: 'error'; message: string }

export class BrowserSynthesisAdapter {
  private generation = 0

  capabilities(language: InterfaceLanguage): SynthesisCapabilities {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      return { supported: false, matchingVoice: false, voiceName: null, localService: null }
    }
    const languageCode = language.toLowerCase().split('-')[0]
    const voice = window.speechSynthesis.getVoices().find((item) =>
      item.lang.toLowerCase() === language.toLowerCase(),
    ) ?? window.speechSynthesis.getVoices().find((item) =>
      item.lang.toLowerCase().split('-')[0] === languageCode,
    )
    return { supported: true, matchingVoice: Boolean(voice), voiceName: voice?.name ?? null, localService: voice?.localService ?? null }
  }

  speak(text: string, language: InterfaceLanguage, callbacks: SynthesisCallbacks): SpeakResult {
    const capabilities = this.capabilities(language)
    if (!capabilities.supported) return { status: 'unsupported' }
    if (!capabilities.matchingVoice) return { status: 'voice-unavailable' }
    const synth = window.speechSynthesis
    const voice = synth.getVoices().find((item) => item.lang.toLowerCase() === language.toLowerCase())
      ?? synth.getVoices().find((item) => item.lang.toLowerCase().split('-')[0] === language.toLowerCase().split('-')[0])
    if (!voice) return { status: 'voice-unavailable' }

    this.stop()
    const generation = ++this.generation
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language
    utterance.voice = voice
    utterance.onend = () => {
      if (this.generation === generation) callbacks.onEnd()
    }
    utterance.onerror = (event) => {
      if (this.generation === generation) callbacks.onError(event.error)
    }
    try {
      synth.speak(utterance)
      return { status: 'speaking' }
    } catch (error) {
      return { status: 'error', message: errorMessage(error) }
    }
  }

  stop(): string | null {
    this.generation++
    if (typeof window === 'undefined' || !window.speechSynthesis) return null
    try {
      window.speechSynthesis.cancel()
      return null
    } catch (error) {
      return errorMessage(error)
    }
  }

  dispose(): string | null {
    return this.stop()
  }
}
