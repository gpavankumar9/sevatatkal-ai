import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { PDFDict, PDFDocument, PDFName, PDFRawStream } from 'pdf-lib'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

async function imageFingerprints(path: string): Promise<string[]> {
  const pdf = await PDFDocument.load(await readFile(path))
  const images = pdf.getPage(0).node.Resources()?.lookupMaybe(PDFName.of('XObject'), PDFDict)
  if (!images) return []
  return images.keys().map((key) => {
    const image = images.lookup(key, PDFRawStream)
    const mask = image.dict.lookupMaybe(PDFName.of('SMask'), PDFRawStream)
    const hash = createHash('sha256').update(image.getContents())
    if (mask) hash.update(mask.getContents())
    return hash.digest('hex')
  })
}

test('speech controls use recognition results and reflect language selection', async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      lang = ''
      interimResults = false
      continuous = false
      onstart: (() => void) | null = null
      onresult: ((event: unknown) => void) | null = null
      onerror: ((event: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        this.onstart?.()
        setTimeout(() => this.onresult?.({ results: [{ 0: { transcript: this.lang === 'te-IN' ? 'నమస్కారం' : 'fictional' } }] }), 500)
      }
      stop() { setTimeout(() => this.onend?.(), 100) }
      abort() { this.onend?.() }
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: MockRecognition, configurable: true })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      value: class { lang = ''; voice = null; constructor(public text: string) {} },
      configurable: true,
    })
    Object.defineProperty(window.speechSynthesis, 'getVoices', { value: () => [{ name: 'Test English', lang: 'en-US', localService: true }], configurable: true })
    Object.defineProperty(window.speechSynthesis, 'speak', {
      value: (utterance: SpeechSynthesisUtterance) => { document.documentElement.dataset.spokenLanguage = utterance.lang },
      configurable: true,
    })
  })
  await page.goto('/dev/readiness')
  await expect(page.getByText('Browser recognition API:')).toContainText('Available')
  await expect(page.getByText(/English voice available: Test English/)).toBeVisible()
  await page.getByRole('button', { name: 'Listen to question' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-spoken-language', 'en-US')
  await page.getByRole('button', { name: 'Repeat question' }).click()
  await page.getByRole('button', { name: 'Stop playback' }).click()
  await expect(page.getByText('Playback stopped.')).toBeVisible()
  await page.getByLabel('Speech and PDF test language').selectOption('te-IN')
  await expect(page.getByText('No Telugu speech voice available on this device.')).toBeVisible()
  await expect(page.getByText('మీ పూర్తి పేరు ఏమిటి?')).toBeVisible()
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await expect(page.getByText('Listening…', { exact: true })).toBeVisible()
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('నమస్కారం')
  await page.getByRole('button', { name: 'Stop recognition' }).click()
  await expect(page.getByText('Processing speech…')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeEnabled()
  await page.getByRole('button', { name: 'Clear / reset' }).click()
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('')
})

test('recognition stops after the timeout', async ({ page }) => {
  await page.clock.install()
  await page.addInitScript(() => {
    class MockRecognition {
      onstart: (() => void) | null = null
      start() { this.onstart?.() }
      stop() {}
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: MockRecognition, configurable: true })
  })
  await page.goto('/dev/readiness')
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await page.clock.fastForward(15000)
  await expect(page.getByText('Recognition timed out. Processing any captured speech…')).toBeVisible()
  await page.getByRole('button', { name: 'Clear / reset' }).click()
  await expect(page.getByRole('button', { name: 'Tap to speak' })).toBeEnabled()
})

test('permission denial and unsupported recognition retain text input', async ({ page }) => {
  await page.addInitScript(() => {
    class DeniedRecognition {
      onerror: ((event: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() { setTimeout(() => { this.onerror?.({ error: 'not-allowed' }); this.onend?.() }, 0) }
      abort() {}
      stop() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: DeniedRecognition, configurable: true })
  })
  await page.goto('/dev/readiness')
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await expect(page.getByText(/Microphone permission denied/)).toBeVisible()
  await page.getByLabel('Editable transcription (unconfirmed)').fill('Typed fictional answer')
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('Typed fictional answer')
  await page.evaluate(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true })
    Object.defineProperty(window, 'webkitSpeechRecognition', { value: undefined, configurable: true })
  })
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await expect(page.getByText(/Speech recognition is unsupported/)).toBeVisible()
})

