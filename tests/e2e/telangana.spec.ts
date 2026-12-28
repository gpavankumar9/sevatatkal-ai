import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { PDFDocument } from 'pdf-lib'

const localPdf = join(process.cwd(), 'local-forms', 'IncomeGeneralApplicationForm.pdf')

test('mapping lab rejects an unrelated file and keeps draft generation disabled', async ({ page }) => {
  await page.goto('/dev/readiness')
  const lab = page.getByRole('region', { name: 'Telangana mapping readiness' })
  await expect(lab).toBeVisible()
  await lab.getByLabel('Select local Telangana PDF').setInputFiles({
    name: 'unrelated.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('%PDF-1.4\nnot the expected document'),
  })

  await expect(lab.getByRole('status')).toContainText('checksum does not match')
  await expect(lab.getByRole('button', { name: 'Generate actual government draft' })).toBeDisabled()
  await expect(lab.getByLabel(/District/)).toBeEmpty()
  await lab.getByRole('button', { name: 'Load fictional test data' }).click()
  await expect(lab.getByLabel(/District/)).toHaveValue('Example district')
  await lab.getByRole('button', { name: 'Confirm test values' }).click()
  await expect(lab.getByText('Test values confirmed for review.', { exact: false })).toBeVisible()
  await lab.getByLabel(/District/).fill('Another district')
  await expect(lab.getByText('Test values have not been confirmed.')).toBeVisible()
  await lab.getByRole('button', { name: 'Clear test session' }).click()
  await expect(lab.getByLabel(/District/)).toBeEmpty()
  await expect(lab.getByRole('button', { name: 'Create calibration PDF' })).toBeDisabled()
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
})

test('local source can produce a separate calibration document', async ({ page }) => {
  test.skip(!existsSync(localPdf), 'Local government PDF is not available; it is not included in CI.')
  await page.goto('/dev/readiness')
  const lab = page.getByRole('region', { name: 'Telangana mapping readiness' })
  await lab.getByLabel('Select local Telangana PDF').setInputFiles(localPdf)
  await expect(lab.getByRole('status')).toContainText('Checksum, page count, size and rotation match')
  await lab.getByRole('button', { name: 'Load fictional test data' }).click()
  await lab.getByRole('button', { name: 'Confirm test values' }).click()
  await lab.getByRole('button', { name: 'Create calibration PDF' }).click()
  await expect(lab.getByRole('status')).toContainText('Calibration PDF ready')
  const download = page.waitForEvent('download')
  await lab.getByRole('link', { name: 'Download calibration PDF' }).click()
  const stream = await (await download).createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const pdf = await PDFDocument.load(Buffer.concat(chunks))
  expect(pdf.getPageCount()).toBe(1)
  expect(pdf.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
  await lab.getByRole('button', { name: 'Generate actual government draft' }).click()
  await expect(lab.getByRole('status')).toContainText('Unsigned incomplete draft generated')
  const draftDownload = page.waitForEvent('download')
  await lab.getByRole('link', { name: 'Download actual draft' }).click()
  const draftStream = await (await draftDownload).createReadStream()
  const draftChunks: Buffer[] = []
  for await (const chunk of draftStream) draftChunks.push(Buffer.from(chunk))
  const draftBytes = Buffer.concat(draftChunks)
  const draft = await PDFDocument.load(draftBytes)
  expect(draft.getPageCount()).toBe(1)
  expect(draft.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const parsed = await getDocument({ data: new Uint8Array(draftBytes), useSystemFonts: true }).promise
  const content = await (await parsed.getPage(1)).getTextContent()
  const text = content.items.filter((item) => 'str' in item).map((item) => 'str' in item ? item.str : '').join(' ')
  expect(text).toContain('Female')
  expect(text).toContain('Example district')
  expect(text).toContain('80000')
  expect(text).toContain('Example shop')
  expect(text).toContain('Test ward')
  expect(text).toContain('123456789')
  expect(text).toContain('Example One')
  expect(text).toContain('Example Two')
  expect(text).toContain('Eighty thousand')
  await lab.getByLabel(/District/).fill('Another district')
  await expect(lab.getByRole('link', { name: 'Download actual draft' })).toHaveCount(0)
  await expect(lab.getByText('Test values have not been confirmed.')).toBeVisible()
  await lab.getByLabel(/Ward or village/).fill('A fictional village name that is too long to fit')
  await lab.getByRole('button', { name: 'Confirm test values' }).click()
  await lab.getByRole('button', { name: 'Generate actual government draft' }).click()
  await expect(lab.getByRole('status')).toContainText('exceeds the mapped area')
  await expect(lab.getByRole('link', { name: 'Download actual draft' })).toHaveCount(0)
  await lab.getByRole('button', { name: 'Clear test session' }).click()
  await expect(lab.getByRole('link', { name: 'Download calibration PDF' })).toHaveCount(0)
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
      ...telanganaIncomeTemplate.fields[0],
      mapping: { kind: 'coordinate', pageIndex: 0, x: 182, y: 682, width: 336, height: 24, fontSize: 15, alignment: 'left', status: 'verified' },
    }
    const template = { ...telanganaIncomeTemplate, incomeReconciliation: undefined, sha256, fields: [field] }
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
