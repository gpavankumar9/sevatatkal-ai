import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const fixtures = [
  { index: 0, name: 'English fictional sample', sampleTitle: 'English fictional information card', title: 'Meera Example', completion: 'Text recognition complete.' },
  { index: 1, name: 'Telugu fictional sample', sampleTitle: 'తెలుగు కల్పిత సమాచారం కార్డు', title: 'Meera Example', completion: 'Text recognition complete.' },
  { index: 2, name: 'Hindi fictional sample', sampleTitle: 'हिंदी काल्पनिक जानकारी कार्ड', title: 'Meera Example', completion: 'Text recognition complete.' },
] as const

async function chooseValue(page: import('@playwright/test').Page, field: string, value: string): Promise<boolean> {
  const group = page.getByRole('group', { name: field, exact: true })
  const inputs = group.locator(`input[aria-label^="${field} Edit reviewed value"]`)
  for (const input of await inputs.all()) {
    if (await input.inputValue() !== value) continue
    const candidate = input.locator('xpath=../..')
    const radio = candidate.getByRole('radio', { name: 'Use this document value' })
    if (await radio.count()) await radio.check()
    return true
  }
  return false
}

for (const fixture of fixtures) {
  test(`real OCR review feeds the session for the ${fixture.name}`, async ({ page }) => {
    test.setTimeout(240_000)
    const applicantRequests: string[] = []
    page.on('request', (request) => {
      const body = request.postData() ?? ''
      if (request.method() !== 'GET' || /Meera Example|Demo District|14\/02\/1992/u.test(body)) {
        applicantRequests.push(`${request.method()} ${request.url()}`)
      }
    })

    await page.goto('/apply/demo')
    await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
    const sampleButton = page.getByRole('button', { name: 'Load fictional sample', exact: true }).nth(fixture.index)
    await sampleButton.click()
    await expect(page.locator('.public-document-status').first()).toContainText(fixture.sampleTitle, { timeout: 30_000 })
    await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
    await page.getByRole('button', { name: 'Extract and review fields' }).click()
    await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
    await expect(page.locator('.public-document-status').getByRole('status')).toContainText(fixture.completion)
    await expect(page.getByText('OCR models have not been loaded.')).toHaveCount(0)
    await expect(page.getByText('No recognition has been run.')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Continue without document' })).toHaveCount(1)

    expect(await chooseValue(page, 'Full name', fixture.title)).toBe(true)
    expect(await chooseValue(page, 'District', 'Demo District')).toBe(true)
    await expect(page.getByText('Selected', { exact: true }).locator('..')).toContainText('6')
    const accessibility = await new AxeBuilder({ page }).analyze()
    expect(accessibility.violations).toEqual([])
    await page.getByRole('button', { name: 'Accept reviewed information and continue' }).click()
    await expect(page.getByRole('heading', { name: 'Where do you live? A city or town is enough.' })).toBeVisible()
    await expect(page.locator('.conversation-progress')).toContainText('6 / 8')
    expect(applicantRequests).toEqual([])

    for (const value of ['Sample Town', '0']) {
      await page.getByLabel('Your answer').fill(value)
      await page.getByRole('button', { name: 'Continue' }).click()
    }
    await expect(page.getByRole('heading', { name: 'Review your answers' })).toBeVisible()
    await expect(page.getByLabel('Full name')).toHaveValue(fixture.title)
    await expect(page.getByLabel('Date of birth')).toHaveValue('1992-02-14')
    await expect(page.locator('#review-age')).toHaveAttribute('readonly')
    await expect(page.getByLabel('Gender')).toHaveValue('Woman')
    await expect(page.getByLabel('House number')).toHaveValue('17')
    await expect(page.getByLabel('District')).toHaveValue('Demo District')
    await expect(page.getByLabel('PIN code')).toHaveValue('000000')
    await page.getByRole('button', { name: 'Confirm fictional sample' }).click()
    await expect(page.getByRole('heading', { name: 'Sample reviewed' })).toBeVisible()
    await expect(page.getByText('Questions avoided')).toBeVisible()
    await expect(page.getByText('Questions avoided').locator('..')).toContainText('6')
    await expect(page.getByText('Document values accepted').locator('..')).toContainText('6')
  })
}

test('cancelling OCR and immediately retrying does not use a stale result', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Load fictional sample', exact: true }).first().click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('button', { name: 'Cancel extraction' })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel extraction' }).click()
  await expect(page.getByRole('status')).toContainText('Extraction was cancelled')
  await page.getByRole('button', { name: 'Retry extraction' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.getByRole('heading', { name: 'Where do you live? A city or town is enough.' })).toHaveCount(0)
})

