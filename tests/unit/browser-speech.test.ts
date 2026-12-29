import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  BrowserRecognitionAdapter,
  BrowserSynthesisAdapter,
  type BrowserRecognitionInstance,
  type RecognitionResultEvent,
  type RecognitionResultItem,
} from '../../src/speech/browser-speech'

type MockUtterance = {
  text: string
  lang: string
  voice: SpeechSynthesisVoice | null
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
}

class TestUtterance implements MockUtterance {
  lang = ''
  voice: SpeechSynthesisVoice | null = null
  onstart: (() => void) | null = null
  onend: (() => void) | null = null
  onerror: ((event: { error: string }) => void) | null = null

  constructor(public text: string) {}
}

function createVoice(lang: string): SpeechSynthesisVoice {
  return {
    default: false,
    lang,
    localService: true,
    name: `Test ${lang}`,
    voiceURI: `test-${lang}`,
  }
}

function setSpeechGlobals(initialVoices: SpeechSynthesisVoice[] = []) {
  let voices = initialVoices
  const utterances: MockUtterance[] = []
  const synth = new EventTarget()
  Object.defineProperties(synth, {
    getVoices: { value: () => voices },
    speak: {
      value: (utterance: MockUtterance) => {
        utterances.push(utterance)
      },
    },
    cancel: { value: vi.fn() },
  })
  const browserWindow = {
    speechSynthesis: synth,
    SpeechSynthesisUtterance: TestUtterance,
    setTimeout,
    clearTimeout,
    queueMicrotask,
  }
  vi.stubGlobal('window', browserWindow)
  vi.stubGlobal('SpeechSynthesisUtterance', TestUtterance)
  return {
    synth,
    utterances,
    setVoices(next: SpeechSynthesisVoice[]) {
      voices = next
      synth.dispatchEvent(new Event('voiceschanged'))
    },
  }
}

async function flushMicrotasks() {
  await Promise.resolve()
  await Promise.resolve()
}

