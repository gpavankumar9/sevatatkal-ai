import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { completeTemplateSchema, type CompleteTemplate } from '../engine/form-contract'
import type { ConfirmedPdfAnswers } from '../engine/session-types'
import { validateValue } from '../engine/validation'
import { verifyPdfSource } from './source-validation'
import { createTextOverlayRenderer } from './rendering'

export async function createCalibrationPdf(bytes: Uint8Array, input: CompleteTemplate, snapshot?: ConfirmedPdfAnswers): Promise<Uint8Array> {
  const template = completeTemplateSchema.parse(input)
  await verifyPdfSource(bytes, template)
  if (snapshot && snapshot.status !== 'confirmed') throw new Error('Test values must be confirmed before calibration.')
  for (const [id, value] of Object.entries(snapshot?.answers ?? {})) {
    if (!value) continue
    const field = template.fields.find((item) => item.id === id)
    if (!field || !['applicant', 'conditional'].includes(field.classification) || field.mapping?.kind !== 'coordinate' || field.mapping.format === 'checkbox') {
      throw new Error(`Field ${id} is not eligible for test calibration.`)
    }
  }
  const pdf = await PDFDocument.load(bytes)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  let overlay: Awaited<ReturnType<typeof createTextOverlayRenderer>> | undefined
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize()
    page.drawText('CALIBRATION ONLY - DO NOT SUBMIT', { x: 4, y: height - 12, size: 7, font, color: rgb(0.8, 0, 0) })
    for (let x = 0; x < width; x += 50) {
      page.drawLine({ start: { x, y: 0 }, end: { x, y: height }, thickness: 0.3, color: rgb(0.8, 0, 0), opacity: 0.6 })
      page.drawText(String(x), { x: x + 1, y: 2, size: 6, font, color: rgb(0.8, 0, 0) })
    }
    for (const field of template.fields) {
      const mapping = field.mapping
      if (!mapping || mapping.kind !== 'coordinate') continue
      const page = pdf.getPage(mapping.pageIndex)
      page.drawRectangle({ x: mapping.x, y: mapping.y, width: mapping.width, height: mapping.height, borderWidth: 0.8, borderColor: rgb(0, 0, 0.8) })
      page.drawText(field.id, { x: mapping.x, y: mapping.y + mapping.height + 1, size: 5, font, color: rgb(0, 0, 0.8) })
      const value = snapshot?.answers[field.id]
      if (!value) continue
      if (!['applicant', 'conditional'].includes(field.classification)) throw new Error(`Field ${field.id} is not eligible for test filling.`)
      const validation = validateValue(value, { required: false, numeric: field.type === 'number' || field.type === 'currency', min: field.validation?.min, max: field.validation?.max, choices: field.choices })
      if (validation.status !== 'valid') throw new Error(`Invalid test value for ${field.id}: ${validation.message}`)
      if (!validation.value) continue
      if (!/^[\x20-\x7e]+$/u.test(validation.value)) {
        overlay ??= await createTextOverlayRenderer()
        const image = await pdf.embedPng(await overlay(validation.value, field.id, mapping.width, mapping.height, mapping.fontSize, mapping.alignment))
        page.drawImage(image, { x: mapping.x, y: mapping.y, width: mapping.width, height: mapping.height })
      } else {
        let fontSize = mapping.fontSize
        let width = font.widthOfTextAtSize(validation.value, fontSize)
        while (width > mapping.width && fontSize > 4) {
          fontSize = Math.max(4, fontSize - 0.5)
          width = font.widthOfTextAtSize(validation.value, fontSize)
        }
        const height = font.heightAtSize(fontSize)
        if (width > mapping.width || height > mapping.height) {
          throw new Error(`Test value for ${field.id} exceeds the mapped area even at the minimum font size.`)
        }
        const offset = mapping.alignment === 'center' ? (mapping.width - width) / 2 : mapping.alignment === 'right' ? mapping.width - width : 0
        const descent = height - font.heightAtSize(fontSize, { descender: false })
        page.drawText(validation.value, { x: mapping.x + offset, y: mapping.y + (mapping.height - height) / 2 + descent, size: fontSize, font })
      }
    }
    for (let y = 0; y < height; y += 50) {
      page.drawLine({ start: { x: 0, y }, end: { x: width, y }, thickness: 0.3, color: rgb(0.8, 0, 0), opacity: 0.6 })
      page.drawText(String(y), { x: 2, y: y + 1, size: 6, font, color: rgb(0.8, 0, 0) })
    }
  }
  return pdf.save()
}
