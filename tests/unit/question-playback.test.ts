import { afterEach, describe, expect, it, vi } from 'vitest'
import type { InterfaceLanguage } from '../../src/i18n'
import type { SpeakResult, SynthesisCallbacks } from '../../src/speech/browser-speech'
import { LocalAudioPlaybackAdapter, type LocalAudioCallbacks, type LocalAudioStartResult } from '../../src/speech/local-audio'
import { QuestionPlaybackController } from '../../src/speech/question-playback'

interface MockAudio {
  preload: string
  onplay: (() => void) | null
  onended: (() => void) | null
  onerror: (() => void) | null
  play: () => Promise<void>
  pause: () => void
  removeAttribute: (name: string) => void
}

function installMockAudio() {
  const instances: MockAudio[] = []
  class TestAudio implements MockAudio {
    preload = ''
    onplay: (() => void) | null = null
    onended: (() => void) | null = null
    onerror: (() => void) | null = null
    play = vi.fn(() => Promise.resolve())
    pause = vi.fn()
    removeAttribute = vi.fn()
    constructor(public src: string) {
      instances.push(this)
    }
  }
  vi.stubGlobal('window', {
    location: { origin: 'https://sevatatkal.test' },
    setTimeout,
    clearTimeout,
  })
  vi.stubGlobal('Audio', TestAudio)
  return instances
}

function createSynthesis() {
  let callbacks: SynthesisCallbacks | null = null
  const synthesis = {
    speak: vi.fn((_text: string, _language: InterfaceLanguage, next: SynthesisCallbacks): SpeakResult => {
      callbacks = next
      return { status: 'pending' }
    }),
    stop: vi.fn(() => null),
  }
  return {
    synthesis,
    fail(error: string) {
      callbacks?.onError(error)
    },
    complete() {
      callbacks?.onEnd()
    },
  }
}

function createAudioPort(result: LocalAudioStartResult = { status: 'started' }) {
  const callbacks: LocalAudioCallbacks[] = []
  const localAudio = {
    play: vi.fn((
      _source: string | undefined,
      _language: InterfaceLanguage,
      _questionId: string | undefined,
      next: LocalAudioCallbacks,
    ): LocalAudioStartResult => {
      callbacks.push(next)
      return result
    }),
    stop: vi.fn(),
  }
  return {
    localAudio,
    complete(index = callbacks.length - 1) {
      callbacks[index]?.onEnd()
    },
  }
}