test('generates downloadable multilingual PDFs and rejects overflowing text', async ({ page }) => {
  await page.goto('/dev/readiness')
  const language = page.getByLabel('Speech and PDF test language')
  const expected = [
    { code: 'en-US', name: 'Margaret Wilson' },
    { code: 'te-IN', name: 'లక్ష్మి దేవి' },
    { code: 'hi-IN', name: 'सुनीता देवी' },
  ]
  for (const sample of expected) {
    await page.getByRole('button', { name: 'Clear all' }).click()
    await language.selectOption(sample.code)
    await expect(page.getByLabel('Applicant name')).toHaveValue('')
    await page.getByRole('button', { name: 'Load sample data' }).click()
    await expect(page.getByLabel('Applicant name')).toHaveValue(sample.name)
    for (const label of ['Applicant name', 'City', 'Age', 'Annual income']) {
      await page.getByRole('button', { name: `Confirm ${label}` }).click()
    }
    await page.getByRole('button', { name: 'Generate filled PDF' }).click()
    await expect(page.getByText(/PDF generated/)).toBeVisible()
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Download generated PDF' }).click()
    const download = await downloadPromise
    const file = await download.path()
    if (!file) throw new Error('Download was not saved')
    const pdf = await PDFDocument.load(await readFile(file))
    expect(pdf.getPageCount()).toBe(1)
    expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
  }
  await page.getByLabel('Applicant name').fill('A readable fictional name '.repeat(5))
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/PDF generated/)).toBeVisible()
  await page.getByLabel('Applicant name').fill('Long name '.repeat(30))
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await expect(page.getByRole('link', { name: 'Download generated PDF' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/too long to fit/)).toBeVisible()
  await page.getByLabel('Applicant name').fill('Test \u0c0d')
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/character not supported by the bundled fonts/)).toBeVisible()
})

test('diagnostic form controls pass automated accessibility checks', async ({ page }) => {
  await page.goto('/dev/readiness')
  await expect(page.getByRole('heading', { name: '4. Generate, preview and download PDF' })).toBeVisible()
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('session starts blank, does not persist data and clears on refresh', async ({ page, context }) => {
  await page.goto('/dev/readiness')
  for (const label of ['Applicant name', 'City', 'Age', 'Annual income']) await expect(page.getByLabel(label, { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('')
  await page.getByLabel('Speech and PDF test language').selectOption('hi-IN')
  for (const label of ['Applicant name', 'City', 'Age', 'Annual income']) await expect(page.getByLabel(label, { exact: true })).toHaveValue('')
  await page.getByRole('button', { name: 'Load sample data' }).click()
  await expect(page.getByLabel('Applicant name')).toHaveValue('सुनीता देवी')
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await page.getByLabel('Editable transcription (unconfirmed)').fill('fictional private data')
  expect(await page.evaluate(async () => ({
    local: localStorage.length, session: sessionStorage.length,
    databases: (await indexedDB.databases()).length,
    url: location.href,
  }))).toMatchObject({ local: 0, session: 0, databases: 0, url: `${new URL(page.url()).origin}/dev/readiness` })
  expect(await context.cookies()).toEqual([])
  await page.reload()
  for (const label of ['Applicant name', 'City', 'Age', 'Annual income']) await expect(page.getByLabel(label, { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('')
  await expect(page.getByText('Confirmed: Not confirmed')).toHaveCount(4)
})

test('speech and typing share extraction, preserving confirmed and corrected answers', async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      onstart: (() => void) | null = null
      onresult: ((event: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        this.onstart?.()
        setTimeout(() => this.onresult?.({ results: [{ 0: { transcript: 'My name is Alice Brown. I live in Denver.' } }] }), 50)
      }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: MockRecognition, configurable: true })
  })
  await page.goto('/dev/readiness')
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('My name is Alice Brown. I live in Denver.')
  await page.getByRole('button', { name: 'Stop recognition' }).click()
  await page.getByRole('button', { name: 'Extract draft fields' }).click()
  await expect(page.getByLabel('Applicant name')).toHaveValue('Alice Brown')
  await expect(page.getByLabel('City')).toHaveValue('Denver')
  await expect(page.getByLabel('Age', { exact: true })).toHaveValue('')
  await page.getByLabel('City').fill('Boulder')
  await page.getByRole('button', { name: 'Extract draft fields' }).click()
  await expect(page.getByLabel('City')).toHaveValue('Boulder')
  await expect(page.getByText(/Proposed City change: Denver/)).toBeVisible()
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await page.getByRole('button', { name: 'Confirm City' }).click()
  await page.getByLabel('Editable transcription (unconfirmed)').fill('My name is Alice or Bob. My age is 42.')
  await page.getByRole('button', { name: 'Extract draft fields' }).click()
  await expect(page.getByLabel('Applicant name')).toHaveValue('Alice Brown')
  await expect(page.getByLabel('City')).toHaveValue('Boulder')
  await expect(page.getByLabel('Age', { exact: true })).toHaveValue('42')
  await page.getByLabel('Editable transcription (unconfirmed)').fill('My name is Charlotte Green.')
  await page.getByRole('button', { name: 'Extract draft fields' }).click()
  await expect(page.getByText(/Proposed Applicant name change: Charlotte Green/)).toBeVisible()
  await expect(page.getByLabel('Applicant name')).toHaveValue('Alice Brown')
  await page.getByRole('button', { name: 'Use proposed Applicant name' }).click()
  await expect(page.getByText('Confirmed: Alice Brown')).toBeVisible()
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await expect(page.getByText('Confirmed: Charlotte Green')).toBeVisible()
  await expect(page.getByText('Confirmed: Boulder')).toBeVisible()
})

test('Hindi recognition results can be extracted and confirmed', async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      onstart: (() => void) | null = null
      onresult: ((event: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        this.onstart?.()
        setTimeout(() => this.onresult?.({ results: [{ 0: { transcript: 'मेरा नाम पवन कुमार है माय हैदराबाद में रहता हूं' } }] }), 50)
      }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: MockRecognition, configurable: true })
  })
  await page.goto('/dev/readiness')
  await page.getByLabel('Speech and PDF test language').selectOption('hi-IN')
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue(/पवन कुमार/)
  await page.getByRole('button', { name: 'Stop recognition' }).click()
  await page.getByRole('button', { name: 'Extract draft fields' }).click()
  await expect(page.getByLabel('Applicant name')).toHaveValue('पवन कुमार')
  await expect(page.getByLabel('City')).toHaveValue('हैदराबाद')
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await expect(page.getByText('Confirmed: पवन कुमार')).toBeVisible()
})