test('cancelling OCR before selecting another document invalidates the previous run', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Load fictional sample', exact: true }).first().click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('button', { name: 'Cancel extraction' })).toBeEnabled()
  await page.getByRole('button', { name: 'Cancel extraction' }).click()
  await expect(page.getByRole('status')).toContainText('Extraction was cancelled')
  await page.getByRole('button', { name: 'Load fictional sample', exact: true }).nth(1).click()
  await expect(page.locator('.public-document-status').first()).toContainText('తెలుగు కల్పిత సమాచారం కార్డు')
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.locator('input[aria-label^="Full name Edit reviewed value"]').first())
    .toHaveAttribute('aria-label', /document-2/u)
})

test('reset during OCR clears the document flow and session draft', async ({ page }) => {
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.getByRole('button', { name: 'Load fictional sample', exact: true }).first().click()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('button', { name: 'Cancel extraction' })).toBeEnabled()
  await page.getByRole('button', { name: 'Reset sample' }).click()
  await expect(page.getByRole('heading', { name: 'Choose how to begin' })).toBeVisible()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Type answers' }).click()
  await expect(page.getByLabel('Your answer')).toHaveValue('')
  await expect(page.getByText('Meera Example')).toHaveCount(0)
})

test('public upload rejects unsupported files and accepts a generated fictional image', async ({ page }) => {
  await page.goto('/dev/document-intelligence')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG/JPEG' }).first().click()
  const imagePath = await (await downloadPromise).path()
  if (!imagePath) throw new Error('The fictional image download did not produce a local file.')
  const image = await readFile(imagePath)

  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  const upload = page.locator('input[type="file"]').nth(1)
  await upload.setInputFiles({
    name: 'unsupported.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 fictional test file'),
  })
  await expect(page.getByRole('status')).toContainText('This image format is not supported. Choose a JPEG or PNG')
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)

  await upload.setInputFiles({
    name: 'fictional-english-card.png',
    mimeType: 'image/png',
    buffer: image,
  })
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.getByLabel(/Full name Edit reviewed value/)).toHaveValue('Meera Example')
})

test('phone-camera file return, cancellation, invalid files, and preview replacement are visible', async ({ page }) => {
  const uploadedRequests: string[] = []
  page.on('request', (request) => {
    if (request.method() !== 'GET') uploadedRequests.push(request.method())
  })

  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  const sampleDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download fictional sample' }).first().click()
  const samplePath = await (await sampleDownload).path()
  if (!samplePath) throw new Error('The fictional sample download did not produce a local file.')
  const image = await readFile(samplePath)
  const cameraInput = page.locator('input[type="file"]').first()

  await cameraInput.setInputFiles({
    name: 'phone-camera-return.png',
    mimeType: 'image/png',
    buffer: image,
  })
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await expect(page.locator('.public-document-status').first()).toContainText('Photo captured and ready to preview')
  await expect(page.locator('details.public-ocr-diagnostics')).not.toHaveAttribute('open')
  const firstPreview = await page.getByRole('img', { name: 'Selected fictional document image preview' }).getAttribute('src')
  await cameraInput.setInputFiles({
    name: 'phone-camera-return-replaced.png',
    mimeType: 'image/png',
    buffer: image,
  })
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).not.toHaveAttribute('src', firstPreview)

  await cameraInput.dispatchEvent('cancel')
  await expect(page.getByRole('status')).toContainText('Camera closed without a photo')
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()

  await cameraInput.setInputFiles({
    name: 'unsupported.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 fictional test file'),
  })
  await expect(page.getByRole('status')).toContainText('Choose a JPEG or PNG')

  await cameraInput.setInputFiles({
    name: 'broken.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  })
  await expect(page.getByRole('status')).toContainText('could not be decoded')
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)
  expect(uploadedRequests).toEqual([])
})

