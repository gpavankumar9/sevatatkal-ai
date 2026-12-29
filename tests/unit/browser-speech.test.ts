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
    setVoicesSilently(next: SpeechSynthesisVoice[]) {
      voices = next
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

  it('uses the language fallback immediately and selects a delayed matching voice on retry', async () => {
    const browser = setSpeechGlobals()
    const adapter = new BrowserSynthesisAdapter({ retryDelayMs: 10 })
    const lifecycle: string[] = []
    const result = adapter.speak('Telugu question', 'te-IN', {
      onVoiceDetected: (voice) => lifecycle.push(`voice:${voice.lang}`),
      onDiagnostic: (event) => lifecycle.push(event.event),
      onStart: () => lifecycle.push('started'),
      onEnd: () => lifecycle.push('completed'),
      onError: (error) => lifecycle.push(`failed:${error}`),
    })

    expect(result).toEqual({ status: 'pending' })
    expect(browser.utterances).toHaveLength(1)
    expect(browser.utterances[0]?.lang).toBe('te-IN')
    expect(browser.utterances[0]?.voice).toBeNull()
    browser.setVoices([createVoice('te-IN')])
    browser.utterances[0]?.onerror?.({ error: 'synthesis-failed' })
    await vi.advanceTimersByTimeAsync(10)
    expect(browser.utterances).toHaveLength(2)
    expect(browser.utterances[1]?.voice?.lang).toBe('te-IN')
    expect(lifecycle).toContain('voice-discovered')
    expect(lifecycle).toContain('playback-retry')
    browser.utterances[1]?.onstart?.()
    browser.utterances[1]?.onend?.()
    expect(lifecycle).toContain('started')
    expect(lifecycle).toContain('completed')
  })

  it('discovers a delayed voice through bounded polling even without voiceschanged', async () => {
    const browser = setSpeechGlobals()
    const adapter = new BrowserSynthesisAdapter({
      voiceDiscoveryRetryIntervalMs: 10,
      maxVoiceDiscoveryRetries: 5,
      retryDelayMs: 5,
    })
    const events: string[] = []

    adapter.speak('Telugu question', 'te-IN', {
      onDiagnostic: (event) => events.push(event.event),
      onEnd: vi.fn(),
      onError: vi.fn(),
    })
    browser.setVoicesSilently([createVoice('te-IN')])
    await vi.advanceTimersByTimeAsync(10)
    browser.utterances[0]?.onerror?.({ error: 'synthesis-failed' })
    await vi.advanceTimersByTimeAsync(5)

    expect(events).toContain('voice-discovered')
    expect(browser.utterances).toHaveLength(2)
    expect(browser.utterances[1]?.voice?.lang).toBe('te-IN')
  })

  it.each([
    { requested: 'en-US' as const, offered: 'en-IN', selected: 'en-IN' },
    { requested: 'en-US' as const, offered: 'en-GB', selected: 'en-GB' },
    { requested: 'en-US' as const, offered: 'en-US', selected: 'en-US' },
    { requested: 'te-IN' as const, offered: 'te-IN', selected: 'te-IN' },
    { requested: 'hi-IN' as const, offered: 'hi-IN', selected: 'hi-IN' },
  ])('matches same-language voice $offered for $requested', ({ requested, offered, selected }) => {
    const browser = setSpeechGlobals([createVoice(offered)])
    const adapter = new BrowserSynthesisAdapter()

    adapter.speak('Question', requested, { onEnd: vi.fn(), onError: vi.fn() })

    expect(browser.utterances[0]?.voice?.lang).toBe(selected)
  })

  it('prefers an exact regional tag over other same-language voices', () => {
    const browser = setSpeechGlobals([createVoice('en-IN'), createVoice('en-US'), createVoice('en-GB')])
    const adapter = new BrowserSynthesisAdapter()

    adapter.speak('Question', 'en-US', { onEnd: vi.fn(), onError: vi.fn() })

    expect(browser.utterances[0]?.voice?.lang).toBe('en-US')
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

  it('never assigns a known wrong-language voice to the native language fallback', () => {
    const browser = setSpeechGlobals([createVoice('en-US')])
    const adapter = new BrowserSynthesisAdapter()
    const onError = vi.fn()

    adapter.speak('Telugu question', 'te-IN', { onEnd: vi.fn(), onError })
    expect(browser.utterances).toHaveLength(1)
    expect(browser.utterances[0]?.lang).toBe('te-IN')
    expect(browser.utterances[0]?.voice).toBeNull()
    expect(onError).not.toHaveBeenCalled()
  })

  it('retries native language fallback once after playback failure without logging question text', async () => {
    const browser = setSpeechGlobals()
    const adapter = new BrowserSynthesisAdapter({ retryDelayMs: 10 })
    const diagnostics: Array<Record<string, unknown>> = []
    const onError = vi.fn()
    const privateQuestion = 'Fictional applicant secret question'

    adapter.speak(privateQuestion, 'te-IN', {
      onDiagnostic: (event) => diagnostics.push(event),
      onEnd: vi.fn(),
      onError,
    })
    browser.utterances[0]?.onerror?.({ error: 'synthesis-failed' })
    await vi.advanceTimersByTimeAsync(10)
    browser.utterances[1]?.onerror?.({ error: 'synthesis-failed' })

    expect(browser.utterances).toHaveLength(2)
    expect(browser.utterances.every((utterance) => utterance.lang === 'te-IN' && utterance.voice === null)).toBe(true)
    expect(onError).toHaveBeenCalledWith('synthesis-failed')
    expect(JSON.stringify(diagnostics)).not.toContain(privateQuestion)
    expect(diagnostics.every((event) => !('text' in event) && !('transcript' in event))).toBe(true)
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
      onstart: (() => void) | null = null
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
    const onStart = vi.fn()
    const transcript = 'five lakh fifty-eight'

    expect(adapter.start('en-US', { onResult, onStart, onError: vi.fn(), onEnd: vi.fn() })).toEqual({ status: 'started' })
    const item: RecognitionResultItem = { 0: { transcript }, length: 1, isFinal: true }
    recognitions.at(-1)?.onresult?.(Object.assign(new Event('result'), { results: [item] }))

    expect(onResult).toHaveBeenCalledWith({ transcript, alternatives: [transcript], isFinal: true })
    adapter.cancel()
  })

  it('reports readiness only after the browser recognition start event and retains result alternatives', () => {
    const recognitions: BrowserRecognitionInstance[] = []
    class TestRecognition implements BrowserRecognitionInstance {
      lang = ''
      interimResults = false
      continuous = false
      onstart: (() => void) | null = null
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
    const callbacks = { onResult: vi.fn(), onStart: vi.fn(), onError: vi.fn(), onEnd: vi.fn() }
    adapter.start('hi-IN', callbacks)
    const recognition = recognitions.at(-1)
    expect(callbacks.onStart).not.toHaveBeenCalled()
    recognition?.onstart?.()
    expect(callbacks.onStart).toHaveBeenCalledOnce()

    const results = [[
      { transcript: '558' },
      { transcript: 'five lakh fifty-eight' },
    ]].map((alternatives) => Object.assign(alternatives, { isFinal: true }))
    recognition?.onresult?.(Object.assign(new Event('result'), { results }))
    expect(callbacks.onResult).toHaveBeenCalledWith({
      transcript: '558',
      alternatives: ['558', 'five lakh fifty-eight'],
      isFinal: true,
    })
    adapter.cancel()
  })
})
