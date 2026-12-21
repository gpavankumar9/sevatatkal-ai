import { PDFCheckBox, PDFDocument, PDFRadioGroup, PDFTextField, StandardFonts, type PDFFont } from 'pdf-lib'
import { completeTemplateSchema, type CompleteTemplate } from '../engine/form-contract'
import { verifyPdfSource } from './source-validation'
import { validateValue } from '../engine/validation'
import type { ConfirmedPdfAnswers } from '../engine/session-types'
import { createTextOverlayRenderer } from './rendering'

function drawMark(pdf: PDFDocument, font: PDFFont, box: { pageIndex: number; x: number; y: number; width: number; height: number; fontSize: number }) {
  const width = font.widthOfTextAtSize('X', box.fontSize)
  const height = font.heightAtSize(box.fontSize)
  if (width > box.width || height > box.height) throw new Error('Checkbox mark exceeds the mapped area.')
  const descent = height - font.heightAtSize(box.fontSize, { descender: false })
  pdf.getPage(box.pageIndex).drawText('X', { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2 + descent, size: box.fontSize, font })
}

export async function fillVerifiedPdf(bytes: Uint8Array, input: CompleteTemplate, snapshot: ConfirmedPdfAnswers): Promise<Uint8Array> {
  if (!snapshot || snapshot.status !== 'confirmed' || !snapshot.answers) throw new Error('A confirmed application snapshot is required.')
  const template = completeTemplateSchema.parse(input)
  await verifyPdfSource(bytes, template)
  const pdf = await PDFDocument.load(bytes)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  let overlay: Awaited<ReturnType<typeof createTextOverlayRenderer>> | undefined
  const byId = new Map(template.fields.map((field) => [field.id, field]))
  for (const field of template.fields) {
    if (['applicant', 'conditional'].includes(field.classification) && field.required === 'required' && !snapshot.answers[field.id]?.trim()) {
      throw new Error(`A value is required for ${field.id}.`)
    }
  }
  for (const [id, value] of Object.entries(snapshot.answers)) {
    if (!value) continue
    const field = byId.get(id)
    if (!field || !['applicant', 'conditional'].includes(field.classification)) throw new Error(`Field ${id} is not eligible for automatic filling.`)
    const validation = validateValue(value, {
      required: field.required === 'required',
      numeric: field.type === 'number' || field.type === 'currency',
      min: field.validation?.min,
      max: field.validation?.max,
      choices: field.type === 'boolean' ? ['true', 'false'] : field.choices,
    })
    if (validation.status !== 'valid') throw new Error(`Invalid value for ${id}: ${validation.message}`)
    if (!validation.value) continue
    const mapping = field.mapping
    if (!mapping || mapping.status !== 'verified') throw new Error(`Mapping for ${id} is not verified.`)
    const normalized = validation.value
    if (mapping.kind === 'coordinate-choice') {
      const option = mapping.options.find((item) => item.value === normalized)
      if (!option) throw new Error(`No verified choice mapping for ${id}.`)
      drawMark(pdf, font, option)
      continue
    }
    if (mapping.kind === 'acroform') {
      const target = pdf.getForm().getFieldMaybe(mapping.name)
      if (!target) throw new Error(`AcroForm field ${mapping.name} was not found.`)
      if (target instanceof PDFCheckBox && field.type === 'boolean') {
        if (normalized === 'true') target.check()
        else target.uncheck()
        target.updateAppearances()
      } else if (target instanceof PDFRadioGroup && field.type === 'single-choice') {
        if (!target.getOptions().includes(normalized)) throw new Error(`AcroForm choice for ${id} is not available in the source.`)
        target.select(normalized)
        target.updateAppearances()
      } else if (target instanceof PDFTextField && !['boolean', 'single-choice', 'multiple-choice'].includes(field.type)) {
        if (!/^[\x20-\x7e]+$/u.test(normalized)) throw new Error(`AcroForm Unicode rendering is not supported for ${id}.`)
        if (!mapping.fontSize || target.isMultiline() || target.isCombed()) throw new Error(`AcroForm text layout is not supported for ${id}.`)
        const widgets = target.acroField.getWidgets()
        if (!widgets.length) throw new Error(`AcroForm field ${id} has no visible widget.`)
        const textWidth = font.widthOfTextAtSize(normalized, mapping.fontSize)
        const textHeight = font.heightAtSize(mapping.fontSize)
        for (const widget of widgets) {
          const rectangle = widget.getRectangle()
          if ((widget.getAppearanceCharacteristics()?.getRotation() ?? 0) % 360 !== 0 || textWidth + 4 > rectangle.width || textHeight + 4 > rectangle.height) throw new Error(`Value for ${id} exceeds the mapped area or uses unsupported rotation.`)
        }
        target.setText(normalized)
        target.setFontSize(mapping.fontSize)
        target.updateAppearances(font)
      } else {
        throw new Error(`AcroForm field type does not match ${id} or is unsupported.`)
      }
      continue
    }
    if (mapping.format === 'checkbox') {
      if (normalized === 'true') drawMark(pdf, font, mapping)
      continue
    }
    if (!/^[\x20-\x7e]+$/u.test(normalized)) {
      overlay ??= await createTextOverlayRenderer()
      const png = await overlay(normalized, id, mapping.width, mapping.height, mapping.fontSize, mapping.alignment)
      const image = await pdf.embedPng(png)
      pdf.getPage(mapping.pageIndex).drawImage(image, { x: mapping.x, y: mapping.y, width: mapping.width, height: mapping.height })
      continue
    }
    const width = font.widthOfTextAtSize(normalized, mapping.fontSize)
    const height = font.heightAtSize(mapping.fontSize)
    if (width > mapping.width || height > mapping.height) throw new Error(`Value for ${id} exceeds the mapped area.`)
    const offset = mapping.alignment === 'center' ? (mapping.width - width) / 2 : mapping.alignment === 'right' ? mapping.width - width : 0
    const descent = height - font.heightAtSize(mapping.fontSize, { descender: false })
    pdf.getPage(mapping.pageIndex).drawText(normalized, { x: mapping.x + offset, y: mapping.y + (mapping.height - height) / 2 + descent, size: mapping.fontSize, font })
  }
  return pdf.save({ updateFieldAppearances: false })
}
