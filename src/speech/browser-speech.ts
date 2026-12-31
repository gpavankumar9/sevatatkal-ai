import type { InterfaceLanguage } from '../i18n'

export interface RecognitionResultItem {
  [index: number]: { transcript: string } | undefined
  length: number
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
  maxAlternatives?: number
  onstart: (() => void) | null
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
  onResult: (result: { transcript: string; alternatives: string[]; isFinal: boolean }) => void
  onStart: () => void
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

  start(language: InterfaceLanguage, callbacks: RecognitionCallbacks, continuous = false): AdapterStartResult {
    const stopResult = this.cancel()
    if (stopResult) return { status: 'error', message: stopResult }
    const Constructor = typeof window === 'undefined' ? undefined : window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Constructor) return { status: 'unsupported' }

    const generation = ++this.generation
    const recognition = new Constructor()
    recognition.lang = language
    recognition.interimResults = true
    recognition.continuous = continuous
    // Ask the browser for alternatives; support varies by speech service.
    recognition.maxAlternatives = 5
    this.recognition = recognition
    recognition.onstart = () => {
      if (this.generation !== generation || this.recognition !== recognition) return
      callbacks.onStart()
    }
    recognition.onresult = (event) => {
      if (this.generation !== generation || this.recognition !== recognition) return
      const finalParts: string[] = []
      const interimParts: string[] = []
      const finalAlternativeSets: string[][] = []
      for (let index = 0; index < event.results.length; index++) {
        const result = event.results[index]
        if (!result) continue
        const transcript = result[0]?.transcript ?? ''
        if (result.isFinal) {
          finalParts.push(transcript)
          const alternatives = Array.from({ length: result.length ?? 1 }, (_, alternativeIndex) =>
            result[alternativeIndex]?.transcript ?? '',
          ).filter(Boolean)
          finalAlternativeSets.push(alternatives)
        }
        else interimParts.push(transcript)
      }
      const finalTranscript = finalParts.join(' ').trim()
      // Keep ordered repeated digits exactly as recognized. Alternatives from
      // multiple final segments can contain a digit the primary transcript missed.
      // Bound the cross-product; the session rejects conflicting valid identifiers.
      const alternatives = finalAlternativeSets.reduce<string[]>((prefixes, segment) =>
        prefixes.flatMap((prefix) => segment.map((value) => [prefix, value].filter(Boolean).join(' '))).slice(0, 25), [''])
        .filter(Boolean)
      callbacks.onResult({
        transcript: continuous ? [finalTranscript, ...interimParts].filter(Boolean).join(' ').trim() : finalTranscript || interimParts.join(' ').trim(),
        alternatives,
        isFinal: finalTranscript.length > 0 && (!continuous || interimParts.length === 0),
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
  onDiagnostic?: (event: SpeechDiagnosticEvent) => void
  onStart?: () => void
  onRetry?: (error: string) => void
  onEnd: () => void
  onError: (error: string) => void
}

export interface SpeechDiagnosticEvent {
  event: 'voices-updated' | 'voice-discovered' | 'voice-selected' | 'language-fallback' | 'playback-requested'
    | 'playback-started' | 'playback-retry' | 'playback-ended' | 'playback-error' | 'playback-stopped'
    | 'voice-discovery-error' | 'recording-fallback' | 'recording-unavailable'
  timestamp: number
  language: InterfaceLanguage
  voiceCount?: number
  availableLanguages?: string[]
  voiceName?: string
  voiceLanguage?: string
  localService?: boolean
  errorCode?: string
}

export interface SynthesisCapabilities {
  supported: boolean
  matchingVoice: boolean
  voiceName: string | null
  localService: boolean | null
  discoveryError: string | null
  voiceCount: number
  availableLanguages: string[]
}

export type SpeakResult =
  | { status: 'pending' }
  | { status: 'speaking' }
  | { status: 'already-speaking' }
  | { status: 'unsupported' }
  | { status: 'error'; message: string }

export interface SynthesisAdapterOptions {
  voiceDiscoveryTimeoutMs: number
  voiceDiscoveryRetryIntervalMs: number
  maxVoiceDiscoveryRetries: number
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
  voiceDiscoveryTimer: number | null
  voiceRetryTimer: number | null
  voiceRetryCount: number
  voiceChangeHandler: (() => void) | null
  candidateVoice: SpeechSynthesisVoice | null
  voiceSnapshot: string
}

const defaultSynthesisOptions: SynthesisAdapterOptions = {
  voiceDiscoveryTimeoutMs: 1500,
  voiceDiscoveryRetryIntervalMs: 100,
  maxVoiceDiscoveryRetries: 12,
  retryDelayMs: 120,
  startTimeoutMs: 8000,
  playbackTimeoutMs: 45000,
}

const recoverableSynthesisErrors = new Set(['synthesis-failed', 'audio-busy', 'network', 'playback-timeout'])

function isRecoverableSynthesisError(error: string): boolean {
  const normalized = error.toLowerCase()
  return [...recoverableSynthesisErrors].some((candidate) => normalized.includes(candidate))
}

function normalizeLanguageTag(language: string): string {
  return language.trim().replace(/_/gu, '-').toLowerCase()
}

function availableLanguages(voices: readonly SpeechSynthesisVoice[]): string[] {
  return [...new Set(voices
    .map((voice) => voice.lang.trim().replace(/_/gu, '-'))
    .filter(Boolean))].sort()
}

function diagnosticErrorCode(error: string): string {
  const knownCodes = [
    'audio-busy',
    'canceled',
    'interrupted',
    'language-unavailable',
    'network',
    'not-allowed',
    'playback-timeout',
    'synthesis-failed',
    'synthesis-unavailable',
    'text-too-long',
    'voice-unavailable',
  ]
  const normalized = error.trim().toLowerCase()
  return knownCodes.find((code) => normalized === code || normalized.includes(code)) ?? 'unknown-error'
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
      return {
        supported: false,
        matchingVoice: false,
        voiceName: null,
        localService: null,
        discoveryError: null,
        voiceCount: 0,
        availableLanguages: [],
      }
    }
    let voices: SpeechSynthesisVoice[]
    try {
      voices = window.speechSynthesis.getVoices()
    } catch (error) {
      return {
        supported: true,
        matchingVoice: false,
        voiceName: null,
        localService: null,
        discoveryError: errorMessage(error),
        voiceCount: 0,
        availableLanguages: [],
      }
    }
    const voice = this.findVoice(voices, language)
    return {
      supported: true,
      matchingVoice: Boolean(voice),
      voiceName: voice?.name ?? null,
      localService: voice?.localService ?? null,
      discoveryError: null,
      voiceCount: voices.length,
      availableLanguages: availableLanguages(voices),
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
      candidateVoice: null,
      utterance: null,
      attempts: 0,
      started: false,
      timer: null,
      voiceDiscoveryTimer: null,
      voiceRetryTimer: null,
      voiceRetryCount: 0,
      voiceChangeHandler: null,
      voiceSnapshot: '',
    }
    this.active = active
    this.discoverVoice(active)
    this.startAttempt(active)
    return { status: 'pending' }
  }

  private findVoice(voices: readonly SpeechSynthesisVoice[], language: InterfaceLanguage): SpeechSynthesisVoice | undefined {
    const requestedLanguage = normalizeLanguageTag(language)
    const languageCode = requestedLanguage.split('-')[0]
    return voices.find((item) => normalizeLanguageTag(item.lang) === requestedLanguage)
      ?? voices.find((item) => normalizeLanguageTag(item.lang).split('-')[0] === languageCode)
  }

  private isCurrent(active: ActiveSynthesis): boolean {
    return this.active === active && this.generation === active.generation
  }

  private clearTimer(active: ActiveSynthesis): void {
    if (active.timer !== null) window.clearTimeout(active.timer)
    active.timer = null
  }

  private clearVoiceDiscovery(active: ActiveSynthesis): void {
    if (active.voiceDiscoveryTimer !== null) window.clearTimeout(active.voiceDiscoveryTimer)
    active.voiceDiscoveryTimer = null
    if (active.voiceRetryTimer !== null) window.clearTimeout(active.voiceRetryTimer)
    active.voiceRetryTimer = null
    if (active.voiceChangeHandler && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.removeEventListener('voiceschanged', active.voiceChangeHandler)
    }
    active.voiceChangeHandler = null
  }

  private report(active: ActiveSynthesis, event: SpeechDiagnosticEvent['event'], details: Partial<SpeechDiagnosticEvent> = {}): void {
    active.callbacks.onDiagnostic?.({
      event,
      timestamp: Date.now(),
      language: active.language,
      ...details,
    })
  }

  private reportVoiceList(active: ActiveSynthesis, voices: readonly SpeechSynthesisVoice[]): void {
    const languages = availableLanguages(voices)
    const snapshot = `${voices.length}:${languages.join(',')}`
    if (snapshot === active.voiceSnapshot) return
    active.voiceSnapshot = snapshot
    this.report(active, 'voices-updated', {
      voiceCount: voices.length,
      availableLanguages: languages,
    })
  }

  private selectVoice(active: ActiveSynthesis, voice: SpeechSynthesisVoice): void {
    active.candidateVoice = voice
    if (active.attempts > 0) {
      this.report(active, 'voice-discovered', {
        voiceName: voice.name,
        voiceLanguage: voice.lang,
        localService: voice.localService,
      })
      return
    }
    active.voice = voice
    active.callbacks.onVoiceDetected?.(voice)
    this.report(active, 'voice-selected', {
      voiceName: voice.name,
      voiceLanguage: voice.lang,
      localService: voice.localService,
    })
  }

  private scheduleVoiceRetry(active: ActiveSynthesis, check: () => void): void {
    if (!this.isCurrent(active) || !active.voiceChangeHandler
      || active.voiceRetryCount >= this.options.maxVoiceDiscoveryRetries) return
    active.voiceRetryTimer = window.setTimeout(() => {
      active.voiceRetryTimer = null
      if (!this.isCurrent(active) || !active.voiceChangeHandler) return
      active.voiceRetryCount++
      check()
      this.scheduleVoiceRetry(active, check)
    }, this.options.voiceDiscoveryRetryIntervalMs)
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
      let voices: SpeechSynthesisVoice[]
      try {
        voices = synth.getVoices()
      } catch {
        this.report(active, 'voice-discovery-error', { errorCode: 'unknown-error' })
        return
      }
      this.reportVoiceList(active, voices)
      const voice = this.findVoice(voices, active.language)
      if (!voice) return
      this.selectVoice(active, voice)
      this.clearVoiceDiscovery(active)
    }

    active.voiceChangeHandler = check
    try {
      synth.addEventListener('voiceschanged', check)
      active.voiceDiscoveryTimer = window.setTimeout(() => this.clearVoiceDiscovery(active), this.options.voiceDiscoveryTimeoutMs)
      check()
      this.scheduleVoiceRetry(active, check)
    } catch (error) {
      this.report(active, 'voice-discovery-error', { errorCode: diagnosticErrorCode(errorMessage(error)) })
    }
  }

