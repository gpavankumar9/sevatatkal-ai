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
  onVoiceDetected?: (voice: SpeechSynthesisVoice) => void
  onStart?: () => void
  onRetry?: (error: string) => void
  onEnd: () => void
  onError: (error: string) => void
}

export interface SynthesisCapabilities {
  supported: boolean
  matchingVoice: boolean
  voiceName: string | null
  localService: boolean | null
  discoveryError: string | null
}

export type SpeakResult =
  | { status: 'pending' }
  | { status: 'speaking' }
  | { status: 'already-speaking' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string }

export interface SynthesisAdapterOptions {
  voiceDiscoveryTimeoutMs: number
  retryDelayMs: number
  startTimeoutMs: number
  playbackTimeoutMs: number
}

interface ActiveSynthesis {
  generation: number
  text: string
  language: InterfaceLanguage
  signature: string
  callbacks: SynthesisCallbacks
  voice: SpeechSynthesisVoice | null
  utterance: SpeechSynthesisUtterance | null
  attempts: number
  started: boolean
  timer: number | null
  voiceChangeHandler: (() => void) | null
}

const defaultSynthesisOptions: SynthesisAdapterOptions = {
  voiceDiscoveryTimeoutMs: 1500,
  retryDelayMs: 120,
  startTimeoutMs: 8000,
  playbackTimeoutMs: 45000,
}

const recoverableSynthesisErrors = new Set(['synthesis-failed', 'audio-busy', 'network', 'playback-timeout'])

function isRecoverableSynthesisError(error: string): boolean {
  const normalized = error.toLowerCase()
  return [...recoverableSynthesisErrors].some((candidate) => normalized.includes(candidate))
}

export class BrowserSynthesisAdapter {
  private generation = 0
  private active: ActiveSynthesis | null = null
  private readonly options: SynthesisAdapterOptions

  constructor(options: Partial<SynthesisAdapterOptions> = {}) {
    this.options = { ...defaultSynthesisOptions, ...options }
  }

