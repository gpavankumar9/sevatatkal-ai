import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

type MockRecognition = {
  lang: string
  onstart: (() => void) | null
  onerror: ((event: { error: string }) => void) | null
}

type MockUtterance = {
  lang: string
  text: string
  onstart: ((event: SpeechSynthesisEvent) => void) | null
  onend: ((event: SpeechSynthesisEvent) => void) | null
  onerror: ((event: SpeechSynthesisErrorEvent) => void) | null
}

type MockWindow = Window & {
  __mockSpeech: {
    recognitions: MockRecognition[]
    eventOrder: string[]
    permissionDenied: boolean
    synthesisFailures: number
    holdSynthesis: boolean
    activeUtterance: MockUtterance | null
    cancellationCount: number
    emitError: (error: string, recognitionIndex?: number) => void
    finishSynthesis: () => void
    emit: (transcript: string, isFinal?: boolean, recognitionIndex?: number, alternatives?: string[]) => void
  }
}

async function installSpeechMocks(page: Page, options: {
  recognition?: boolean
  synthesis?: boolean
  synthesisFailures?: number
  holdSynthesis?: boolean
  recognitionStartDelayMs?: number
} = {}) {
  await page.addInitScript((config) => {
    type MockResult = { 0: { transcript: string }; length: number; isFinal: boolean }
    type MockResultEvent = Event & { results: ArrayLike<MockResult> }
    type MockErrorEvent = Event & { error: string }
    const host = window as MockWindow
    host.__mockSpeech = {
      recognitions: [],
      eventOrder: [],
      permissionDenied: false,
      synthesisFailures: config.synthesisFailures,
      holdSynthesis: config.holdSynthesis,
      activeUtterance: null,
      cancellationCount: 0,
      emitError: () => undefined,
      finishSynthesis: () => undefined,
      emit: () => undefined,
    }
    host.__mockSpeech.finishSynthesis = () => {
      const utterance = host.__mockSpeech.activeUtterance
      if (!utterance) return
      host.__mockSpeech.activeUtterance = null
      utterance.onstart?.(new Event('start') as SpeechSynthesisEvent)
      utterance.onend?.(new Event('end') as SpeechSynthesisEvent)
    }

    if (config.recognition) {
      class MockRecognition {
        lang = ''
        interimResults = false
        continuous = false
        onstart: (() => void) | null = null
        onresult: ((event: MockResultEvent) => void) | null = null
        onerror: ((event: MockErrorEvent) => void) | null = null
        onend: (() => void) | null = null

        constructor() {
          host.__mockSpeech.recognitions.push(this as MockRecognition)
        }

        start() {
          host.__mockSpeech.eventOrder.push('recognition-start')
          document.documentElement.dataset.recognitionLanguage = this.lang
          if (host.__mockSpeech.permissionDenied) {
            window.setTimeout(() => {
              this.onerror?.({ error: 'not-allowed' } as MockErrorEvent)
              this.onend?.()
            }, 0)
          } else if (config.recognitionStartDelayMs === 0) {
            this.onstart?.()
          } else {
            window.setTimeout(() => this.onstart?.(), config.recognitionStartDelayMs)
          }
        }

        stop() { this.onend?.() }
        abort() {
          host.__mockSpeech.eventOrder.push('recognition-abort')
          this.onend?.()
        }
      }

      Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })
      host.__mockSpeech.emit = (transcript, isFinal = true, recognitionIndex = host.__mockSpeech.recognitions.length - 1, alternatives = []) => {
        const recognition = host.__mockSpeech.recognitions[recognitionIndex] as MockRecognition & {
          onresult: ((event: MockResultEvent) => void) | null
        }
        if (!recognition) return
        const result = Object.assign([transcript, ...alternatives].map((value) => ({ transcript: value })), { isFinal })
        recognition.onresult?.({ results: [result] } as unknown as MockResultEvent)
      }
      host.__mockSpeech.emitError = (error, recognitionIndex = host.__mockSpeech.recognitions.length - 1) => {
        const recognition = host.__mockSpeech.recognitions[recognitionIndex] as MockRecognition
        recognition?.onerror?.({ error })
      }
    } else {
      Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined })
      Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: undefined })
    }

    if (config.synthesis) {
      class MockUtterance {
        lang = ''
        voice: SpeechSynthesisVoice | null = null
        onstart: ((event: SpeechSynthesisEvent) => void) | null = null
        onend: ((event: SpeechSynthesisEvent) => void) | null = null
        onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
        constructor(public text: string) {}
      }

      const synth = window.speechSynthesis
      const voices = ['en-US', 'te-IN', 'hi-IN'].map((lang) => ({
        name: `Mock ${lang}`,
        lang,
        voiceURI: `mock-${lang}`,
        localService: true,
        default: false,
      }))
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance })
      Object.defineProperty(synth, 'getVoices', { configurable: true, value: () => voices })
      Object.defineProperty(synth, 'cancel', {
        configurable: true,
        value: () => {
          host.__mockSpeech.cancellationCount++
          host.__mockSpeech.activeUtterance = null
        },
      })
      Object.defineProperty(synth, 'speak', {
        configurable: true,
        value: (utterance: MockUtterance) => {
          host.__mockSpeech.eventOrder.push('synthesis-start')
          document.documentElement.dataset.spokenLanguage = utterance.lang
          document.documentElement.dataset.spokenQuestion = utterance.text
          host.__mockSpeech.activeUtterance = utterance
          if (host.__mockSpeech.holdSynthesis) return
          if (host.__mockSpeech.synthesisFailures > 0) {
            host.__mockSpeech.synthesisFailures--
            window.setTimeout(() => utterance.onerror?.({ error: 'synthesis-failed' } as SpeechSynthesisErrorEvent), 0)
            return
          }
          window.setTimeout(() => {
            utterance.onstart?.(new Event('start') as SpeechSynthesisEvent)
            utterance.onend?.(new Event('end') as SpeechSynthesisEvent)
            if (host.__mockSpeech.activeUtterance === utterance) host.__mockSpeech.activeUtterance = null
          }, 0)
        },
      })
    } else {
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: undefined })
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: undefined })
    }
  }, {
    recognition: options.recognition !== false,
    synthesis: options.synthesis !== false,
    synthesisFailures: options.synthesisFailures ?? 0,
    holdSynthesis: options.holdSynthesis ?? false,
    recognitionStartDelayMs: options.recognitionStartDelayMs ?? 0,
  })
}

