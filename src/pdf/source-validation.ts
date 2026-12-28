import { PDFDocument } from 'pdf-lib'
import type { CompleteTemplate } from '../engine/form-contract'

export async function verifyPdfSource(bytes: Uint8Array, template: CompleteTemplate): Promise<void> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(bytes).buffer))
  const hash = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('')
  if (hash !== template.sha256) throw new Error('PDF checksum does not match the selected template.')
  const pdf = await PDFDocument.load(bytes)
  if (pdf.getPageCount() !== template.pages.length) throw new Error('PDF page count does not match the selected template.')
  pdf.getPages().forEach((page, index) => {
    const expected = template.pages[index]
    const size = page.getSize()
    if (size.width !== expected.width || size.height !== expected.height || page.getRotation().angle !== expected.rotation) throw new Error(`PDF page ${index + 1} dimensions or rotation do not match.`)
  })
  if (template.acroFormFieldCount !== undefined && pdf.getForm().getFields().length !== template.acroFormFieldCount) {
    throw new Error('PDF AcroForm field count does not match the selected template.')
  }
}
