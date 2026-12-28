import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { getDocumentFixture, type DocumentFixtureId } from '../../src/diagnostics/document-fixtures'

function normalizedCharacters(value: string): string[] {
  return Array.from(value.normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]/gu, ''))
}

function characterSimilarity(reference: string, actual: string): number {
  const expected = normalizedCharacters(reference)
  const observed = normalizedCharacters(actual)
  const previous = Array.from({ length: observed.length + 1 }, (_, index) => index)
  for (let row = 1; row <= expected.length; row++) {
    let diagonal = previous[0]
    previous[0] = row
    for (let column = 1; column <= observed.length; column++) {
      const above = previous[column]
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (expected[row - 1] === observed[column - 1] ? 0 : 1),
      )
      diagonal = above
    }
  }
  return Math.max(0, 1 - previous[observed.length] / Math.max(expected.length, observed.length, 1))
}

test('real browser OCR recognizes English and mixed English/Hindi and English/Telugu fixtures', async ({ page }, testInfo) => {
  test.setTimeout(300_000)
  const observedRequests: { url: string; method: string; body: string | null }[] = []
  page.on('request', (request) => observedRequests.push({
    url: request.url(),
    method: request.method(),
    body: request.postData(),
  }))

  await page.goto('/dev/document-intelligence')
  await expect(page.getByRole('heading', { name: 'Document Intelligence Lab' })).toBeVisible()
  const cases: { fixture: DocumentFixtureId; languages: string[]; checkboxes: string[]; label: string }[] = [
    { fixture: 'english-card', languages: ['eng'], checkboxes: [], label: 'English' },
    { fixture: 'hindi-card', languages: ['eng', 'hin'], checkboxes: ['Hindi (hin)'], label: 'Hindi' },
    { fixture: 'telugu-card', languages: ['eng', 'tel'], checkboxes: ['Telugu (tel)'], label: 'Telugu' },
  ]
  const measurements: { language: string; characterSimilarityPercent: number; modelLoadMs: number; recognitionMs: number }[] = []

  for (const item of cases) {
    const fixtureRow = page.locator('.fixture-list li').filter({ hasText: getDocumentFixture(item.fixture).title })
    await fixtureRow.getByRole('button', { name: 'Load sample' }).click()
    await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
    for (const label of ['Hindi (hin)', 'Telugu (tel)']) {
      const checkbox = page.getByRole('checkbox', { name: label })
      if (item.checkboxes.includes(label)) await checkbox.check()
      else if (await checkbox.isChecked()) await checkbox.uncheck()
    }
    await page.getByRole('button', { name: 'Extract text', exact: true }).click()
    await expect(page.getByLabel('Tesseract extracted text (editable)')).toBeVisible({ timeout: 240_000 })
    const extracted = await page.getByLabel('Tesseract extracted text (editable)').inputValue()
    const reference = getDocumentFixture(item.fixture).lines.map((line) => line.text).join('\n')
    const similarity = characterSimilarity(reference, extracted)
    expect(extracted.trim().length, `${item.label} OCR returned no text`).toBeGreaterThan(0)
    expect(similarity, `${item.label} OCR character similarity`).toBeGreaterThanOrEqual(0.5)
    await expect(page.getByText(item.languages.join(' + '), { exact: true })).toBeVisible()
    const metrics = await page.locator('.ocr-result-metrics').innerText()
    const modelLoadMs = Number(metrics.match(/Model loading time\s+([\d.]+) ms/)?.[1])
    const recognitionMs = Number(metrics.match(/OCR processing time\s+([\d.]+) ms/)?.[1])
    expect(Number.isFinite(modelLoadMs)).toBe(true)
    expect(Number.isFinite(recognitionMs)).toBe(true)
    measurements.push({
      language: item.label,
      characterSimilarityPercent: Math.round(similarity * 1000) / 10,
      modelLoadMs,
      recognitionMs,
    })
  }

  const origin = new URL(page.url()).origin
  expect(observedRequests.every((request) => new URL(request.url).origin === origin)).toBe(true)
  expect(observedRequests.every((request) => request.method !== 'POST' && request.body === null)).toBe(true)
  expect(observedRequests.some((request) => /Meera|मीर|మీరా/i.test(request.url))).toBe(false)
  await testInfo.attach('actual-ocr-measurements.json', {
    body: JSON.stringify(measurements, null, 2),
    contentType: 'application/json',
  })
  console.info(`Actual local OCR measurements: ${JSON.stringify(measurements)}`)
})

