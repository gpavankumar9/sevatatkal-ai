import { PDFCheckBox, PDFDocument, PDFRadioGroup, PDFTextField, StandardFonts, type PDFFont } from 'pdf-lib'
import { completeTemplateSchema, type CompleteTemplate } from '../engine/form-contract'
import { verifyPdfSource } from './source-validation'
import { validateValue } from '../engine/validation'
import type { ConfirmedPdfAnswers } from '../engine/session-types'
import { createTextOverlayRenderer, type TextOverlayRegion } from './rendering'
import { fitTextIntoRegions } from './text-fitting'
import { formatPdfOutputValue, hasIncomePdfData, reconcilePdfIncome, textCoordinateSegments } from './field-output'

type TextLayout = { fontSize: number; lineHeight: number; linesByRegion: string[][] }

function drawFittedText(
  pdf: PDFDocument,
  font: PDFFont,
  boxes: ReturnType<typeof textCoordinateSegments>,
  layout: TextLayout,
) {
  boxes.forEach((box, regionIndex) => {
    const lines = layout.linesByRegion[regionIndex] ?? []
    if (!lines.length) return
    const totalHeight = lines.length * layout.lineHeight
    const descent = layout.lineHeight - font.heightAtSize(layout.fontSize, { descender: false })
    const baseY = box.y + (box.height - totalHeight) / 2 + descent
    const horizontalInset = 4
    const availableWidth = box.width - horizontalInset * 2
    lines.forEach((line, index) => {
      const width = font.widthOfTextAtSize(line, layout.fontSize)
      const offset = box.alignment === 'center' ? (availableWidth - width) / 2 : box.alignment === 'right' ? availableWidth - width : 0
      pdf.getPage(box.pageIndex).drawText(line, {
        x: box.x + horizontalInset + offset,
        y: baseY + (lines.length - index - 1) * layout.lineHeight,
        size: layout.fontSize,
        font,
      })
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
  const totalMappingVerified = template.fields.some((field) =>
    field.id === template.incomeReconciliation?.calculatedTotalFieldId && field.mapping?.status === 'verified',
  )
  const answers = hasIncomePdfData(template, snapshot.answers) || totalMappingVerified
    ? reconcilePdfIncome(template, snapshot.answers)
    : { ...snapshot.answers }
  const pdf = await PDFDocument.load(bytes)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  let overlay: Awaited<ReturnType<typeof createTextOverlayRenderer>> | undefined
  const byId = new Map(template.fields.map((field) => [field.id, field]))
  const preflightErrors: string[] = []
  const fittedLayouts = new Map<string, TextLayout>()
  const fittedOverlays = new Map<string, Uint8Array[]>()
  for (const field of template.fields) {
    if (['applicant', 'conditional'].includes(field.classification) && field.required === 'required' && !answers[field.id]?.trim()) {
      preflightErrors.push(`A value is required for ${field.id}.`)
    }
  }
  for (const [id, value] of Object.entries(answers)) {
    if (!value) continue
    const field = byId.get(id)
    const isCalculatedTotal = id === template.incomeReconciliation?.calculatedTotalFieldId
      && field?.classification === 'calculated'
      && field.type === 'calculated'
    if (!field || (!['applicant', 'conditional'].includes(field.classification) && !isCalculatedTotal)) {
      preflightErrors.push(`Field ${id} is not eligible for automatic filling.`)
      continue
    }
    const validationValue = isCalculatedTotal ? value : validateValue(value, {
      required: field.required === 'required',
      numeric: field.type === 'number' || field.type === 'currency',
      min: field.validation?.min,
      max: field.validation?.max,
      choices: field.type === 'boolean' ? ['true', 'false'] : field.choices,
    })
    if (typeof validationValue !== 'string' && validationValue.status !== 'valid') {
      preflightErrors.push(`Invalid value for ${id}: ${validationValue.message}`)
      continue
    }
    const normalized = typeof validationValue === 'string' ? validationValue : validationValue.value
    if (!normalized) continue
    const mapping = field.mapping
    if (!mapping || mapping.status !== 'verified') {
      preflightErrors.push(`Mapping for ${id} is not verified.`)
      continue
    }
    if (mapping.kind === 'coordinate-choice') {
      if (!mapping.options.some((option) => option.value === normalized)) {
        preflightErrors.push(`No verified choice mapping for ${id}.`)
      }
      continue
    }
    if (mapping.kind === 'acroform' || (mapping.kind === 'coordinate' && mapping.format === 'checkbox')) continue
    const outputValue = formatPdfOutputValue(field, normalized, template.documentLanguage, template.dateFormat, field.type === 'currency' || isCalculatedTotal)
    const boxes = textCoordinateSegments(mapping)
    if (!boxes.length) {
      preflightErrors.push(`Text mapping for ${id} has no coordinate regions.`)
      continue
    }
    if (!/^[\x20-\x7e]+$/u.test(outputValue)) {
      overlay ??= await createTextOverlayRenderer()
      const regions: TextOverlayRegion[] = boxes.map(({ width, height, alignment }) => ({ width, height, alignment }))
      fittedOverlays.set(id, await overlay.renderRegions(outputValue, id, regions, Math.min(...boxes.map((box) => box.fontSize))))
      continue
    }
    const layout = fitTextIntoRegions(
      outputValue,
      boxes,
      Math.min(...boxes.map((box) => box.fontSize)),
      (text, size) => font.widthOfTextAtSize(text, size),
    )
    if (!layout) {
      preflightErrors.push(`Value for ${id} exceeds the mapped area.`)
    } else {
      fittedLayouts.set(id, layout)
    }
  }
  if (preflightErrors.length) {
    throw new Error(`PDF preflight failed:\n${preflightErrors.map((error) => `- ${error}`).join('\n')}`)
  }
  for (const [id, value] of Object.entries(answers)) {
    if (!value) continue
    const field = byId.get(id)
    const isCalculatedTotal = id === template.incomeReconciliation?.calculatedTotalFieldId
      && field?.classification === 'calculated'
      && field.type === 'calculated'
    if (!field || (!['applicant', 'conditional'].includes(field.classification) && !isCalculatedTotal)) throw new Error(`Field ${id} is not eligible for automatic filling.`)
    const validationValue = isCalculatedTotal ? value : validateValue(value, {
      required: field.required === 'required',
      numeric: field.type === 'number' || field.type === 'currency',
      min: field.validation?.min,
      max: field.validation?.max,
      choices: field.type === 'boolean' ? ['true', 'false'] : field.choices,
    })
    if (typeof validationValue !== 'string' && validationValue.status !== 'valid') throw new Error(`Invalid value for ${id}: ${validationValue.message}`)
    const normalized = typeof validationValue === 'string' ? validationValue : validationValue.value
    if (!normalized) continue
    const mapping = field.mapping
    if (!mapping || mapping.status !== 'verified') throw new Error(`Mapping for ${id} is not verified.`)
    if (mapping.kind === 'coordinate-choice') {
      const option = mapping.options.find((item) => item.value === normalized)
      if (!option) throw new Error(`No verified choice mapping for ${id}.`)
      drawMark(pdf, font, option)
      continue
    }
    const outputValue = formatPdfOutputValue(field, normalized, template.documentLanguage, template.dateFormat, field.type === 'currency' || isCalculatedTotal)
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
        if (!/^[\x20-\x7e]+$/u.test(outputValue)) throw new Error(`AcroForm Unicode rendering is not supported for ${id}.`)
        if (!mapping.fontSize || target.isMultiline() || target.isCombed()) throw new Error(`AcroForm text layout is not supported for ${id}.`)
        const widgets = target.acroField.getWidgets()
        if (!widgets.length) throw new Error(`AcroForm field ${id} has no visible widget.`)
        let fittedSize = mapping.fontSize
        for (const widget of widgets) {
          const rectangle = widget.getRectangle()
          const layout = fitTextIntoRegions(outputValue, [{ width: rectangle.width, height: rectangle.height }], mapping.fontSize, (text, size) => font.widthOfTextAtSize(text, size))
          if ((widget.getAppearanceCharacteristics()?.getRotation() ?? 0) % 360 !== 0 || !layout || layout.linesByRegion[0]?.length !== 1) {
            throw new Error(`Value for ${id} exceeds the mapped area or uses unsupported rotation.`)
          }
          fittedSize = Math.min(fittedSize, layout.fontSize)
        }
        target.setText(outputValue)
        target.setFontSize(fittedSize)
        target.updateAppearances(font)
      } else {
        throw new Error(`AcroForm field type does not match ${id} or is unsupported.`)
      }
      continue
    }
    if (mapping.kind === 'coordinate' && mapping.format === 'checkbox') {
      if (normalized === 'true') drawMark(pdf, font, mapping)
      continue
    }
    const boxes = textCoordinateSegments(mapping)
    const images = fittedOverlays.get(id)
    if (images) {
      for (const [index, bytes] of images.entries()) {
        const box = boxes[index]
        if (!box) throw new Error(`PDF preflight region is missing for ${id}.`)
        const image = await pdf.embedPng(bytes)
        pdf.getPage(box.pageIndex).drawImage(image, { x: box.x, y: box.y, width: box.width, height: box.height })
      }
      continue
    }
    const layout = fittedLayouts.get(id)
    if (!layout) throw new Error(`PDF preflight layout is missing for ${id}.`)
    drawFittedText(pdf, font, boxes, layout)
  }
  return pdf.save({ updateFieldAppearances: false })
}
