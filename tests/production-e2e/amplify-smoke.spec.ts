import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

const expectDiagnostics = process.env.EXPECT_DIAGNOSTICS === 'true'

async function installSpeechMocks(page: Page) {
  await page.addInitScript(() => {
    class MockRecognition {
      lang = ''
      onresult: ((event: Event) => void) | null = null
      onerror: ((event: Event) => void) | null = null
      onend: (() => void) | null = null

      start() {
        document.documentElement.dataset.recognitionLanguage = this.lang
      }

      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }

    class MockUtterance {
      lang = ''
      voice: SpeechSynthesisVoice | null = null
      onstart: ((event: SpeechSynthesisEvent) => void) | null = null
      onend: ((event: SpeechSynthesisEvent) => void) | null = null
      onerror: ((event: SpeechSynthesisErrorEvent) => void) | null = null
      constructor(public text: string) {}
    }

    const voice = {
      name: 'Fictional English voice',
      lang: 'en-US',
      voiceURI: 'fictional-en-US',
      localService: true,
      default: true,
    }
    const synthesis = {
      getVoices: () => [voice],
      cancel: () => undefined,
      speak: (utterance: MockUtterance) => {
        document.documentElement.dataset.spokenLanguage = utterance.lang
        window.setTimeout(() => {
          utterance.onstart?.(new Event('start') as SpeechSynthesisEvent)
          utterance.onend?.(new Event('end') as SpeechSynthesisEvent)
        }, 0)
      },
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      speaking: false,
      pending: false,
      paused: false,
      pause: () => undefined,
      resume: () => undefined,
    }

    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockRecognition })
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: MockUtterance })
    Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthesis })
  })
}

async function enterTelanganaFictionalJourney(page: Page) {
  await page.goto('/dev/telangana-demo')
  await expect(page.getByRole('heading', { name: 'Telangana fictional development walk-through' })).toBeVisible()
  await page.getByRole('checkbox', { name: /I understand this is a fictional prototype test/ }).check()
  await page.getByRole('button', { name: 'Continue to fictional test' }).click()
  await page.getByRole('button', { name: 'Type answers' }).click()

  const answers: Array<[string, string]> = [
    ['gender', 'Woman'],
    ['date of birth', '1992-02-14'],
    ['locality', 'Fictional locality'],
    ['district', 'Fictional district'],
    ['pin code', '123456'],
    ['first opening blank', 'Fictional first name'],
    ['second opening blank', 'Fictional second name'],
    ['mandal', 'Fictional mandal'],
    ['ward or village', 'Village'],
    ['house number', '12-3'],
    ['ration card number', 'TEST-000'],
    ['annual income in rupees', '0'],
    ['annual income in words', 'zero'],
    ['why do you need this certificate', 'Fictional evaluation'],
    ['land or buildings', '0'],
    ['receive any income from a business', 'no'],
    ['combined annual salary income', '0'],
    ['income from daily-wage work', 'no'],
    ['other sources', '0'],
  ]

  for (let count = 0; count < answers.length; count++) {
    const question = page.locator('.current-question h2')
    if (await question.count() === 0) break
    const prompt = (await question.innerText()).toLowerCase()
    const answer = answers.find(([needle]) => prompt.includes(needle))
    if (!answer) throw new Error(`No fictional test answer is defined for: ${prompt}`)
    const field = page.getByLabel('Your answer')
    if (answer[1] === 'no' || answer[1] === 'yes') await field.selectOption(answer[1])
    else await field.fill(answer[1])
    await page.getByRole('button', { name: 'Continue' }).click()
  }

  await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
  await page.getByRole('button', { name: 'Confirm fictional test record' }).click()
}

test('production routes load directly and diagnostics default closed', async ({ page }) => {
  const demo = await page.goto('/apply/demo')
  expect(demo?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()

  const serviceEntry = await page.goto('/start/demo?lang=te-IN')
  expect(serviceEntry?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')

  const privacy = await page.goto('/privacy')
  expect(privacy?.status()).toBe(200)

  await page.goto('/dev/readiness')
  if (expectDiagnostics) {
    await expect(page.getByRole('heading', { name: 'Increment 0 readiness' })).toBeVisible()
  } else {
    await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
  }

  const missingRoute = await page.goto('/fictional-unknown-route')
  expect(missingRoute?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
})

test('QR poster uses the deployed HTTPS origin and routes to the fictional demo', async ({ page }) => {
  await page.goto('/service-posters')
  const destinationLink = page.locator('.poster-destination a')
  await expect(destinationLink).toBeVisible()

  const destination = new URL((await destinationLink.getAttribute('href')) ?? '')
  expect(destination.origin).toBe(new URL(page.url()).origin)
  expect(destination.pathname).toBe('/start/demo')
  expect(destination.searchParams.get('lang')).toBe('en-US')
  if (process.env.PLAYWRIGHT_BASE_URL) expect(destination.protocol).toBe('https:')
  await expect(page.locator('.poster-qr-frame img')).toHaveAttribute('src', /^data:image\/png;base64,/)

  const response = await page.goto(destination.href)
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Fictional SevaTatkal AI demo' })).toBeVisible()
})

test('same-origin OCR assets, worker, and WebAssembly run in the production preview', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Use this sample', exact: true }).click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 220_000 })
  await expect(page.locator('.public-document-status').getByRole('status')).toContainText('Text recognition complete.')
})

test('fictional identity and address samples download as PNGs in the production preview', async ({ page }) => {
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.locator('details.public-document-advanced summary').click()

  const downloadableSamples = [
    ['English fictional information card', 'english-card.png'],
    ['Telugu fictional information card', 'telugu-card.png'],
    ['Hindi fictional information card', 'hindi-card.png'],
    ['Fictional address information sheet', 'address-proof.png'],
  ] as const

  for (const [title, filename] of downloadableSamples) {
    const sample = page.locator('.public-document-samples li').filter({ hasText: title })
    const downloadPromise = page.waitForEvent('download')
    await sample.getByRole('button', { name: 'Download fictional sample', exact: true }).click()
    const download = await downloadPromise
    expect(download.suggestedFilename()).toBe(filename)

    const filePath = await download.path()
    if (!filePath) throw new Error(`The fictional sample download has no local file: ${filename}`)
    const contents = await readFile(filePath)
    expect(contents.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  }
})

test('browser speech synthesis and recognition handoff run in the production preview', async ({ page }) => {
  await installSpeechMocks(page)
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Start voice conversation' }).click()
  await expect.poll(() => page.locator('html').getAttribute('data-spoken-language')).toBe('en-US')
  await expect.poll(() => page.locator('html').getAttribute('data-recognition-language')).toBe('en-US')
})

test('fictional PDF preview works when diagnostics are explicitly enabled', async ({ page }) => {
  test.skip(!expectDiagnostics, 'The production diagnostics preview flag is not enabled.')
  test.setTimeout(120_000)
  await enterTelanganaFictionalJourney(page)

  const diagnostic = page.getByRole('region', { name: 'Fictional draft PDF preview' })
  await expect(diagnostic).toBeVisible()
  await expect(diagnostic.getByText('Fictional PDF preview is ready.', { exact: false })).toBeVisible({ timeout: 30_000 })
  await expect(diagnostic.getByRole('link', { name: 'Download fictional PDF' })).toHaveAttribute('href', /^blob:/)
  await expect(diagnostic.locator('iframe')).toHaveAttribute('src', /^blob:/)
})
