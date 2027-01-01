import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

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

test('public homepage and help lead to the available Telangana demo', async ({ page }) => {
  await page.goto('/')
  await expect(page).toHaveTitle('SevaTatkal AI | Scan. Speak. Prepare.')
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'SevaTatkal AI | Scan. Speak. Prepare.')
  await expect(page.getByText('Social Good · Scan. Speak. Prepare.')).toBeVisible()
  await page.locator('.hero-actions').getByRole('link', { name: 'Start an application' }).click()
  await page.locator('.form-card').filter({ hasText: 'Telangana Income Certificate' }).getByRole('link').click()
  await page.getByRole('link', { name: 'Start Telangana demo' }).click()
  await expect(page.getByRole('button', { name: 'Continue to demonstration' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Primary navigation' }).getByRole('link', { name: 'Help' }).click()
  await page.getByText('Why is the microphone not working?', { exact: true }).click()
  await expect(page.getByText(/Stop any screen recorder/)).toBeVisible()
  await page.getByRole('link', { name: 'View application QR code' }).click()
  await expect(page.getByRole('heading', { name: 'Application QR Codes' })).toBeVisible()
  await expect(page.locator('.poster-tagline')).toHaveText('Scan. Speak. Prepare.')
  await expect(page.locator('.poster-destination a')).toHaveAttribute('href', /telangana-income-certificate-demo\?lang=en-US$/)
})

test('production routes load directly and every developer diagnostic stays closed', async ({ page }) => {
  const demo = await page.goto('/apply/demo')
  expect(demo?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()

  const serviceEntry = await page.goto('/start/demo?lang=te-IN')
  expect(serviceEntry?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')

  await page.goto('/start/in-telangana-income-certificate?lang=te-IN')
  await expect(page.getByText('ఈ సేవ సమాచారం కోసం మాత్రమే. ఈ నమూనాలో మార్గదర్శక దరఖాస్తు తయారీ అందుబాటులో లేదు.')).toBeVisible()
  await expect(page.getByRole('link', { name: 'సేవ సమాచారాన్ని చూడండి' })).toHaveAttribute('href', '/forms/in-telangana-income-certificate')
  await expect(page.getByRole('link', { name: 'పత్రం, వాయిస్ లేదా టెక్స్ట్ ఎంపికలకు కొనసాగండి' })).toHaveCount(0)

  const privacy = await page.goto('/privacy')
  expect(privacy?.status()).toBe(200)
  await expect(page.getByText(/If retrieval fails, it checks the PDF you select locally; that file is not uploaded or bundled/)).toBeVisible()
  await expect(page.getByText(/No government application is submitted/)).toBeVisible()

  for (const [path, contentType] of [
    ['/local-forms/IncomeGeneralApplicationForm.pdf', 'application/pdf'],
    ['/tests/fixtures/synthetic-application.pdf', 'application/pdf'],
    ['/screenshots/sevatatkal-desktop.png', 'image/png'],
  ] as const) {
    const response = await page.request.get(path)
    const servedContentType = response.headers()['content-type'] ?? ''
    expect([200, 404]).toContain(response.status())
    if (response.status() === 200) expect(servedContentType).toContain('text/html')
    expect(servedContentType).not.toContain(contentType)
  }

  for (const route of [
    '/dev/readiness',
    '/dev/telangana-demo',
    '/dev/document-intelligence',
    '/dev/telangana-income-certificate-demo',
  ]) {
    await page.goto(route)
    await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
  }

  const preview = await page.goto('/telangana-income-certificate-demo?lang=te-IN')
  expect(preview?.status()).toBe(200)
  await expect(page.locator('html')).toHaveAttribute('lang', 'te-IN')
  await expect(page.getByRole('heading', { name: 'తెలంగాణ ఆదాయ ధ్రువపత్రం' })).toBeVisible()
  await expect(page.locator('input[type="file"]')).toHaveCount(0)
  await expect(page.getByText('ఇది ప్రభుత్వ సేవ కాదు; ఏదీ సమర్పించలేరు.')).toBeVisible()

  const missingRoute = await page.goto('/fictional-unknown-route')
  expect(missingRoute?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
})

test('QR poster uses the deployed HTTPS origin and routes to the public fictional preview', async ({ page }) => {
  await page.goto('/service-posters')
  await page.locator('.poster-controls select').nth(0).selectOption('telangana-income-certificate-demo')
  await page.locator('.poster-controls select').nth(1).selectOption('en-US')
  const destinationLink = page.locator('.poster-destination a')
  await expect(destinationLink).toBeVisible()

  const destination = new URL((await destinationLink.getAttribute('href')) ?? '')
  expect(destination.origin).toBe(new URL(page.url()).origin)
  expect(destination.pathname).toBe('/telangana-income-certificate-demo')
  expect(destination.searchParams.get('lang')).toBe('en-US')
  if (process.env.PLAYWRIGHT_BASE_URL) expect(destination.protocol).toBe('https:')
  await expect(page.locator('.poster-qr-frame img')).toHaveAttribute('src', /^data:image\/png;base64,/)

  const response = await page.goto(destination.href)
  expect(response?.status()).toBe(200)
  await expect(page.getByRole('heading', { name: 'Telangana Income Certificate' })).toBeVisible()
  await expect(page.getByText('This is not a government service and nothing can be submitted.')).toBeVisible()
})

test('same-origin OCR assets, worker, and WebAssembly run in the production preview', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/apply/demo')
  const appOrigin = new URL(page.url()).origin
  const externalRequests = new Set<string>()
  page.on('request', (request) => {
    const requestOrigin = new URL(request.url()).origin
    if (requestOrigin !== appOrigin) externalRequests.add(requestOrigin)
  })
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Use this sample', exact: true }).click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 220_000 })
  await expect(page.locator('.public-document-status').getByRole('status')).toContainText('Text recognition complete.')
  expect([...externalRequests]).toEqual([])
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
