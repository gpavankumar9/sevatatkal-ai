import { PDFCheckBox, PDFDocument, PDFRadioGroup, PDFTextField, StandardFonts, type PDFFont } from 'pdf-lib'
import { completeTemplateSchema, type CompleteTemplate } from '../engine/form-contract'
import { verifyPdfSource } from './source-validation'
import { validateValue } from '../engine/validation'
import type { ConfirmedPdfAnswers } from '../engine/session-types'
import { createTextOverlayRenderer } from './rendering'

type TextLayout = { lines: string[]; size: number; lineHeight: number }

function fitPdfText(text: string, font: PDFFont, width: number, height: number, fontSize: number): TextLayout | null {
  const availableWidth = width - 4
  const availableHeight = height - 2
  const words = text.trim().split(/\s+/u)
  if (!text.trim() || availableWidth <= 0 || availableHeight <= 0) return null

  const minimumSize = Math.max(4, Math.min(fontSize, 6))
  for (let size = fontSize; size >= minimumSize; size -= 0.5) {
    const lines: string[] = []
    let line = ''
    let fits = true
    for (const word of words) {
      if (font.widthOfTextAtSize(word, size) > availableWidth) {
        fits = false
        break
      }
      const proposed = line ? `${line} ${word}` : word
      if (line && font.widthOfTextAtSize(proposed, size) > availableWidth) {
        lines.push(line)
        line = word
      } else {
        line = proposed
      }
    }
    if (!fits) continue
    if (line) lines.push(line)
    const lineHeight = font.heightAtSize(size)
    if (lines.length * lineHeight <= availableHeight) return { lines, size, lineHeight }
  }
  return null
}

function drawFittedText(
  pdf: PDFDocument,
  font: PDFFont,
  box: { pageIndex: number; x: number; y: number; width: number; height: number; fontSize: number; alignment: 'left' | 'center' | 'right' },
  layout: TextLayout,
) {
  const totalHeight = layout.lines.length * layout.lineHeight
  const descent = layout.lineHeight - font.heightAtSize(layout.size, { descender: false })
  const baseY = box.y + (box.height - totalHeight) / 2 + descent
  const horizontalInset = 2
  const availableWidth = box.width - horizontalInset * 2
  layout.lines.forEach((line, index) => {
    const width = font.widthOfTextAtSize(line, layout.size)
    const offset = box.alignment === 'center' ? (availableWidth - width) / 2 : box.alignment === 'right' ? availableWidth - width : 0
    pdf.getPage(box.pageIndex).drawText(line, {
      x: box.x + horizontalInset + offset,
      y: baseY + (layout.lines.length - index - 1) * layout.lineHeight,
      size: layout.size,
      font,
    })
  })
}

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
  const preflightErrors: string[] = []
  const fittedLayouts = new Map<string, TextLayout>()
  for (const field of template.fields) {
    if (['applicant', 'conditional'].includes(field.classification) && field.required === 'required' && !snapshot.answers[field.id]?.trim()) {
      preflightErrors.push(`A value is required for ${field.id}.`)
    }
  }
  for (const [id, value] of Object.entries(snapshot.answers)) {
    if (!value) continue
    const field = byId.get(id)
    if (!field || !['applicant', 'conditional'].includes(field.classification)) {
      preflightErrors.push(`Field ${id} is not eligible for automatic filling.`)
      continue
    }
    const validation = validateValue(value, {
      required: field.required === 'required',
      numeric: field.type === 'number' || field.type === 'currency',
      min: field.validation?.min,
      max: field.validation?.max,
      choices: field.type === 'boolean' ? ['true', 'false'] : field.choices,
    })
    if (validation.status !== 'valid') {
      preflightErrors.push(`Invalid value for ${id}: ${validation.message}`)
      continue
    }
    if (!validation.value) continue
    const mapping = field.mapping
    if (!mapping || mapping.status !== 'verified') {
      preflightErrors.push(`Mapping for ${id} is not verified.`)
      continue
    }
    if (mapping.kind === 'coordinate-choice') {
      if (!mapping.options.some((option) => option.value === validation.value)) {
        preflightErrors.push(`No verified choice mapping for ${id}.`)
      }
      continue
    }
    if (mapping.kind !== 'coordinate' || mapping.format === 'checkbox' || !/^[\x20-\x7e]+$/u.test(validation.value)) continue
    const layout = fitPdfText(validation.value, font, mapping.width, mapping.height, mapping.fontSize)
    if (!layout) {
      preflightErrors.push(`Value for ${id} exceeds the mapped area.`)
    } else {
      fittedLayouts.set(id, layout)
    }
  }
  if (preflightErrors.length) {
    throw new Error(`PDF preflight failed:\n${preflightErrors.map((error) => `- ${error}`).join('\n')}`)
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
        let fittedSize = mapping.fontSize
        for (const widget of widgets) {
          const rectangle = widget.getRectangle()
          const layout = fitPdfText(normalized, font, rectangle.width, rectangle.height, mapping.fontSize)
          if ((widget.getAppearanceCharacteristics()?.getRotation() ?? 0) % 360 !== 0 || !layout || layout.lines.length !== 1) {
            throw new Error(`Value for ${id} exceeds the mapped area or uses unsupported rotation.`)
          }
          fittedSize = Math.min(fittedSize, layout.size)
        }
        target.setText(normalized)
        target.setFontSize(fittedSize)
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
    const layout = fittedLayouts.get(id)
    if (!layout) throw new Error(`PDF preflight layout is missing for ${id}.`)
    drawFittedText(pdf, font, mapping, layout)
  }
  return pdf.save({ updateFieldAppearances: false })
}