test('document lab supports fictional fixtures, download, safe input errors, cancellation and reset', async ({ page }) => {
  await page.goto('/dev/document-intelligence')
  await expect(page.getByText('OCR processing takes place in this browser.')).toBeVisible()
  await page.getByRole('button', { name: 'Load sample' }).first().click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()

  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PNG/JPEG' }).first().click()
  const download = await downloadPromise
  expect(download.suggestedFilename()).toBe('english-card.png')

  await page.getByLabel('Choose a JPEG or PNG image').setInputFiles({
    name: 'not-an-image.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7 synthetic test only'),
  })
  await expect(page.getByRole('alert')).toContainText('Choose a JPEG or PNG image.')
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)

  await page.getByLabel('Choose a JPEG or PNG image').setInputFiles({
    name: 'corrupted.png',
    mimeType: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  })
  await page.getByRole('button', { name: 'Extract text', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('image could not be decoded')

  await page.getByRole('button', { name: 'Load sample' }).nth(4).click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('status')).toContainText('Low-quality rotated English sample loaded')
  await expect(page.getByLabel('OCR rotation')).toHaveValue('270')
  await page.getByLabel('Crop left (%)').fill('10')
  await expect(page.locator('.document-crop-overlay')).toHaveAttribute('style', /left:\s*10%/)

  await page.getByRole('button', { name: 'Load sample' }).first().click()
  await page.getByRole('button', { name: 'Extract text', exact: true }).click()
  await page.getByRole('button', { name: 'Cancel extraction' }).click()
  await expect(page.getByRole('alert')).toContainText('cancelled')
  await page.getByRole('button', { name: 'Clear document and results' }).click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toHaveCount(0)
  await expect(page.getByLabel('Tesseract extracted text (editable)')).toHaveCount(0)
  await page.reload()
  await expect(page.getByText('No document selected. Choose a sample or upload a supported image.')).toBeVisible()
  const pageUrl = page.url()
  expect(await page.evaluate(() => ({
    local: localStorage.length,
    session: sessionStorage.length,
    url: location.href,
  }))).toEqual({
    local: 0,
    session: 0,
    url: pageUrl,
  })
})

test('diagnostic preprocessing, scale, segmentation and model controls remain selectable', async ({ page }) => {
  await page.goto('/dev/document-intelligence')
  await page.getByRole('button', { name: 'Load evaluation sample' }).first().click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
  await page.getByLabel('Image preprocessing').selectOption('adaptive-threshold')
  await page.getByLabel('Image upscale factor').selectOption('1.5')
  await page.getByLabel('Page segmentation mode').selectOption('single-line')
  await page.getByLabel('OCR model variant').selectOption('standard')
  await expect(page.getByLabel('Image preprocessing')).toHaveValue('adaptive-threshold')
  await expect(page.getByLabel('Image upscale factor')).toHaveValue('1.5')
  await expect(page.getByLabel('Page segmentation mode')).toHaveValue('single-line')
  await expect(page.getByLabel('OCR model variant')).toHaveValue('standard')
})

test('unsupported WebAssembly capability is reported without external OCR fallback', async ({ page }) => {
  const requests: string[] = []
  page.on('request', (request) => requests.push(request.url()))
  await page.addInitScript(() => Object.defineProperty(window, 'WebAssembly', { value: undefined, configurable: true }))
  await page.goto('/dev/document-intelligence')
  await page.getByRole('button', { name: 'Load sample' }).first().click()
  await page.getByRole('button', { name: 'Extract text', exact: true }).click()
  await expect(page.getByRole('alert')).toContainText('does not support the local OCR worker or WebAssembly')
  expect(requests.every((url) => new URL(url).origin === new URL(page.url()).origin)).toBe(true)
})

test('document lab is accessible and responsive, with desktop and mobile screenshots', async ({ page }, testInfo) => {
  await page.goto('/dev/document-intelligence')
  await page.getByRole('button', { name: 'Load sample' }).first().click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible()
  const accessibility = await new AxeBuilder({ page }).analyze()
  expect(accessibility.violations).toEqual([])

  await page.setViewportSize({ width: 1440, height: 1900 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto'
    window.scrollTo(0, 0)
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
  })
  await page.screenshot({ path: testInfo.outputPath('document-intelligence-desktop.png') })

  await page.setViewportSize({ width: 390, height: 3000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false)
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto'
    window.scrollTo(0, 0)
  })
  await page.screenshot({ path: testInfo.outputPath('document-intelligence-mobile.png') })
})