test('live camera permission is user-triggered and the stream is stopped on close', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: async () => {
          if (document.documentElement.dataset.denyCamera === 'true') {
            throw new DOMException('Permission denied', 'NotAllowedError')
          }
          document.documentElement.dataset.cameraPermissionRequested = 'true'
          const stream = new MediaStream()
          let stopped = false
          const track = {
            stop: () => {
              if (stopped) return
              stopped = true
              const stoppedCount = Number(document.documentElement.dataset.cameraTrackStopped ?? '0') + 1
              document.documentElement.dataset.cameraTrackStopped = String(stoppedCount)
            },
          }
          Object.defineProperty(stream, 'getTracks', { value: () => [track] })
          return stream
        },
      },
    })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoWidth', { configurable: true, get: () => 640 })
    Object.defineProperty(HTMLVideoElement.prototype, 'videoHeight', { configurable: true, get: () => 480 })
    Object.defineProperty(CanvasRenderingContext2D.prototype, 'drawImage', {
      configurable: true,
      value: () => undefined,
    })
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
      configurable: true,
      value: () => Promise.resolve(),
    })
  })

  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-camera-permission-requested')
  await page.getByRole('button', { name: 'Open live camera' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-camera-permission-requested', 'true')
  await expect(page.locator('video[aria-label="Camera ready. Frame the fictional sample and capture a clear image."]')).toBeVisible()
  await page.locator('video').dispatchEvent('loadedmetadata')
  await page.getByRole('button', { name: 'Capture photo' }).click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await expect(page.locator('.public-document-status').first()).toContainText('Photo captured and ready to preview')
  await expect(page.locator('html')).toHaveAttribute('data-camera-track-stopped', '1')

  await page.getByRole('button', { name: 'Open live camera' }).click()
  await expect(page.locator('video')).toBeVisible()
  await page.getByRole('button', { name: 'Close camera' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-camera-track-stopped', '2')
  await expect(page.getByRole('status')).toContainText('Camera closed without a photo')

  await page.locator('html').evaluate((element) => { (element as HTMLElement).dataset.denyCamera = 'true' })
  await page.getByRole('button', { name: 'Open live camera' }).click()
  await expect(page.getByRole('status')).toContainText('Camera permission was denied')
  await expect(page.locator('.public-document-actions').first().getByRole('button', { name: 'Upload from gallery', exact: true }).first()).toBeEnabled()
})

for (const language of [
  { code: 'en-US', selected: 'English' },
  { code: 'te-IN', selected: 'Telugu' },
  { code: 'hi-IN', selected: 'Hindi' },
] as const) {
  test(`document OCR defaults and manual language selection work for ${language.selected}`, async ({ page }) => {
    await page.goto('/apply/demo')
    await page.getByLabel('Interface language').selectOption(language.code)
    await page.locator('.public-entry-options').getByRole('button').first().click()
    const ocrLanguages = page.locator('.public-document-languages')
    await expect(ocrLanguages.getByRole('checkbox', { name: 'English' })).toBeChecked()
    await expect(ocrLanguages.getByRole('checkbox', { name: 'Telugu' })).toBeChecked({ checked: language.code === 'te-IN' })
    await expect(ocrLanguages.getByRole('checkbox', { name: 'Hindi' })).toBeChecked({ checked: language.code === 'hi-IN' })

    if (language.code === 'en-US') {
      await ocrLanguages.getByRole('checkbox', { name: 'English' }).click()
      await expect(ocrLanguages.getByRole('checkbox', { name: 'English' })).toBeChecked()
      await expect(page.getByRole('status')).toContainText('Keep at least one OCR language selected')
    }

    if (language.code === 'te-IN') {
      await ocrLanguages.getByRole('checkbox', { name: 'Hindi' }).check()
      await page.getByLabel('Interface language').selectOption('hi-IN')
      await expect(ocrLanguages.getByRole('checkbox', { name: 'English' })).toBeChecked()
      await expect(ocrLanguages.getByRole('checkbox', { name: 'Telugu' })).toBeChecked()
      await expect(ocrLanguages.getByRole('checkbox', { name: 'Hindi' })).toBeChecked()
    }
  })
}

test('fictional samples are downloadable, printable, and accessible on a mobile viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await expect(page.getByText('Fictional address information sheet', { exact: true })).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download fictional sample', exact: true }).first().click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('english-card.png')

  const popupPromise = page.waitForEvent('popup')
  await page.getByRole('button', { name: 'Print fictional sample', exact: true }).first().click()
  const printPreview = await popupPromise
  await expect(printPreview).toHaveTitle('Fictional practice document')
  await expect(printPreview.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await expect(printPreview.getByText('FICTIONAL PRACTICE SAMPLE — NOT A GOVERNMENT ID OR PROOF OF ADDRESS')).toBeVisible()
  await printPreview.close()

  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('uploaded Telugu and Hindi cards and the address sheet map actual OCR text', async ({ page }) => {
  test.setTimeout(360_000)
  const uploadedSamples = [
    { index: 1, title: 'Telugu sample', expectedName: 'Meera Example', language: 'Telugu' },
    { index: 2, title: 'Hindi sample', expectedName: 'Meera Example', language: 'Hindi' },
    { index: 3, title: 'Address information sheet', expectedName: 'Ravi Example', language: null },
  ] as const

  for (const sample of uploadedSamples) {
    await page.goto('/dev/document-intelligence')
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download PNG/JPEG' }).nth(sample.index).click()
    const imagePath = await (await downloadPromise).path()
    if (!imagePath) throw new Error(`${sample.title} did not download as a local image.`)
    const image = await readFile(imagePath)

    await page.goto('/apply/demo')
    await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
    if (sample.language) await page.getByLabel(sample.language).check()
    await page.locator('input[type="file"]').nth(1).setInputFiles({
      name: `${sample.title.replaceAll(' ', '-').toLowerCase()}.png`,
      mimeType: 'image/png',
      buffer: image,
    })
    await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
    await page.getByRole('button', { name: 'Extract and review fields' }).click()
    await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
    expect(await chooseValue(page, 'Full name', sample.expectedName)).toBe(true)

    if (sample.title === 'Address information sheet') {
      await expect(page.locator('input[aria-label^="House number Edit reviewed value"]').first()).toHaveValue('42')
      await expect(page.locator('input[aria-label^="District Edit reviewed value"]').first()).toHaveValue('Demo District')
      await expect(page.locator('input[aria-label^="PIN code Edit reviewed value"]').first()).toHaveValue('000000')
    }
  }
})

test('rotated uploaded fictional image is corrected before OCR', async ({ page }) => {
  test.setTimeout(240_000)
  await page.goto('/dev/document-intelligence')
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG/JPEG' }).nth(4).click()
  const imagePath = await (await downloadPromise).path()
  if (!imagePath) throw new Error('The rotated fictional sample did not download as a local image.')
  const image = await readFile(imagePath)

  await page.goto('/apply/demo')
  await page.getByRole('button', { name: 'Scan or upload a sample document' }).click()
  await page.locator('input[type="file"]').nth(1).setInputFiles({
    name: 'rotated-fictional-card.jpg',
    mimeType: 'image/jpeg',
    buffer: image,
  })
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  await page.getByLabel('Rotate image').selectOption('270')
  await page.getByRole('button', { name: 'Extract and review fields' }).click()
  await expect(page.getByRole('heading', { name: 'Review extracted information' })).toBeVisible({ timeout: 240_000 })
  await expect(page.locator('input[aria-label^="Full name Edit reviewed value"]').first()).toHaveValue('Tara Sample')
})
