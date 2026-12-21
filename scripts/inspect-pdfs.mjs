import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const strict = process.argv.includes('--strict')
const args = process.argv.slice(2).filter((arg) => arg !== '--strict')
const directory = resolve('local-forms')
let files = args.map((file) => resolve(file))
if (!files.length) {
  try {
    files = (await readdir(directory)).filter((name) => name.toLowerCase().endsWith('.pdf')).map((name) => join(directory, name))
  } catch (error) {
    console.error(`Cannot read ${directory}: ${error.message}`)
    process.exitCode = 1
  }
}
if (!files.length) {
  console.log(JSON.stringify({ status: 'pending', message: 'No PDFs found', expected: ['IncomeGeneralApplicationForm.pdf', 'Pension-Form.pdf', 'snap_app_seniors_english_7.2026-complete.pdf'].map((name) => join(directory, name)) }, null, 2))
  if (strict) process.exitCode = 1
}
for (const file of files) {
  let task
  try {
    const bytes = await readFile(file)
    task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
    const pdf = await task.promise
    const pages = []
    let textItems = 0
    for (let index = 1; index <= pdf.numPages; index++) {
      const page = await pdf.getPage(index)
      const view = page.getViewport({ scale: 1 })
      const content = await page.getTextContent()
      textItems += content.items.filter((item) => 'str' in item && item.str.trim()).length
      pages.push({ page: index, width: view.width, height: view.height, rotation: view.rotation })
    }
    let fields = null
    let fieldError = null
    try { fields = await pdf.getFieldObjects() ?? {} } catch (error) { fieldError = String(error) }
    console.log(JSON.stringify({ fileName: basename(file), fileSizeBytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), parseStatus: 'success', pageCount: pdf.numPages, pages, acroFormInspection: fieldError ? 'error' : 'success', acroFormError: fieldError, acroFormFieldObjects: fields, extractedTextItems: textItems, textExtractionStatus: textItems ? 'text-items-extracted' : 'no-text-items', textQuality: 'not verified; extracted characters may be incorrectly encoded', coordinatePlacementRequired: fields ? Object.keys(fields).length === 0 : null, manualMappingVerification: 'pending' }, null, 2))
    if (strict && fieldError) process.exitCode = 1
  } catch (error) {
    console.error(JSON.stringify({ fileName: basename(file), parseStatus: 'error', error: String(error), manualMappingVerification: 'pending' }, null, 2))
    process.exitCode = 1
  } finally {
    if (task) await task.destroy()
  }
}