  capabilities(language: InterfaceLanguage): SynthesisCapabilities {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      return { supported: false, matchingVoice: false, voiceName: null, localService: null, discoveryError: null }
    }
    let voices: SpeechSynthesisVoice[]
    try {
      voices = window.speechSynthesis.getVoices()
    } catch (error) {
      return { supported: true, matchingVoice: false, voiceName: null, localService: null, discoveryError: errorMessage(error) }
    }
    const voice = this.findVoice(voices, language)
    return {
      supported: true,
      matchingVoice: Boolean(voice),
      voiceName: voice?.name ?? null,
      localService: voice?.localService ?? null,
      discoveryError: null,
    }
  }

  speak(text: string, language: InterfaceLanguage, callbacks: SynthesisCallbacks): SpeakResult {
    if (typeof window === 'undefined' || !window.speechSynthesis || typeof window.SpeechSynthesisUtterance !== 'function') {
      return { status: 'unsupported' }
    }
    const signature = `${language}\u0000${text}`
    if (this.active?.signature === signature) return { status: 'already-speaking' }
    this.stop()
    const active: ActiveSynthesis = {
      generation: ++this.generation,
      text,
      language,
      signature,
      callbacks,
      voice: null,
      utterance: null,
      attempts: 0,
      started: false,
      timer: null,
      voiceChangeHandler: null,
    }
    this.active = active
    window.queueMicrotask(() => this.discoverVoice(active))
    return { status: 'pending' }
  }

  private findVoice(voices: readonly SpeechSynthesisVoice[], language: InterfaceLanguage): SpeechSynthesisVoice | undefined {
    const languageCode = language.toLowerCase().split('-')[0]
    return voices.find((item) => item.lang.toLowerCase() === language.toLowerCase())
      ?? voices.find((item) => item.lang.toLowerCase().split('-')[0] === languageCode)
  }

  private isCurrent(active: ActiveSynthesis): boolean {
    return this.active === active && this.generation === active.generation
  }

  private clearTimer(active: ActiveSynthesis): void {
    if (active.timer !== null) window.clearTimeout(active.timer)
    active.timer = null
  }

  private clearVoiceDiscovery(active: ActiveSynthesis): void {
    this.clearTimer(active)
    if (active.voiceChangeHandler && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.removeEventListener('voiceschanged', active.voiceChangeHandler)
    }
    active.voiceChangeHandler = null
  }

  private detachUtterance(active: ActiveSynthesis): void {
    if (!active.utterance) return
    active.utterance.onstart = null
    active.utterance.onend = null
    active.utterance.onerror = null
    active.utterance = null
  }

  private discoverVoice(active: ActiveSynthesis): void {
    if (!this.isCurrent(active)) return
    const synth = window.speechSynthesis
    const check = () => {
      if (!this.isCurrent(active)) return
      let voice: SpeechSynthesisVoice | undefined
      try {
        voice = this.findVoice(synth.getVoices(), active.language)
      } catch {
        this.finishError(active, 'voice-discovery-failed')
        return
      }
      if (!voice) return
      this.clearVoiceDiscovery(active)
      active.voice = voice
      active.callbacks.onVoiceDetected?.(voice)
      this.startAttempt(active)
    }

    active.voiceChangeHandler = check
    try {
      synth.addEventListener('voiceschanged', check)
      active.timer = window.setTimeout(
        () => this.finishError(active, 'voice-unavailable'),
        this.options.voiceDiscoveryTimeoutMs,
      )
      check()
    } catch (error) {
      this.finishError(active, errorMessage(error))
    }
  }

  private startAttempt(active: ActiveSynthesis): void {
    if (!this.isCurrent(active) || !active.voice) return
    this.clearTimer(active)
    active.attempts++
    active.started = false
    const attempt = active.attempts
    const utterance = new SpeechSynthesisUtterance(active.text)
    active.utterance = utterance
    utterance.lang = active.language
    utterance.voice = active.voice
    utterance.onstart = () => {
      if (!this.isCurrent(active) || active.attempts !== attempt || active.utterance !== utterance) return
      this.clearTimer(active)
      active.started = true
      active.callbacks.onStart?.()
      active.timer = window.setTimeout(
        () => this.handleFailure(active, attempt, 'playback-timeout'),
        this.options.playbackTimeoutMs,
      )
    }
    utterance.onend = () => {
      if (!this.isCurrent(active) || active.attempts !== attempt || active.utterance !== utterance) return
      this.clearTimer(active)
      if (!active.started) {
        active.started = true
        active.callbacks.onStart?.()
      }
      this.finish(active, 'ended')
    }
    utterance.onerror = (event) => {
      if (!this.isCurrent(active) || active.attempts !== attempt || active.utterance !== utterance) return
      this.handleFailure(active, attempt, event.error || 'synthesis-failed')
    }
    active.timer = window.setTimeout(
      () => this.handleFailure(active, attempt, 'playback-timeout'),
      this.options.startTimeoutMs,
    )
    try {
      window.speechSynthesis.speak(utterance)
    } catch (error) {
      this.handleFailure(active, attempt, errorMessage(error))
    }
  }

  private handleFailure(active: ActiveSynthesis, attempt: number, error: string): void {
    if (!this.isCurrent(active) || active.attempts !== attempt) return
    this.clearTimer(active)
    this.detachUtterance(active)
    if (!isRecoverableSynthesisError(error) || attempt >= 2) {
      this.finishError(active, error)
      return
    }

    try {
      window.speechSynthesis.cancel()
    } catch (cancelError) {
      this.finishError(active, errorMessage(cancelError))
      return
    }
    active.callbacks.onRetry?.(error)
    active.timer = window.setTimeout(() => this.startAttempt(active), this.options.retryDelayMs)
  }

  private finishError(active: ActiveSynthesis, error: string): void {
    if (!this.isCurrent(active)) return
    this.finish(active, 'error')
    active.callbacks.onError(error)
  }

  private finish(active: ActiveSynthesis, outcome: 'ended' | 'error'): void {
    if (!this.isCurrent(active)) return
    this.clearVoiceDiscovery(active)
    this.clearTimer(active)
    this.detachUtterance(active)
    this.active = null
    this.generation++
    if (outcome === 'ended') active.callbacks.onEnd()
  }

  stop(): string | null {
    const active = this.active
    this.generation++
    this.active = null
    if (active) {
      this.clearVoiceDiscovery(active)
      this.clearTimer(active)
      this.detachUtterance(active)
    }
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
