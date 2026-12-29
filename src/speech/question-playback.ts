import type { InterfaceLanguage } from '../i18n'
import type { SpeakResult, SynthesisCallbacks } from './browser-speech'
import type { LocalAudioPlaybackAdapter } from './local-audio'

interface SynthesisPort {
  speak(text: string, language: InterfaceLanguage, callbacks: SynthesisCallbacks): SpeakResult
  stop(): string | null
}

interface QuestionAudioPort {
  play(
    source: string | undefined,
    language: InterfaceLanguage,
    questionId: string | undefined,
    callbacks: {
      onStart: () => void
      onEnd: () => void
      onError: (error: string) => void
    },
  ): ReturnType<LocalAudioPlaybackAdapter['play']>
  stop(): void
}

export interface QuestionPlaybackCallbacks extends SynthesisCallbacks {
  onNoRecording: () => void
}

export interface QuestionPlaybackRequest {
  questionId: string | undefined
  audioSource: string | undefined
  text: string
  language: InterfaceLanguage
  isCurrent: () => boolean
  callbacks: QuestionPlaybackCallbacks
}

export class QuestionPlaybackController {
  private generation = 0
  private activeCleanup: (() => string | null) | null = null
  private readonly synthesis: SynthesisPort
  private readonly localAudio: QuestionAudioPort

  constructor(synthesis: SynthesisPort, localAudio: QuestionAudioPort) {
    this.synthesis = synthesis
    this.localAudio = localAudio
  }

  start(request: QuestionPlaybackRequest): () => string | null {
    const stopError = this.stop()
    if (stopError) {
      request.callbacks.onError(stopError)
      return () => null
    }
    const generation = this.generation
    let fallbackStarted = false
    let completed = false
    const isCurrent = () => this.generation === generation && request.isCurrent()
    const complete = () => {
      if (!isCurrent() || completed) return
      completed = true
      request.callbacks.onEnd()
    }
    const startRecording = (reason: string) => {
      if (!isCurrent() || fallbackStarted) return
      fallbackStarted = true
      const stopError = this.synthesis.stop()
      this.localAudio.stop()
      if (stopError) {
        request.callbacks.onError(stopError)
        return
      }
      request.callbacks.onDiagnostic?.({
        event: 'recording-fallback',
        timestamp: Date.now(),
        language: request.language,
      })
      const result = this.localAudio.play(request.audioSource, request.language, request.questionId, {
        onStart: () => {
          if (isCurrent()) request.callbacks.onStart?.()
        },
        onEnd: complete,
        onError: (error) => {
          if (isCurrent()) request.callbacks.onError(error)
        },
      })
      if (result.status === 'unavailable') {
        request.callbacks.onDiagnostic?.({
          event: 'recording-unavailable',
          timestamp: Date.now(),
          language: request.language,
        })
        request.callbacks.onNoRecording()
      }
      else if (result.status === 'unsupported') request.callbacks.onError('local-audio-unsupported')
      else if (result.status === 'error') request.callbacks.onError(result.message || reason)
    }
    const synthesisCallbacks: SynthesisCallbacks = {
      onVoiceDetected: (voice) => {
        if (isCurrent()) request.callbacks.onVoiceDetected?.(voice)
      },
      onDiagnostic: (event) => {
        if (isCurrent()) request.callbacks.onDiagnostic?.(event)
      },
      onStart: () => {
        if (isCurrent()) request.callbacks.onStart?.()
      },
      onRetry: (error) => {
        if (isCurrent()) request.callbacks.onRetry?.(error)
      },
      onEnd: complete,
      onError: startRecording,
    }
    const result = this.synthesis.speak(request.text, request.language, synthesisCallbacks)
    if (result.status === 'unsupported') startRecording('synthesis-unsupported')
    else if (result.status === 'error') startRecording(result.message)
    else if (result.status === 'already-speaking') startRecording('synthesis-already-speaking')

    const cleanup = () => {
      if (this.activeCleanup !== cleanup) return null
      this.activeCleanup = null
      this.generation++
      const error = this.synthesis.stop()
      this.localAudio.stop()
      return error
    }
    this.activeCleanup = cleanup
    return cleanup
  }

  stop(): string | null {
    if (this.activeCleanup) return this.activeCleanup()
    this.generation++
    const error = this.synthesis.stop()
    this.localAudio.stop()
    return error
  }

  dispose(): string | null {
    return this.stop()
  }
}
