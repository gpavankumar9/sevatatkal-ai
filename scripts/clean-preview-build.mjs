import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { loadEnv } from 'vite'
import { PDFDocument } from 'pdf-lib'

const approvedDirectory = 'dist/forms/approved'
await Promise.all([
  rm('dist/tests', { recursive: true, force: true }),
  rm('dist/screenshots', { recursive: true, force: true }),
  rm(approvedDirectory, { recursive: true, force: true }),
])

const env = loadEnv('production', process.cwd(), 'VITE_')
if (env.VITE_TELANGANA_USE_HOSTED_FORM === 'true') {
  if (process.env.SEVATATKAL_TEMPLATE_REUSE_APPROVED !== 'true') {
    throw new Error('Hosted form build requires explicit permission to redistribute the blank source PDF.')
  }
  const source = process.env.SEVATATKAL_APPROVED_TEMPLATE_SOURCE || 'local-forms/IncomeGeneralApplicationForm.pdf'
  const bytes = await readFile(source)
  const hash = createHash('sha256').update(bytes).digest('hex')
  if (hash !== '8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522') {
    throw new Error('Hosted form build rejected: source PDF checksum mismatch.')
  }
  const pdf = await PDFDocument.load(bytes)
  const page = pdf.getPage(0)
  if (pdf.getPageCount() !== 1 || page.getWidth() !== 612 || page.getHeight() !== 792
    || page.getRotation().angle !== 0 || pdf.getForm().getFields().length !== 0) {
    throw new Error('Hosted form build rejected: source PDF geometry or form fields mismatch.')
  }
  await mkdir(approvedDirectory, { recursive: true })
  await writeFile(approvedDirectory + '/telangana-income.pdf', bytes)
  console.log('Verified blank Telangana form staged for hosted-template preview.')
}