async function answerAllByVoice(page: Page, language: string, answers: string[]) {
  let activeRecognitionCount = 0
  for (const [index, answer] of answers.entries()) {
    if (index > 0) {
      await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length))
        .toBeGreaterThan(activeRecognitionCount)
    } else {
      await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length))
        .toBeGreaterThan(0)
    }
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe(language)
    activeRecognitionCount = await page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)
    await page.evaluate((value) => (window as MockWindow).__mockSpeech.emit(value, true), answer)
  }
}

async function chooseVoiceEntry(page: Page, name = 'Start voice conversation') {
  await page.getByRole('button', { name, exact: true }).click()
}

async function chooseTextEntry(page: Page, name = 'Type answers') {
  await page.getByRole('button', { name, exact: true }).click()
}

test('English voice conversation accepts final results and ignores stale events', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.spokenLanguage)).toBe('en-US')
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe('en-US')
  expect(await page.evaluate(() => (window as MockWindow).__mockSpeech.eventOrder.slice(0, 2)))
    .toEqual(['synthesis-start', 'recognition-start'])

  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('interim name', false))
  await expect(page.locator('.conversation-progress')).toContainText('0 / 8')
  const firstRecognition = await page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length - 1)
  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('Alex Example', true))
  await expect(page.getByRole('heading', { name: 'What is your date of birth? Use DD-MM-YYYY, for example 14-02-1992.' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length))
    .toBeGreaterThan(firstRecognition + 1)
  const speechOrder = await page.evaluate(() => (window as MockWindow).__mockSpeech.eventOrder)
  expect(speechOrder.lastIndexOf('recognition-abort')).toBeLessThan(speechOrder.lastIndexOf('synthesis-start'))

  await page.evaluate((index) => (window as MockWindow).__mockSpeech.emit('stale answer', true, index), firstRecognition)
  await expect(page.locator('.conversation-progress')).toContainText('1 / 8')
  await answerAllByVoice(page, 'en-US', ['1992-02-14', 'Woman', '17', 'Demo District', '000000', 'Boston', '0'])
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations).toEqual([])
})

