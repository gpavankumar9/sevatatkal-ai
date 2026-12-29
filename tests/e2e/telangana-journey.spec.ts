import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PDFDocument } from 'pdf-lib'

type MockSpeechState = {
  recognitions: Array<{ lang: string; onresult: ((event: Event & { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null }>
  emit: (transcript: string) => void
}

type MockSpeechWindow = Window & { __telanganaSpeech: MockSpeechState }

const languageSamples = [
  { language: 'English', sampleTitle: 'English fictional information card', ocrLanguage: 'English' },
  { language: 'Telugu', sampleTitle: 'Telugu fictional information card', ocrLanguage: 'Telugu' },
  { language: 'Hindi', sampleTitle: 'Hindi fictional information card', ocrLanguage: 'Hindi' },
] as const

async function loadFictionalSample(page: import('@playwright/test').Page, title: string) {
  let sample = page.locator('.public-document-samples li').filter({ hasText: title })
  if (!await sample.isVisible()) {
    await page.locator('.public-document-advanced summary').click()
    sample = page.locator('.public-document-samples li').filter({ hasText: title })
  }
  await sample.getByRole('button').first().click()
}

async function enterFictionalJourney(page: import('@playwright/test').Page) {
  await page.goto('/dev/telangana-demo')
  await expect(page.getByRole('heading', { name: 'Telangana fictional development walk-through' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue to fictional test' })).toBeDisabled()
  await page.getByRole('checkbox', { name: /I understand this is a fictional prototype test/ }).check()
  await page.getByRole('button', { name: 'Continue to fictional test' }).click()
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()
}

async function completeFictionalTextConversation(page: import('@playwright/test').Page) {
  const answers: Array<[string, string]> = [
    ['gender', 'Woman'],
    ['date of birth', '1992-02-14'],
    ['locality', 'Fictional locality'],
    ['district', 'Fictional district'],
    ['pin code', '123456'],
    ['name of the parent making the declaration', 'Fictional first name'],
    ['name of the person named as the beneficiary', 'Fictional second name'],
    ['mandal', 'Fictional mandal'],
    ['ward or village', 'Village'],
    ['house number', '12-3'],
    ['ration card number', 'TEST-000'],
    ['ration card type', 'Pink'],
    ['annual income in rupees', '0'],
    ['annual income in words', 'zero'],
    ['what is this certificate needed for', 'Fictional evaluation'],
    ['income from land or buildings', 'no'],
    ['income from a business', 'no'],
    ['combined salary income', 'no'],
    ['daily-wage work', 'no'],
    ['another source', 'no'],
  ]

  for (let count = 0; count < answers.length; count++) {
    const question = page.locator('.current-question h2')
    if (await question.count() === 0) break
    const prompt = (await question.innerText()).toLowerCase()
    const answer = answers.find(([needle]) => prompt.includes(needle))
    if (!answer) throw new Error(`No fictional test answer is defined for: ${prompt}`)
    const choices = page.getByRole('group', { name: 'Your answer', exact: true })
    if (await choices.count()) await choices.getByRole('radio', { name: new RegExp(`^${answer[1]}$`, 'i') }).check()
    else await page.getByLabel('Your answer').fill(answer[1])
    await page.getByRole('button', { name: 'Continue' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
}

for (const fixture of languageSamples) {
  test(`Telangana walk-through maps actual ${fixture.language} OCR into the shared session`, async ({ page }, testInfo) => {
    test.setTimeout(300_000)
    if (fixture.language === 'Telugu') await page.setViewportSize({ width: 390, height: 844 })
    await enterFictionalJourney(page)

    if (fixture.language === 'English') {
      await page.screenshot({ path: testInfo.outputPath('telangana-2c2-entry.png'), fullPage: true })
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }

    await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
    await expect(page.getByRole('heading', { name: 'Scan or upload a sample document' })).toBeVisible()
    await loadFictionalSample(page, fixture.sampleTitle)
    await expect(page.getByRole('status')).toContainText('Sample ready.', { timeout: 30_000 })
    await expect(page.getByLabel('English', { exact: true })).toBeChecked()
    await expect(page.getByLabel(fixture.ocrLanguage, { exact: true })).toBeChecked()
    await page.getByRole('button', { name: 'Extract and review fields' }).click()
    await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
    await expect(page.getByText('Use fictional sample documents only.', { exact: false })).toBeVisible()
    expect(await page.locator('.public-document-field-group').count()).toBeGreaterThan(0)

    if (fixture.language === 'English') {
      await page.screenshot({ path: testInfo.outputPath('telangana-2c2-document-review.png'), fullPage: true })
      expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
    }

    await page.getByRole('button', { name: 'Accept reviewed information and continue' }).click()
    await expect(page.locator('.current-question h2')).toBeVisible()
    const progress = await page.locator('.conversation-progress strong').innerText()
    const [completed] = progress.split('/').map((value) => Number(value.trim()))
    expect(completed).toBeGreaterThan(0)
    await expect(page.getByRole('button', { name: 'Type answers' })).toHaveCount(0)
    if (fixture.language === 'English') {
      await page.screenshot({ path: testInfo.outputPath('telangana-2c2-conversation.png'), fullPage: true })
    }
    await completeFictionalTextConversation(page)
    await page.getByRole('button', { name: 'Confirm fictional test record' }).click()
    await expect(page.getByRole('heading', { name: 'Sample reviewed' })).toBeVisible()
    const readMetric = async (label: string) => Number((await page.getByText(label, { exact: true }).locator('..').innerText()).split('\n').pop())
    const acceptedFields = await readMetric('Document values accepted')
    const questionsAvoided = await readMetric('Questions avoided')
    const detectedIssues = await readMetric('Errors or conflicts detected')
    const acceptedOcrValues = await page.locator('.answer-review > div').evaluateAll((rows) => rows.map((row) => {
      const field = row.querySelector('dt')?.textContent?.trim() ?? ''
      const values = [...row.querySelectorAll('dd')].map((item) => item.textContent?.trim() ?? '')
      return { field, value: values[0] ?? '', source: values[1] ?? '' }
    }).filter((row) => row.source === 'Document suggestion').map((row) => `${row.field}=${row.value}`))
    expect(acceptedFields).toBeGreaterThan(0)
    expect(questionsAvoided).toBeLessThanOrEqual(acceptedFields)
    console.log(`[Increment 2C.2] ${fixture.language} OCR: ${acceptedFields} fields accepted; ${questionsAvoided} questions avoided; ${detectedIssues} conflicts or invalid values detected.`)
    console.log(`[Increment 2C.2] ${fixture.language} accepted OCR values: ${acceptedOcrValues.join('; ')}`)
    if (fixture.language === 'English') {
      await page.screenshot({ path: testInfo.outputPath('telangana-2c2-final-review.png'), fullPage: true })
      const diagnostic = page.getByRole('region', { name: 'Fictional draft PDF preview' })
      await expect(diagnostic).toBeVisible()
      await page.getByRole('button', { name: 'Scan another document' }).click()
      await expect(diagnostic).toHaveCount(0)
      await loadFictionalSample(page, 'English fictional information card')
      await page.getByRole('button', { name: 'Extract and review fields' }).click()
      await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
      await expect(page.getByRole('button', { name: 'Continue without document' })).toHaveCount(1)
      await page.getByRole('radio', { name: 'Choose this value' }).first().check()
      await page.getByRole('button', { name: 'Accept reviewed information and continue' }).click()
      await expect(diagnostic).toHaveCount(0)
    }
  })
}

test('Telangana entry supports optional text-only and accessible mobile use', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await enterFictionalJourney(page)
  await page.screenshot({ path: testInfo.outputPath('telangana-2c2-mobile-entry.png'), fullPage: true })
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
  await page.getByRole('button', { name: 'Type answers' }).click()
  const choices = page.getByRole('group', { name: 'Your answer', exact: true })
  if (await choices.count()) await choices.getByRole('radio').first().check()
  else await page.getByLabel('Your answer').fill('Fictional locality')
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.locator('.current-question h2')).toContainText('date of birth')
})

test('confirmed review controls clear after editing, language change and reset', async ({ page }) => {
  await enterFictionalJourney(page)
  await page.getByRole('button', { name: 'Type answers' }).click()
  await completeFictionalTextConversation(page)
  await page.getByRole('button', { name: 'Confirm fictional test record' }).click()

  const diagnostic = page.getByRole('region', { name: 'Fictional draft PDF preview' })
  await expect(diagnostic).toBeVisible()
  await page.getByRole('button', { name: 'Edit answer' }).click()
  await expect(diagnostic).toHaveCount(0)
  await page.getByRole('button', { name: 'Confirm fictional test record' }).click()
  await expect(diagnostic).toBeVisible()

  await page.getByLabel('Interface language').selectOption('te-IN')
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')
  await expect(page.getByRole('heading', { name: 'మీ సమాధానాలను పరిశీలించండి' })).toBeVisible()
  await expect(diagnostic).toHaveCount(0)
  await page.getByRole('button', { name: 'నమూనాను రీసెట్ చేయండి' }).click()
  await expect(page.getByRole('heading', { name: 'ఎలా ప్రారంభించాలో ఎంచుకోండి' })).toBeVisible()
  await expect(page.getByText('Fictional first name')).toHaveCount(0)
})

test('Telangana voice starts only after activation and accepts mocked speech', async ({ page }) => {
  await page.addInitScript(() => {
    type ResultEvent = Event & { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }
    type RecognitionError = Event & { error: string }
    const host = window as MockSpeechWindow
    host.__telanganaSpeech = { recognitions: [], emit: () => undefined }

    class MockRecognition {
      lang = ''
      onresult: ((event: ResultEvent) => void) | null = null
      onerror: ((event: RecognitionError) => void) | null = null
      onend: (() => void) | null = null
      constructor() { host.__telanganaSpeech.recognitions.push(this) }
      start() { document.documentElement.dataset.telRecognitionLanguage = this.lang }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }

    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })
    host.__telanganaSpeech.emit = (transcript) => {
      const recognition = host.__telanganaSpeech.recognitions.at(-1)
      const result = Object.assign([{ transcript }], { isFinal: true })
      recognition?.onresult?.({ results: [result] } as unknown as ResultEvent)
    }

    class MockUtterance {
      lang = ''
      voice: SpeechSynthesisVoice | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      constructor(public text: string) {}
    }
    const synthesis = window.speechSynthesis
    const voices = [{ name: 'Mock English', lang: 'en-US', voiceURI: 'mock-en', localService: true, default: true }]
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance })
    Object.defineProperty(synthesis, 'getVoices', { configurable: true, value: () => voices })
    Object.defineProperty(synthesis, 'cancel', { configurable: true, value: () => undefined })
    Object.defineProperty(synthesis, 'speak', {
      configurable: true,
      value: (utterance: MockUtterance) => window.setTimeout(() => utterance.onend?.(new Event('end') as SpeechSynthesisEvent), 0),
    })
  })

  await enterFictionalJourney(page)
  expect(await page.evaluate(() => (window as MockSpeechWindow).__telanganaSpeech.recognitions.length)).toBe(0)
  await page.getByRole('button', { name: 'Start voice conversation' }).click()
  await expect.poll(() => page.evaluate(() => document.documentElement.dataset.telRecognitionLanguage)).toBe('en-US')
  await page.evaluate(() => (window as MockSpeechWindow).__telanganaSpeech.emit('Woman'))
  await expect(page.locator('.current-question h2')).toContainText('date of birth')
})

test('Telugu voice unavailability keeps text recovery and does not substitute English speech', async ({ page }) => {
  await page.addInitScript(() => {
    const host = window as MockSpeechWindow
    host.__telanganaSpeech = { recognitions: [], emit: () => undefined }

    class MockRecognition {
      lang = ''
      onresult: MockSpeechState['recognitions'][number]['onresult'] = null
      onerror: ((event: Event & { error: string }) => void) | null = null
      onend: (() => void) | null = null
      constructor() { host.__telanganaSpeech.recognitions.push(this) }
      start() { document.documentElement.dataset.telRecognitionLanguage = this.lang }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }

    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })

    class MockUtterance {
      lang = ''
      voice: SpeechSynthesisVoice | null = null
      onstart: ((event: SpeechSynthesisEvent) => void) | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      constructor(public text: string) {}
    }
    const synthesis = window.speechSynthesis
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance })
    Object.defineProperty(synthesis, 'getVoices', {
      configurable: true,
      value: () => [{ name: 'Mock English', lang: 'en-US', voiceURI: 'mock-en', localService: true, default: true }],
    })
    Object.defineProperty(synthesis, 'cancel', { configurable: true, value: () => undefined })
    Object.defineProperty(synthesis, 'speak', {
      configurable: true,
      value: (utterance: MockUtterance) => {
        document.documentElement.dataset.telSpokenLanguage = utterance.lang
        document.documentElement.dataset.telSpokenVoiceLanguage = utterance.voice?.lang ?? 'unassigned'
        const requestCount = Number(document.documentElement.dataset.telSynthesisRequests ?? '0') + 1
        document.documentElement.dataset.telSynthesisRequests = String(requestCount)
        window.setTimeout(
          () => utterance.onerror?.({ error: 'synthesis-failed' } as SpeechSynthesisErrorEvent),
          0,
        )
      },
    })
    Object.defineProperty(window, 'Audio', {
      configurable: true,
      value: class {
        constructor() { document.documentElement.dataset.telLocalAudioCreated = 'true' }
      },
    })
  })

  await enterFictionalJourney(page)
  await page.getByLabel('Interface language').selectOption('te-IN')
  await expect(page.getByText(/Microsoft Edge/)).toBeVisible()
  await page.getByRole('button', { name: 'వాయిస్ సంభాషణ ప్రారంభించండి' }).click()

  await expect(page.getByRole('status')).toContainText('ఈ ప్రశ్నకు సరిపడే వాయిస్ లేదా స్థానిక రికార్డింగ్ లేదు')
  const textAnswer = page.getByLabel('మీ సమాధానం')
  const choiceAnswer = page.getByRole('group', { name: 'మీ సమాధానం', exact: true })
  if (await textAnswer.count()) await expect(textAnswer).toBeVisible()
  else await expect(choiceAnswer).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.dataset.telSpokenLanguage)).toBe('te-IN')
  expect(await page.evaluate(() => document.documentElement.dataset.telSpokenVoiceLanguage)).toBe('unassigned')
  expect(await page.evaluate(() => document.documentElement.dataset.telSynthesisRequests)).toBe('2')
  expect(await page.evaluate(() => (window as MockSpeechWindow).__telanganaSpeech.recognitions.length)).toBe(0)
  expect(await page.evaluate(() => document.documentElement.dataset.telLocalAudioCreated)).toBeUndefined()
  const choices = page.getByRole('group', { name: 'మీ సమాధానం', exact: true })
  if (await choices.count()) await choices.getByRole('radio', { name: 'మహిళ' }).check()
  else await page.getByLabel('మీ సమాధానం').fill('కల్పిత జవాబు')
  await page.getByRole('button', { name: 'కొనసాగించండి' }).click()
  await expect(page.locator('.current-question h2')).toContainText('పుట్టిన తేదీ')
})

