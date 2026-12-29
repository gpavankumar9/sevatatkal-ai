import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { PDFDocument } from 'pdf-lib'

const localPdf = join(process.cwd(), 'local-forms', 'IncomeGeneralApplicationForm.pdf')

test('mapping lab rejects an unrelated file and exposes calibration only', async ({ page }) => {
  await page.goto('/dev/readiness')
  const lab = page.getByRole('region', { name: 'Telangana mapping readiness' })
  await expect(lab).toBeVisible()
  await lab.getByLabel('Select local Telangana PDF').setInputFiles({
    name: 'unrelated.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\nnot the expected document'),
  })

  await expect(lab.getByRole('status')).toContainText('checksum does not match')
  await expect(lab.getByRole('button', { name: 'Generate actual government draft' })).toHaveCount(0)
  await expect(lab.getByLabel(/District/)).toBeEmpty()
  await lab.getByRole('button', { name: 'Load fictional Telugu calibration values' }).click()
  await expect(lab.getByLabel(/District/)).toHaveValue('రంగారెడ్డి జిల్లా')
  await lab.getByRole('button', { name: 'Confirm test values' }).click()
  await expect(lab.getByText('Test values confirmed for review.', { exact: false })).toBeVisible()
  await expect(lab.getByRole('button', { name: 'Generate actual government draft' })).toHaveCount(0)
  await lab.getByLabel(/District/).fill('Another district')
  await expect(lab.getByText('Test values have not been confirmed.')).toBeVisible()
  await lab.getByRole('button', { name: 'Clear test session' }).click()
  await expect(lab.getByLabel(/District/)).toBeEmpty()
  await expect(lab.getByRole('button', { name: 'Create numbered engineering preview' })).toBeDisabled()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('local source renders a fictional demonstration draft and never a completed government form', async ({ page }, testInfo) => {
  test.skip(!existsSync(localPdf), 'Local government PDF is not available; it is not included in CI.')
  await page.goto('/dev/readiness')
  const lab = page.getByRole('region', { name: 'Telangana mapping readiness' })
  await lab.getByLabel('Select local Telangana PDF').setInputFiles(localPdf)
  await expect(lab.getByRole('status')).toContainText('Checksum, page count, size, rotation and AcroForm field count match')
  await lab.getByRole('button', { name: 'Load fictional Telugu calibration values' }).click()
  await expect(lab.getByLabel(/District/)).toHaveValue('రంగారెడ్డి జిల్లా')
  await expect(lab.getByLabel(/Ward or village/)).toHaveValue('బడంగ్‌పేట్ గ్రామం')
  await expect(lab.getByLabel(/Declaring parent name/)).toHaveValue('లక్ష్మీదేవి నారాయణమ్మ')
  await expect(lab.getByLabel(/Named beneficiary name/)).toHaveValue('శ్రీకాంత్ కుమార్')
  await expect(lab.getByLabel(/Annual income in words/)).toHaveValue('ఎనభై ఐదు వేల రూపాయలు')
  await expect(lab.getByLabel(/Calculated total of income categories/)).toHaveValue('85000')
  await expect(lab.getByText('Ration card type (pink or white) — applicant — pending')).toBeVisible()
  await expect(lab.getByText('Other income source description — conditional — pending')).toBeVisible()
  await expect(lab.getByLabel(/House number/)).toHaveValue('16-101')
  await lab.getByRole('button', { name: 'Confirm test values' }).click()
  await lab.getByRole('button', { name: 'Create numbered engineering preview' }).click()
  await expect(lab.getByRole('status')).toContainText('Numbered engineering preview ready')
  await page.screenshot({ path: testInfo.outputPath('increment-4a-calibration-pdf-ready.png'), fullPage: true })
  const download = page.waitForEvent('download')
  await lab.getByRole('link', { name: 'Download engineering preview' }).click()
  const downloadedFile = await download
  await downloadedFile.saveAs(testInfo.outputPath('increment-4a-demonstration-draft.pdf'))
  const stream = await downloadedFile.createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const pdf = await PDFDocument.load(Buffer.concat(chunks))
  expect(pdf.getPageCount()).toBe(1)
  expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
  expect(pdf.getForm().getFields()).toHaveLength(0)
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const parsed = await getDocument({ data: new Uint8Array(Buffer.concat(chunks)), useSystemFonts: true }).promise
  const content = await (await parsed.getPage(1)).getTextContent()
  const text = content.items.filter((item) => 'str' in item).map((item) => 'str' in item ? item.str : '').join(' ')
  expect(text).toContain('DEMONSTRATION DRAFT — NOT FOR SUBMISSION')
  expect(text).toContain('01')
  expect(text).toContain('21')
  expect(text).toContain('22')

  await lab.getByRole('button', { name: 'Create clean demonstration PDF' }).click()
  await expect(lab.getByRole('status')).toContainText('Clean demonstration draft ready')
  const cleanDownload = page.waitForEvent('download')
  await lab.getByRole('link', { name: 'Download clean demonstration PDF' }).click()
  const cleanFile = await cleanDownload
  await cleanFile.saveAs(testInfo.outputPath('increment-4a-clean-demonstration.pdf'))
  const cleanStream = await cleanFile.createReadStream()
  const cleanChunks: Buffer[] = []
  for await (const chunk of cleanStream) cleanChunks.push(Buffer.from(chunk))
  const cleanParsed = await getDocument({ data: new Uint8Array(Buffer.concat(cleanChunks)), useSystemFonts: true }).promise
  const cleanItems = (await (await cleanParsed.getPage(1)).getTextContent()).items
    .filter((item) => 'str' in item)
    .map((item) => 'str' in item ? item.str : '')
  expect(cleanItems).toContain('DEMONSTRATION DRAFT — NOT FOR SUBMISSION')
  expect(cleanItems).toContain('85,000')
  expect(cleanItems).toContain('20,000')
  expect(cleanItems).toContain('5,000')
  expect(cleanItems).not.toContain('01')
  expect(cleanItems).not.toContain('21')
  await expect(lab.getByRole('button', { name: 'Generate actual government draft' })).toHaveCount(0)
  await expect(lab.getByRole('link', { name: 'Download actual draft' })).toHaveCount(0)

  await lab.getByLabel(/District/).fill('Another district')
  await expect(lab.getByRole('link', { name: 'Download engineering preview' })).toHaveCount(0)
  await expect(lab.getByRole('link', { name: 'Download clean demonstration PDF' })).toHaveCount(0)
  await expect(lab.getByText('Test values have not been confirmed.')).toBeVisible()
  await lab.getByLabel(/Ward or village/).fill('A fictional village name that is too long to fit '.repeat(8))
  await lab.getByRole('button', { name: 'Confirm test values' }).click()
  await lab.getByRole('button', { name: 'Create numbered engineering preview' }).click()
  await expect(lab.getByRole('status')).toContainText('exceeds the mapped area')
  await expect(lab.getByRole('link', { name: 'Download engineering preview' })).toHaveCount(0)
  await lab.getByRole('button', { name: 'Clear test session' }).click()
  await expect(lab.getByRole('link', { name: 'Download engineering preview' })).toHaveCount(0)
  await expect(lab.getByRole('link', { name: 'Download clean demonstration PDF' })).toHaveCount(0)
})

test('shared Telugu text renderer fits mapped rectangles and rejects genuine overflow', async ({ page }, testInfo) => {
  await page.goto('/dev/readiness')
  const result = await page.evaluate(async () => {
    const { createTextOverlayRenderer } = await import('/src/pdf/rendering.ts')
    const { telanganaIncomeTemplate } = await import('/src/templates/telangana/income-certificate.ts')
    const render = await createTextOverlayRenderer()
    const samples = [
      ['రంగారెడ్డి జిల్లా', 'district', 75, 12],
      ['బడంగ్‌పేట్', 'ward-village', 55, 12],
      ['Rangareddy జిల్లా', 'mixed-script', 75, 12],
    ] as const
    const images = []
    for (const [text, label, width, height] of samples) {
      images.push(await render(text, label, width, height, 8, 'left'))
    }
    const fitCases = [
      ['opening-blank-1', 'లక్ష్మీదేవి నారాయణమ్మ'],
      ['opening-blank-2', 'శ్రీకాంత్ కుమార్'],
      ['mandal', 'చింతలపల్లి మండలం'],
      ['district', 'రంగారెడ్డి జిల్లా'],
      ['business-description', 'చిన్న కిరాణా దుకాణం'],
      ['daily-wage-description', 'వ్యవసాయ కూలి పని'],
      ['ward-village', 'బడంగ్‌పేట్ గ్రామం'],
    ] as const
    const fittedCases = []
    for (const [fieldId, text] of fitCases) {
      const field = telanganaIncomeTemplate.fields.find((item) => item.id === fieldId)!
      const mapping = field.mapping
      const boxes = mapping?.kind === 'coordinate'
        ? [mapping]
        : mapping?.kind === 'coordinate-multiline' ? mapping.segments : []
      const rendered = await render.renderRegions(
        text,
        fieldId,
        boxes.map(({ width, height, alignment }) => ({ width, height, alignment })),
        8,
      )
      fittedCases.push({ fieldId, imageSizes: rendered.map((bytes) => bytes.length) })
    }
    const longVillage = await render.renderRegions(
      'చిన్నపల్లె గ్రామం',
      'long-ward-village',
      [{ width: 55, height: 12 }, { width: 60, height: 12 }],
      8,
    )
    let overflowError = ''
    try {
      await render('A'.repeat(200), 'long-word', 50, 12, 8, 'left')
    } catch (error) {
      overflowError = error instanceof Error ? error.message : String(error)
    }
    let districtOverflowError = ''
    try {
      await render('రంగారెడ్డి జిల్లా తెలంగాణ రాష్ట్రం', 'district', 75, 12, 8, 'left')
    } catch (error) {
      districtOverflowError = error instanceof Error ? error.message : String(error)
    }
    let villageOverflowError = ''
    try {
      await render.renderRegions(
        'చిన్నపల్లె గ్రామం గిరిజన ప్రాంతం బడంగ్‌పేట్ నివాస ప్రాంతం',
        'long-ward-village',
        [{ width: 55, height: 12 }, { width: 60, height: 12 }],
        8,
      )
    } catch (error) {
      villageOverflowError = error instanceof Error ? error.message : String(error)
    }
    const image = new Image()
    image.src = `data:image/png;base64,${btoa(String.fromCharCode(...images[0]!))}`
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas image inspection is unavailable.')
    context.drawImage(image, 0, 0)
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    const visiblePixels = Array.from({ length: pixels.length / 4 }, (_, index) => pixels[index * 4 + 3]!)
      .filter((alpha) => alpha > 0).length
    const preview = document.createElement('img')
    preview.alt = 'Telugu text fitting sample'
    preview.src = image.src
    preview.style.cssText = 'background:#fff;border:1px solid #999;image-rendering:auto;max-width:100%'
    document.body.append(preview)
    return { imageSizes: images.map((bytes) => bytes.length), fittedCases, longVillageSizes: longVillage.map((bytes) => bytes.length), visiblePixels, overflowError, districtOverflowError, villageOverflowError }
  })
  expect(result.imageSizes.every((size) => size > 100)).toBe(true)
  expect(result.fittedCases).toHaveLength(7)
  expect(result.fittedCases.every((item) => item.imageSizes.length > 0 && item.imageSizes.every((size) => size > 100))).toBe(true)
  expect(result.longVillageSizes).toHaveLength(2)
  expect(result.longVillageSizes.every((size) => size > 100)).toBe(true)
  expect(result.visiblePixels).toBeGreaterThan(0)
  expect(result.overflowError).toContain('long-word is too long to fit')
  expect(result.districtOverflowError).toContain('district is too long to fit')
  expect(result.villageOverflowError).toContain('long-ward-village is too long to fit')
  await page.screenshot({ path: testInfo.outputPath('telangana-2c2-3-telugu-overlay.png'), fullPage: true })
})

test('verified synthetic mappings render Indic overlays and reject unsupported glyphs', async ({ page }) => {
  await page.goto('/dev/readiness')
  const result = await page.evaluate(async () => {
    const pdfModule = '/src/diagnostics/pdf.ts'
    const templateModule = '/src/templates/telangana/income-certificate.ts'
    const fillModule = '/src/pdf/fill.ts'
    const sessionModule = '/src/engine/session-types.ts'
    const { createSyntheticTemplate } = await import(pdfModule)
    const { telanganaIncomeTemplate } = await import(templateModule)
    const { fillVerifiedPdf } = await import(fillModule)
    const { confirmPdfAnswers } = await import(sessionModule)
    const source: Uint8Array = await createSyntheticTemplate()
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(source).buffer))
    const sha256 = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
    const field = {
      ...telanganaIncomeTemplate.fields.find((item) => item.id === 'opening-blank-1')!,
      mapping: { kind: 'coordinate', pageIndex: 0, x: 182, y: 682, width: 336, height: 24, fontSize: 15, alignment: 'left', status: 'verified' },
    }
    const template = { ...telanganaIncomeTemplate, incomeReconciliation: undefined, incomeWordsConsistency: undefined, sha256, fields: [field] }
    const sizes = []
    for (const value of ['లక్ష్మి దేవి', 'सुनीता देवी']) {
      sizes.push((await fillVerifiedPdf(source, template, confirmPdfAnswers({ [field.id]: value }))).length)
    }
    let error = ''
    try {
      await fillVerifiedPdf(source, template, confirmPdfAnswers({ [field.id]: '😀' }))
    } catch (reason) {
      error = reason instanceof Error ? reason.message : String(reason)
    }
    return { sizes, error }
  })
  expect(result.sizes.every((size) => size > 1000)).toBe(true)
  expect(result.error).toContain('character not supported by the bundled fonts')
})