test('Telugu PIN recovery keeps incomplete speech pending and offers text fallback', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await page.getByLabel('Interface language').selectOption('te-IN')
  await page.locator('.public-entry-options').getByRole('button').nth(1).click()
  await expect(page.getByRole('heading', { name: 'మీ పూర్తి పేరు ఏమిటి?' })).toBeVisible()
  await answerAllByVoice(page, 'te-IN', ['మీరా ఉదాహరణ', '14-02-1992', 'మహిళ', '17', 'నమూనా జిల్లా'])

  const englishPinRecognition = page.locator('.pin-recognition-option input')
  await expect(englishPinRecognition).toBeVisible()
  await englishPinRecognition.check()
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe('en-US')

  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('5,58', true))
  await expect(page.locator('.conversation-status')).toContainText('ఈ పిన్ కోడ్ పూర్తి కాలేదు')
  await expect(page.locator('.conversation-progress')).toContainText('5 / 8')

  const pinInput = page.getByLabel('మీ సమాధానం')
  await expect(pinInput).toBeVisible()
  await expect(pinInput).toHaveAttribute('inputmode', 'numeric')
  await pinInput.fill('500058')
  await page.getByRole('button', { name: 'కొనసాగించండి' }).click()
  await expect(page.getByRole('heading', { name: 'మీరు ఎక్కడ నివసిస్తున్నారు? నగరం లేదా పట్టణం పేరు చాలు.' })).toBeVisible()
  await expect(page.locator('.conversation-progress')).toContainText('6 / 8')
})

test('PIN text fallback exposes a numeric keyboard and rejects short values without padding', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await answerAllByVoice(page, 'en-US', ['Alex Example', '1992-02-14', 'Woman', '17', 'Demo District'])
  await page.getByRole('button', { name: 'Switch to text' }).click()

  const pinInput = page.getByLabel('Your answer')
  await expect(pinInput).toHaveAttribute('inputmode', 'numeric')
  await expect(pinInput).toHaveAttribute('type', 'text')
  await pinInput.fill('558')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.conversation-status')).toContainText('That PIN was incomplete or unclear')
  await expect(page.locator('.conversation-progress')).toContainText('5 / 8')
  await expect(pinInput).toHaveValue('558')

  await pinInput.fill('000058')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'Where do you live? A city or town is enough.' })).toBeVisible()
})

test('recoverable synthesis failure retries once before automatically listening', async ({ page }) => {
  await installSpeechMocks(page, { synthesisFailures: 1 })
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)

  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBeGreaterThan(0)
  const starts = await page.evaluate(() =>
    (window as MockWindow).__mockSpeech.eventOrder.filter((item) => item === 'synthesis-start').length,
  )
  expect(starts).toBe(2)
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe('en-US')
  expect(await page.locator('.conversation-progress').innerText()).toContain('0 / 8')
})

test('playback guard prevents microphone overlap and exposes mobile speech diagnostics', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await installSpeechMocks(page, { holdSynthesis: true })
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)

  await expect.poll(() => page.evaluate(() =>
    (window as MockWindow).__mockSpeech.eventOrder.filter((item) => item === 'synthesis-start').length,
  )).toBe(1)
  await expect(page.getByRole('button', { name: 'Repeat question' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeDisabled()
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(0)

  const diagnostics = page.locator('.speech-diagnostics')
  await diagnostics.locator('summary').click()
  await expect(diagnostics).toContainText('Voice count')
  await expect(diagnostics).toContainText('Available voice languages')

  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.cancellationCount)).toBeGreaterThan(0)
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible()
  await expect.poll(() => page.evaluate(() =>
    (window as MockWindow).__mockSpeech.eventOrder.filter((item) => item === 'recognition-start').length,
  )).toBe(0)
})

test('Telugu conversation keeps output language separate', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await page.getByLabel('Interface language').selectOption('te-IN')
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')
  await chooseVoiceEntry(page, 'వాయిస్ సంభాషణ ప్రారంభించండి')
  await expect(page.getByRole('heading', { name: 'మీ పూర్తి పేరు ఏమిటి?' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.spokenLanguage)).toBe('te-IN')
  await answerAllByVoice(page, 'te-IN', ['కల్పిత పేరు', '1992-02-14', 'Woman', '17', 'Demo District', '000000', 'హైదరాబాద్', '0'])
  await expect(page.getByRole('heading', { name: 'మీ సమాధానాలను పరిశీలించండి' })).toBeVisible()
  await expect(page.locator('.conversation-heading')).toContainText('పత్రం అవుట్‌పుట్ భాష: English')
})