describe('BrowserSynthesisAdapter', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('waits for delayed language voices and reports playback lifecycle', async () => {
    const browser = setSpeechGlobals()
    const adapter = new BrowserSynthesisAdapter({ voiceDiscoveryTimeoutMs: 1000 })
    const lifecycle: string[] = []
    const result = adapter.speak('Telugu question', 'te-IN', {
      onVoiceDetected: (voice) => lifecycle.push(`voice:${voice.lang}`),
      onStart: () => lifecycle.push('started'),
      onEnd: () => lifecycle.push('completed'),
      onError: (error) => lifecycle.push(`failed:${error}`),
    })

    expect(result).toEqual({ status: 'pending' })
    await flushMicrotasks()
    expect(browser.utterances).toHaveLength(0)
    browser.setVoices([createVoice('te-IN')])
    expect(browser.utterances).toHaveLength(1)
    expect(browser.utterances[0]?.voice?.lang).toBe('te-IN')
    browser.utterances[0]?.onstart?.()
    browser.utterances[0]?.onend?.()
    expect(lifecycle).toEqual(['voice:te-IN', 'started', 'completed'])
  })

  it('retries one recoverable synthesis failure and completes on the retry', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter({ retryDelayMs: 25 })
    const onRetry = vi.fn()
    const onEnd = vi.fn()
    const onError = vi.fn()

    adapter.speak('Question', 'en-US', { onRetry, onEnd, onError })
    await flushMicrotasks()
    browser.utterances[0]?.onerror?.({ error: 'synthesis-failed' })
    expect(onRetry).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(25)
    expect(browser.utterances).toHaveLength(2)
    browser.utterances[1]?.onstart?.()
    browser.utterances[1]?.onend?.()
    expect(onEnd).toHaveBeenCalledOnce()
    expect(onError).not.toHaveBeenCalled()
  })

  it('reports a permanent failure after the single retry is exhausted', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter({ retryDelayMs: 10 })
    const onError = vi.fn()

    adapter.speak('Question', 'en-US', { onEnd: vi.fn(), onError })
    await flushMicrotasks()
    browser.utterances[0]?.onerror?.({ error: 'synthesis-failed' })
    await vi.advanceTimersByTimeAsync(10)
    browser.utterances[1]?.onerror?.({ error: 'synthesis-failed' })
    expect(browser.utterances).toHaveLength(2)
    expect(onError).toHaveBeenCalledWith('synthesis-failed')
  })

  it('never substitutes an English voice for a missing Telugu voice', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter({ voiceDiscoveryTimeoutMs: 40 })
    const onError = vi.fn()

    adapter.speak('Telugu question', 'te-IN', { onEnd: vi.fn(), onError })
    await flushMicrotasks()
    expect(browser.utterances).toHaveLength(0)
    await vi.advanceTimersByTimeAsync(40)
    expect(onError).toHaveBeenCalledWith('voice-unavailable')
    expect(browser.utterances).toHaveLength(0)
  })

  it('times out playback, retries once, and fails cleanly if the retry also times out', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter({
      retryDelayMs: 10,
      startTimeoutMs: 20,
      playbackTimeoutMs: 25,
    })
    const onError = vi.fn()

    adapter.speak('Question', 'en-US', { onEnd: vi.fn(), onError })
    await flushMicrotasks()
    browser.utterances[0]?.onstart?.()
    await vi.advanceTimersByTimeAsync(25)
    await vi.advanceTimersByTimeAsync(10)
    expect(browser.utterances).toHaveLength(2)
    await vi.advanceTimersByTimeAsync(20)
    expect(onError).toHaveBeenCalledWith('playback-timeout')
  })

  it('cancels the scheduled retry without reporting a failure', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter({ retryDelayMs: 50 })
    const onEnd = vi.fn()
    const onError = vi.fn()

    adapter.speak('Question', 'en-US', { onEnd, onError })
    await flushMicrotasks()
    browser.utterances[0]?.onerror?.({ error: 'synthesis-failed' })
    adapter.stop()
    await vi.advanceTimersByTimeAsync(50)
    expect(browser.utterances).toHaveLength(1)
    expect(onEnd).not.toHaveBeenCalled()
    expect(onError).not.toHaveBeenCalled()
  })

  it('ignores a late completion callback after playback is stopped', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter()
    const onEnd = vi.fn()

    adapter.speak('Question', 'en-US', { onEnd, onError: vi.fn() })
    await flushMicrotasks()
    const lateEnd = browser.utterances[0]?.onend
    adapter.stop()
    lateEnd?.()

    expect(onEnd).not.toHaveBeenCalled()
  })

  it('does not queue a duplicate utterance for the active question', async () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter()
    const callbacks = { onEnd: vi.fn(), onError: vi.fn() }

    expect(adapter.speak('Question', 'en-US', callbacks)).toEqual({ status: 'pending' })
    await flushMicrotasks()
    expect(adapter.speak('Question', 'en-US', callbacks)).toEqual({ status: 'already-speaking' })
    expect(browser.utterances).toHaveLength(1)
  })

  it('passes the raw final recognition transcript on without number normalization', () => {
    const recognitions: BrowserRecognitionInstance[] = []
    class TestRecognition implements BrowserRecognitionInstance {
      lang = ''
      interimResults = false
      continuous = false
      onresult: ((event: RecognitionResultEvent) => void) | null = null
      onerror: ((event: Event & { error: string }) => void) | null = null
      onend: (() => void) | null = null
      constructor() { recognitions.push(this) }
      start() {}
      stop() {}
      abort() {}
    }
    vi.stubGlobal('window', { SpeechRecognition: TestRecognition })
    const adapter = new BrowserRecognitionAdapter()
    const onResult = vi.fn()
    const transcript = 'five lakh fifty-eight'

    expect(adapter.start('en-US', { onResult, onError: vi.fn(), onEnd: vi.fn() })).toEqual({ status: 'started' })
    const item: RecognitionResultItem = { 0: { transcript }, isFinal: true }
    recognitions.at(-1)?.onresult?.(Object.assign(new Event('result'), { results: [item] }))

    expect(onResult).toHaveBeenCalledWith({ transcript, isFinal: true })
    adapter.cancel()
  })
})
