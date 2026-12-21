import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { PDFDocument } from 'pdf-lib'

const bytes = await readFile('local-forms/IncomeGeneralApplicationForm.pdf')
const hash = createHash('sha256').update(bytes).digest('hex')
if (hash !== '8cf8af22caa17bebebd1b1b634b8dd79d1e1726bcac0b4a86ede0ffbbfc8b522') throw new Error('Telangana source checksum mismatch')
const pdf = await PDFDocument.load(bytes)
if (pdf.getPageCount() !== 1) throw new Error('Unexpected page count')
const page = pdf.getPage(0)
if (page.getWidth() !== 612 || page.getHeight() !== 792 || page.getRotation().angle !== 0) throw new Error('Unexpected page dimensions or rotation')
if (pdf.getForm().getFields().length !== 0) throw new Error('Unexpected interactive fields')
console.log('PASS: Telangana checksum, page count, geometry, rotation and absence of AcroForm fields. Mapping verification remains pending.')