test('Hindi conversation respects the selected language', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await page.getByLabel('Interface language').selectOption('hi-IN')
  await chooseVoiceEntry(page, 'आवाज़ से बातचीत शुरू करें')
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi-IN')
  await expect(page.getByRole('heading', { name: 'आपका पूरा नाम क्या है?' })).toBeVisible()
  await answerAllByVoice(page, 'hi-IN', ['काल्पनिक नाम', '1992-02-14', 'Woman', '17', 'Demo District', '000000', 'जयपुर', '0'])
  await expect(page.getByRole('heading', { name: 'अपने उत्तरों की समीक्षा करें' })).toBeVisible()
})

test('microphone permission denial switches to text input', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await page.evaluate(() => { (window as MockWindow).__mockSpeech.permissionDenied = true })
  await chooseVoiceEntry(page)
  await expect(page.getByRole('status')).toContainText('Microphone permission was denied')
  await expect(page.getByLabel('Your answer')).toBeVisible()
})

test('unsupported recognition keeps the text-only workflow available', async ({ page }) => {
  await installSpeechMocks(page, { recognition: false })
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect(page.getByRole('status')).toContainText('Speech recognition is unavailable')
  await page.getByLabel('Your answer').fill('Fictional Person')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'What is your date of birth? Use DD-MM-YYYY, for example 14-02-1992.' })).toBeVisible()
})

test('unsupported speech playback still allows tap-to-speak', async ({ page }) => {
  await installSpeechMocks(page, { synthesis: false })
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect(page.getByRole('status')).toContainText('No matching voice or local recording is available')
  await expect(page.getByLabel('Your answer')).toBeVisible()
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBeGreaterThan(0)
  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('Fictional Person', true))
  await expect(page.getByRole('heading', { name: 'What is your date of birth? Use DD-MM-YYYY, for example 14-02-1992.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeVisible()
})

test('permanent playback failure exposes text and tap-to-speak without losing the question', async ({ page }) => {
  await installSpeechMocks(page, { synthesisFailures: 2 })
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect(page.getByRole('status')).toContainText('No matching voice or local recording is available')
  await expect(page.locator('.current-question h2')).toContainText('What is your full name?')
  await expect(page.getByLabel('Your answer')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeEnabled()

  await page.getByLabel('Your answer').fill('Fictional Voice Recovery')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.conversation-progress')).toContainText('1 / 8')
  await expect(page.locator('.current-question h2')).toContainText('date of birth')
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBeGreaterThan(0)
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.spokenQuestion)).toContain('date of birth')
})

test('preparing state waits for the delayed browser recognition start event', async ({ page }) => {
  await installSpeechMocks(page, { recognitionStartDelayMs: 900 })
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)

  await expect(page.getByRole('status')).toContainText('Preparing the microphone')
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(1)
  await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeDisabled()
  await expect(page.getByRole('status')).toContainText('Listening')
})

test('no-speech recognition retries once and then offers text recovery', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(1)

  await page.evaluate(() => (window as MockWindow).__mockSpeech.emitError('no-speech'))
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(2)
  await page.evaluate(() => (window as MockWindow).__mockSpeech.emitError('no-speech'))
  await expect(page.getByRole('status')).toContainText('I still could not hear an answer')
  await expect(page.getByLabel('Your answer')).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(2)
})

test('switching language during a voice turn cancels the old turn before the next handoff', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(1)
  await page.getByLabel('Interface language').selectOption('te-IN')

  await expect(page.locator('.current-question h2')).toContainText('మీ పూర్తి పేరు')
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.spokenLanguage)).toBe('te-IN')
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe('te-IN')
})

test('voice amount normalization confirms what was heard and understood', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await answerAllByVoice(page, 'en-US', [
    'Fictional Person', '14-02-1992', 'Woman', '17', 'Demo District', '000000', 'Boston',
  ])
  await expect(page.locator('.current-question h2')).toContainText('annual income amount')
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBeGreaterThan(7)
  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('eighty thousand rupees', true))
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  await expect(page.locator('.conversation-heading')).toContainText('Heard: “eighty thousand rupees”. Understood: “₹80,000”.')
})