describe('local audio playback', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('loads a matching same-origin recording only when playback is requested', () => {
    const instances = installMockAudio()
    const adapter = new LocalAudioPlaybackAdapter()
    const onStart = vi.fn()
    const onEnd = vi.fn()
    const result = adapter.play('audio/te-IN/q-date.mp3', 'te-IN', 'q-date', {
      onStart,
      onEnd,
      onError: vi.fn(),
    })

    expect(result).toEqual({ status: 'started' })
    expect(instances).toHaveLength(1)
    expect(instances[0]?.src).toBe('https://sevatatkal.test/audio/te-IN/q-date.mp3')
    expect(instances[0]?.preload).toBe('none')
    instances[0]?.onplay?.()
    instances[0]?.onended?.()
    expect(onStart).toHaveBeenCalledOnce()
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('rejects external or mismatched recordings and reports missing assets', () => {
    installMockAudio()
    const adapter = new LocalAudioPlaybackAdapter()
    const callbacks = { onStart: vi.fn(), onEnd: vi.fn(), onError: vi.fn() }

    expect(adapter.play(undefined, 'te-IN', 'q-date', callbacks)).toEqual({ status: 'unavailable' })
    expect(adapter.play('https://example.test/audio/te-IN/q-date.mp3', 'te-IN', 'q-date', callbacks).status).toBe('error')
    expect(adapter.play('audio/en-US/q-date.mp3', 'te-IN', 'q-date', callbacks).status).toBe('error')
  })

  it('stops audio and ignores completion callbacks from the cancelled recording', () => {
    const instances = installMockAudio()
    const adapter = new LocalAudioPlaybackAdapter()
    const onEnd = vi.fn()
    adapter.play('audio/te-IN/q-date.mp3', 'te-IN', 'q-date', {
      onStart: vi.fn(),
      onEnd,
      onError: vi.fn(),
    })
    const oldEnded = instances[0]?.onended
    adapter.stop()
    oldEnded?.()

    expect(instances[0]?.pause).toHaveBeenCalledOnce()
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('times out a recording that never ends and stops the audio element', async () => {
    vi.useFakeTimers()
    const instances = installMockAudio()
    const adapter = new LocalAudioPlaybackAdapter()
    const onError = vi.fn()
    adapter.play('audio/te-IN/q-date.mp3', 'te-IN', 'q-date', {
      onStart: vi.fn(),
      onEnd: vi.fn(),
      onError,
    })

    await vi.advanceTimersByTimeAsync(60_000)

    expect(onError).toHaveBeenCalledWith('recorded-audio-timeout')
    expect(instances[0]?.pause).toHaveBeenCalledOnce()
  })

  it('returns an explicit error when the browser cannot construct an audio element', () => {
    installMockAudio()
    vi.stubGlobal('Audio', class {
      constructor() {
        throw new Error('audio construction failed')
      }
    })
    const adapter = new LocalAudioPlaybackAdapter()

    expect(adapter.play('audio/te-IN/q-date.mp3', 'te-IN', 'q-date', {
      onStart: vi.fn(),
      onEnd: vi.fn(),
      onError: vi.fn(),
    })).toEqual({ status: 'error', message: 'audio construction failed' })
  })

  it('reports unsupported local audio playback without pretending it started', () => {
    vi.stubGlobal('window', {
      location: { origin: 'https://sevatatkal.test' },
      setTimeout,
      clearTimeout,
    })
    vi.stubGlobal('Audio', undefined)
    const adapter = new LocalAudioPlaybackAdapter()

    expect(adapter.play('audio/te-IN/q-date.mp3', 'te-IN', 'q-date', {
      onStart: vi.fn(),
      onEnd: vi.fn(),
      onError: vi.fn(),
    })).toEqual({ status: 'unsupported' })
  })
})

describe('question playback fallback', () => {
  it('uses the Telugu recording after missing Telugu synthesis and starts recognition only after it ends', () => {
    const { synthesis, fail } = createSynthesis()
    const { localAudio, complete } = createAudioPort()
    const controller = new QuestionPlaybackController(synthesis, localAudio)
    const recognition = { start: vi.fn() }
    const onEnd = vi.fn(() => recognition.start())
    const onNoRecording = vi.fn()
    const onError = vi.fn()
    controller.start({
      questionId: 'q-date',
      audioSource: 'audio/te-IN/q-date.mp3',
      text: 'Telugu question',
      language: 'te-IN',
      isCurrent: () => true,
      callbacks: { onEnd, onError, onNoRecording },
    })

    fail('voice-unavailable')
    expect(localAudio.play).toHaveBeenCalledWith(
      'audio/te-IN/q-date.mp3',
      'te-IN',
      'q-date',
      expect.any(Object),
    )
    expect(onEnd).not.toHaveBeenCalled()
    expect(recognition.start).not.toHaveBeenCalled()
    complete()
    expect(onEnd).toHaveBeenCalledOnce()
    expect(recognition.start).toHaveBeenCalledOnce()
    expect(onNoRecording).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it('falls back after the browser adapter reports its bounded synthesis failure', () => {
    const { synthesis, fail } = createSynthesis()
    const { localAudio } = createAudioPort()
    const controller = new QuestionPlaybackController(synthesis, localAudio)
    controller.start({
      questionId: 'q-income',
      audioSource: 'audio/te-IN/q-income.mp3',
      text: 'Income question',
      language: 'te-IN',
      isCurrent: () => true,
      callbacks: { onEnd: vi.fn(), onError: vi.fn(), onNoRecording: vi.fn() },
    })

    fail('synthesis-failed')

    expect(synthesis.stop).toHaveBeenCalled()
    expect(localAudio.play).toHaveBeenCalledOnce()
  })

  it('does not open recognition or advance when neither synthesis nor a recording is available', () => {
    const { synthesis, fail } = createSynthesis()
    const { localAudio } = createAudioPort({ status: 'unavailable' })
    const controller = new QuestionPlaybackController(synthesis, localAudio)
    const startRecognition = vi.fn()
    const onEnd = vi.fn(() => startRecognition())
    const onNoRecording = vi.fn()
    controller.start({
      questionId: 'q-date',
      audioSource: undefined,
      text: 'Question remains visible',
      language: 'te-IN',
      isCurrent: () => true,
      callbacks: { onEnd, onError: vi.fn(), onNoRecording },
    })

    fail('voice-unavailable')

    expect(onNoRecording).toHaveBeenCalledOnce()
    expect(onEnd).not.toHaveBeenCalled()
    expect(startRecognition).not.toHaveBeenCalled()
  })

  it('repeats playback and suppresses completion from the cancelled earlier attempt', () => {
    const { synthesis, fail } = createSynthesis()
    const { localAudio, complete } = createAudioPort()
    const controller = new QuestionPlaybackController(synthesis, localAudio)
    const onEnd = vi.fn()
    controller.start({
      questionId: 'q-date',
      audioSource: 'audio/te-IN/q-date.mp3',
      text: 'Question',
      language: 'te-IN',
      isCurrent: () => true,
      callbacks: { onEnd, onError: vi.fn(), onNoRecording: vi.fn() },
    })
    fail('voice-unavailable')
    controller.stop()
    controller.start({
      questionId: 'q-date',
      audioSource: 'audio/te-IN/q-date.mp3',
      text: 'Question',
      language: 'te-IN',
      isCurrent: () => true,
      callbacks: { onEnd, onError: vi.fn(), onNoRecording: vi.fn() },
    })
    fail('voice-unavailable')
    complete(0)
    expect(onEnd).not.toHaveBeenCalled()
    complete(1)

    expect(localAudio.stop).toHaveBeenCalled()
    expect(localAudio.play).toHaveBeenCalledTimes(2)
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('does not let a stale question callback start audio after navigation', () => {
    const { synthesis, fail } = createSynthesis()
    const { localAudio } = createAudioPort()
    const controller = new QuestionPlaybackController(synthesis, localAudio)
    let active = true
    controller.start({
      questionId: 'q-date',
      audioSource: 'audio/te-IN/q-date.mp3',
      text: 'Question',
      language: 'te-IN',
      isCurrent: () => active,
      callbacks: { onEnd: vi.fn(), onError: vi.fn(), onNoRecording: vi.fn() },
    })
    active = false
    fail('voice-unavailable')

    expect(localAudio.play).not.toHaveBeenCalled()
  })
})