test('confirmed fictional journey creates a synthetic fictional PDF preview only', async ({ page }, testInfo) => {
  await enterFictionalJourney(page)
  await page.getByRole('button', { name: 'Type answers' }).click()
  await completeFictionalTextConversation(page)
  await page.getByRole('button', { name: 'Confirm fictional test record' }).click()
  const diagnostic = page.getByRole('region', { name: 'Fictional draft PDF preview' })
  await expect(diagnostic).toBeVisible()
  await expect(diagnostic.getByText('Fictional PDF preview is ready.', { exact: false })).toBeVisible({ timeout: 30_000 })
  await expect(diagnostic.getByRole('link', { name: 'Open PDF to print' })).toBeVisible()
  await expect(diagnostic.getByRole('link', { name: 'Download fictional PDF' })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('telangana-2c2-fictional-pdf-preview.png'), fullPage: true })
  const download = page.waitForEvent('download')
  await diagnostic.getByRole('link', { name: 'Download fictional PDF' }).click()
  const stream = await (await download).createReadStream()
  if (!stream) throw new Error('Synthetic fictional PDF download did not produce a readable file.')
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const output = Buffer.concat(chunks)
  const pdf = await PDFDocument.load(output)
  expect(pdf.getPageCount()).toBeGreaterThan(0)
  expect(pdf.getForm().getFields()).toHaveLength(0)
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const parsed = await getDocument({ data: new Uint8Array(output), useSystemFonts: true }).promise
  const content = await (await parsed.getPage(1)).getTextContent()
  const text = content.items.filter((item) => 'str' in item).map((item) => 'str' in item ? item.str : '').join(' ')
  expect(text).toContain('FICTIONAL DIAGNOSTIC SUMMARY')
  expect(text).toContain('NOT A GOVERNMENT FORM')
})
