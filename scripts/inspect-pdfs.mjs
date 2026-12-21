import { createHash } from 'node:crypto'
import { statSync, readFileSync, readdirSync, existsSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const args = process.argv.slice(2)
const localForms = resolve('local-forms')
const files = args.length
  ? args.map((file) => resolve(file))
  : existsSync(localForms)
    ? readdirSync(localForms).filter((name) => name.toLowerCase().endsWith('.pdf')).map((name) => join(localForms, name))
    : []

if (!files.length) {
  console.log(JSON.stringify({
    status: 'PENDING',
    message: 'No PDF files found',
    expected: ['IncomeGeneralApplicationForm.pdf', 'Pension-Form.pdf', 'Pension-Form-Hindi.pdf', 'snap_app_seniors_english_7.2026-complete.pdf'],
  }, null, 2))
  process.exit(0)
}

for (const file of files) {
  const bytes = readFileSync(file)
  const hash = createHash('sha256').update(bytes).digest('hex')
  const loadingTask = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
  try {
    const pdf = await loadingTask.promise
    const pages = []
    for (let index = 1; index <= pdf.numPages; index += 1) {
      const page = await pdf.getPage(index)
      const viewport = page.getViewport({ scale: 1 })
      pages.push({ page: index, width: viewport.width, height: viewport.height, rotation: viewport.rotation })
    }

    let acroFields = {}
    let acroFormAvailable = true
    try {
      acroFields = await pdf.getFieldObjects() ?? {}
    } catch {
      acroFormAvailable = false
    }

    console.log(JSON.stringify({
      fileName: basename(file),
      fileSizeBytes: statSync(file).size,
      sha256: hash,
      pageCount: pdf.numPages,
      pages,
      acroFormAvailable,
      acroFormFieldObjects: acroFields,
      textExtractionAvailable: pages.length > 0,
      coordinatePlacementRequired: acroFormAvailable && Object.keys(acroFields).length === 0,
      verified: true,
      assumptions: [],
    }, null, 2))
  } catch (error) {
    console.log(JSON.stringify({
      fileName: basename(file),
      fileSizeBytes: statSync(file).size,
      sha256: hash,
      verified: false,
      assumptions: [],
      inspectionError: String(error),
    }, null, 2))
  } finally {
    await loadingTask.destroy()
  }
}