test('invalid voice answers preserve the transcript for correction without an automatic retry loop', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await answerAllByVoice(page, 'en-US', [
    'Fictional Person', '14-02-1992', 'Woman', '17', 'Demo District', '000000', 'Boston',
  ])
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBeGreaterThan(7)
  const recognitionCount = await page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)
  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('roughly eighty grand', true))
  await expect(page.getByLabel('Your answer')).toHaveValue('roughly eighty grand')
  await expect(page.locator('.current-question > p[role="status"]')).toContainText('I could not reliably understand that amount')
  await expect(page.locator('.current-question h2')).toContainText('annual income amount')
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(recognitionCount)
})

test('pause and resume restart voice for the current unanswered question', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe('en-US')
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('status')).toContainText('Conversation paused')
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBeGreaterThan(1)
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.recognitionLanguage)).toBe('en-US')
  await expect(page.getByRole('heading', { name: 'What is your full name?' })).toBeVisible()
})

test('repeat cancels current recognition before replaying the active question', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await chooseVoiceEntry(page)
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(1)
  await page.getByRole('button', { name: 'Repeat question' }).click()

  await expect.poll(() => page.evaluate(() =>
    (window as MockWindow).__mockSpeech.eventOrder.filter((item) => item === 'synthesis-start').length,
  )).toBe(2)
  await expect.poll(() => page.evaluate(() => (window as MockWindow).__mockSpeech.recognitions.length)).toBe(2)
  await page.evaluate((index) => (window as MockWindow).__mockSpeech.emit('stale answer', true, index), 0)
  await expect(page.locator('.conversation-progress')).toContainText('0 / 8')
  await page.evaluate(() => (window as MockWindow).__mockSpeech.emit('Fictional Person', true))
  await expect(page.locator('.current-question h2')).toContainText('date of birth')
})

test('correcting a previous text answer returns to the next unanswered question', async ({ page }) => {
  await page.goto('/apply/demo')
  await chooseTextEntry(page)
  await page.getByLabel('Your answer').fill('First Example')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.getByRole('button', { name: 'Correct previous answer' }).click()
  await expect(page.getByRole('heading', { name: 'What is your full name?' })).toBeVisible()
  await expect(page.getByLabel('Your answer')).toHaveValue('First Example')
  await page.getByLabel('Your answer').fill('Corrected Example')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'What is your date of birth? Use DD-MM-YYYY, for example 14-02-1992.' })).toBeVisible()
  await expect(page.locator('.conversation-progress')).toContainText('1 / 8')
})

test('changing conversation language updates the live question without changing document language', async ({ page }) => {
  await page.goto('/apply/demo')
  await page.getByLabel('Interface language').selectOption('hi-IN')
  await chooseTextEntry(page, 'उत्तर टाइप करें')
  await expect(page.getByRole('heading', { name: 'आपका पूरा नाम क्या है?' })).toBeVisible()
  await expect(page.locator('.conversation-heading')).toContainText('दस्तावेज़ की आउटपुट भाषा: English')
})

test('refresh clears the fictional session and mobile layout remains usable', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/apply/demo')
  await chooseTextEntry(page)
  await page.getByLabel('Your answer').fill('Private fictional draft')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { name: 'What is your date of birth? Use DD-MM-YYYY, for example 14-02-1992.' })).toBeVisible()
  await page.getByRole('button', { name: 'Reset sample' }).click()
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()
  await chooseTextEntry(page)
  await expect(page.getByLabel('Your answer')).toHaveValue('')
  await page.getByLabel('Your answer').fill('Private fictional draft')
  await page.getByRole('button', { name: 'Continue' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()
  await chooseTextEntry(page)
  await expect(page.getByLabel('Your answer')).toHaveValue('')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  expect(overflow).toBe(false)
  await page.screenshot({ path: testInfo.outputPath('sevatatkal-conversation-mobile.png'), fullPage: true })
})

test('known public form remains gated and unknown application ids do not open the demo', async ({ page }) => {
  await page.goto('/apply/in-telangana-income-certificate')
  await expect(page.getByText(/not available for guided completion/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start voice conversation' })).toHaveCount(0)
  await page.goto('/apply/not-a-real-application')
  await expect(page.getByText('This application route does not exist.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start voice conversation' })).toHaveCount(0)
})