test('diagnostic workflow has no horizontal overflow on small and large screens', async ({ page }) => {
  for (const width of [360, 390, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/dev/readiness')
    await expect(page.getByRole('heading', { name: '3. Review and confirm extracted fields' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `overflow at ${width}px`).toBe(false)
  }
})

test('PDF output uses confirmed values only and invalidates previews on confirmation', async ({ page }) => {
  await page.goto('/dev/readiness')
  await page.getByLabel('Applicant name').fill('Alice Brown')
  await expect(page.getByText(/Incomplete draft/)).toBeVisible()
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/PDF generated/)).toBeVisible()
  let downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download generated PDF' }).click()
  let download = await downloadPromise
  let file = await download.path()
  if (!file) throw new Error('Download was not saved')
  expect(await imageFingerprints(file)).toEqual([])

  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await expect(page.getByRole('link', { name: 'Download generated PDF' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/PDF generated/)).toBeVisible()
  downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download generated PDF' }).click()
  download = await downloadPromise
  file = await download.path()
  if (!file) throw new Error('Download was not saved')
  const first = await imageFingerprints(file)
  expect(first).toHaveLength(1)

  await page.getByLabel('Applicant name').fill('Bob Smith')
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await expect(page.getByRole('link', { name: 'Download generated PDF' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/PDF generated/)).toBeVisible()
  downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download generated PDF' }).click()
  download = await downloadPromise
  file = await download.path()
  if (!file) throw new Error('Download was not saved')
  const second = await imageFingerprints(file)
  expect(second).toHaveLength(1)
  expect(second).not.toEqual(first)
})

test('clear all stops active recognition, clears answers and revokes the generated URL', async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      start() {}
      stop() {}
      abort() { document.documentElement.dataset.recognitionAborted = 'yes' }
    }
    Object.defineProperty(window, 'SpeechRecognition', { value: MockRecognition, configurable: true })
    Object.defineProperty(window.speechSynthesis, 'cancel', {
      value: () => { document.documentElement.dataset.playbackCancelled = 'yes' },
      configurable: true,
    })
    const revoke = URL.revokeObjectURL.bind(URL)
    URL.revokeObjectURL = (url) => {
      document.documentElement.dataset.pdfRevoked = 'yes'
      revoke(url)
    }
  })
  await page.goto('/dev/readiness')
  await page.getByLabel('Applicant name').fill('Fictional Person')
  await page.getByRole('button', { name: 'Confirm Applicant name' }).click()
  await page.getByLabel('Editable transcription (unconfirmed)').fill('fictional transcript')
  await page.getByRole('button', { name: 'Generate filled PDF' }).click()
  await expect(page.getByText(/PDF generated/)).toBeVisible()
  await page.getByRole('button', { name: 'Tap to speak' }).click()
  await page.evaluate(() => { delete document.documentElement.dataset.playbackCancelled })
  await page.getByRole('button', { name: 'Clear all' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-recognition-aborted', 'yes')
  await expect(page.locator('html')).toHaveAttribute('data-playback-cancelled', 'yes')
  await expect(page.locator('html')).toHaveAttribute('data-pdf-revoked', 'yes')
  await expect(page.getByLabel('Applicant name')).toHaveValue('')
  await expect(page.getByLabel('Editable transcription (unconfirmed)')).toHaveValue('')
  await expect(page.getByText('Confirmed: Not confirmed')).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Download generated PDF' })).toHaveCount(0)
})