  private startAttempt(active: ActiveSynthesis): void {
    if (!this.isCurrent(active)) return
    this.clearTimer(active)
    if (!active.voice && active.candidateVoice) {
      active.voice = active.candidateVoice
      active.callbacks.onVoiceDetected?.(active.voice)
      this.report(active, 'voice-selected', {
        voiceName: active.voice.name,
        voiceLanguage: active.voice.lang,
        localService: active.voice.localService,
      })
    }
    active.attempts++
    active.started = false
    const attempt = active.attempts
    const utterance = new SpeechSynthesisUtterance(active.text)
    active.utterance = utterance
    utterance.lang = active.language
    if (active.voice) utterance.voice = active.voice
    else this.report(active, 'language-fallback')
    this.report(active, 'playback-requested', {
      ...(active.voice ? {
        voiceName: active.voice.name,
        voiceLanguage: active.voice.lang,
        localService: active.voice.localService,
      } : {}),
    })
    utterance.onstart = () => {
      if (!this.isCurrent(active) || active.attempts !== attempt || active.utterance !== utterance) return
      this.clearTimer(active)
      active.started = true
      this.report(active, 'playback-started')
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
        this.report(active, 'playback-started')
        active.callbacks.onStart?.()
      }
      this.report(active, 'playback-ended')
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

    this.report(active, 'playback-error', { errorCode: diagnosticErrorCode(error) })
    try {
      window.speechSynthesis.cancel()
    } catch (cancelError) {
      this.finishError(active, errorMessage(cancelError))
      return
    }

    this.report(active, 'playback-retry', { errorCode: diagnosticErrorCode(error) })
    active.callbacks.onRetry?.(error)
    active.timer = window.setTimeout(() => this.startAttempt(active), this.options.retryDelayMs)
  }

  private finishError(active: ActiveSynthesis, error: string): void {
    if (!this.isCurrent(active)) return
    this.report(active, 'playback-error', { errorCode: diagnosticErrorCode(error) })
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
