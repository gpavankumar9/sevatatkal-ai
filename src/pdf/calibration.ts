import { PDFDocument, StandardFonts, rgb, type PDFPage, type PDFFont } from 'pdf-lib'
import { completeTemplateSchema, type CompleteTemplate } from '../engine/form-contract'
import type { ConfirmedPdfAnswers } from '../engine/session-types'
import { validateValue } from '../engine/validation'
import { verifyPdfSource } from './source-validation'
import { createTextOverlayRenderer, type TextOverlayRegion } from './rendering'
import { fitTextIntoRegions } from './text-fitting'
import { formatPdfOutputValue, reconcilePdfIncome, textCoordinateSegments } from './field-output'

interface PreviewMode {
  includeCoordinateGuides: boolean
  requireConfirmedValues: boolean
}

function drawFittedText(
  page: PDFPage,
  font: PDFFont,
  boxes: ReturnType<typeof textCoordinateSegments>,
  layout: NonNullable<ReturnType<typeof fitTextIntoRegions>>,
) {
  boxes.forEach((box, regionIndex) => {
    const lines = layout.linesByRegion[regionIndex] ?? []
    if (!lines.length) return
    const totalHeight = lines.length * layout.lineHeight
    const descent = layout.lineHeight - font.heightAtSize(layout.fontSize, { descender: false })
    const baseY = box.y + (box.height - totalHeight) / 2 + descent
    const inset = 4
    const availableWidth = box.width - inset * 2
    lines.forEach((line, lineIndex) => {
      const lineWidth = font.widthOfTextAtSize(line, layout.fontSize)
      const offset = box.alignment === 'center' ? (availableWidth - lineWidth) / 2 : box.alignment === 'right' ? availableWidth - lineWidth : 0
      page.drawText(line, {
        x: box.x + inset + offset,
        y: baseY + (lines.length - lineIndex - 1) * layout.lineHeight,
        size: layout.fontSize,
        font,
      })
    })
  })
}

async function createPreview(
  bytes: Uint8Array,
  input: CompleteTemplate,
  snapshot: ConfirmedPdfAnswers | undefined,
  mode: PreviewMode,
): Promise<Uint8Array> {
  const template = completeTemplateSchema.parse(input)
  await verifyPdfSource(bytes, template)
  if (snapshot && snapshot.status !== 'confirmed') throw new Error('Test values must be confirmed before PDF preview.')
  if (mode.requireConfirmedValues && !snapshot) throw new Error('Confirmed fictional values are required for the clean demonstration PDF.')
  const hasIncomeAnswers = snapshot && template.incomeReconciliation && [
    template.incomeReconciliation.declaredFieldId,
    ...Object.values(template.incomeReconciliation.categoryFieldIds),
    template.incomeWordsConsistency?.wordsFieldId,
  ].some((id) => id !== undefined && snapshot.answers[id] !== undefined)
  const answers = snapshot
    ? mode.requireConfirmedValues || hasIncomeAnswers ? reconcilePdfIncome(template, snapshot.answers) : { ...snapshot.answers }
    : {}
  const byId = new Map(template.fields.map((field) => [field.id, field]))
  const coordinateFields = template.fields.flatMap((field) => {
    const mapping = field.mapping
    if (!mapping || !['coordinate', 'coordinate-multiline'].includes(mapping.kind)) return []
    return [{ field, mapping, boxes: textCoordinateSegments(mapping) }]
  }).sort((left, right) => {
    const leftBox = left.boxes[0]
    const rightBox = right.boxes[0]
    if (!leftBox || !rightBox) return 0
    if (leftBox.pageIndex !== rightBox.pageIndex) return leftBox.pageIndex - rightBox.pageIndex
    if (leftBox.y !== rightBox.y) return rightBox.y - leftBox.y
    return leftBox.x - rightBox.x
  })
  const coordinateNumbers = new Map(coordinateFields.map(({ field }, index) => [field.id, String(index + 1).padStart(2, '0')]))
  for (const id of Object.keys(answers)) {
    const field = byId.get(id)
    const isCalculatedTotal = id === template.incomeReconciliation?.calculatedTotalFieldId
      && field?.classification === 'calculated'
      && field.type === 'calculated'
    if (!field || (!['applicant', 'conditional'].includes(field.classification) && !isCalculatedTotal) || !field.mapping) {
      throw new Error(`Field ${id} is not eligible for demonstration PDF output.`)
    }
  }

  const pdf = await PDFDocument.load(bytes)
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  let overlay: Awaited<ReturnType<typeof createTextOverlayRenderer>> | undefined
  const overlayImages = new Map<string, Uint8Array[]>()
  const fittedLayouts = new Map<string, NonNullable<ReturnType<typeof fitTextIntoRegions>>>()

  for (const [id, value] of Object.entries(answers)) {
    const field = byId.get(id)
    if (!field?.mapping) continue
    const isCalculatedTotal = id === template.incomeReconciliation?.calculatedTotalFieldId
    const validation = isCalculatedTotal ? { status: 'valid' as const, value } : validateValue(value, {
      required: false,
      numeric: field.type === 'number' || field.type === 'currency',
      min: field.validation?.min,
      max: field.validation?.max,
      choices: field.choices,
    })
    if (validation.status !== 'valid' || !validation.value) throw new Error(`Invalid test value for ${id}: ${validation.status === 'valid' ? 'empty value' : validation.message}`)
    if (field.mapping.kind !== 'coordinate' && field.mapping.kind !== 'coordinate-multiline') {
      throw new Error(`Field ${id} does not have a text coordinate mapping.`)
    }
    const boxes = textCoordinateSegments(field.mapping)
    const outputValue = formatPdfOutputValue(field, validation.value, template.documentLanguage, template.dateFormat, field.type === 'currency' || isCalculatedTotal)
    if (/^[\x20-\x7e]+$/u.test(outputValue)) {
      const layout = fitTextIntoRegions(
        outputValue,
        boxes,
        Math.min(...boxes.map((box) => box.fontSize)),
        (text, size) => font.widthOfTextAtSize(text, size),
      )
      if (!layout) throw new Error(`Test value for ${id} exceeds the mapped area even at the minimum font size.`)
      fittedLayouts.set(id, layout)
    } else {
      overlay ??= await createTextOverlayRenderer()
      const regions: TextOverlayRegion[] = boxes.map(({ width, height, alignment }) => ({ width, height, alignment }))
      overlayImages.set(id, await overlay.renderRegions(outputValue, id, regions, Math.min(...boxes.map((box) => box.fontSize))))
    }
  }

  for (const [pageIndex, page] of pdf.getPages().entries()) {
    const { width, height } = page.getSize()
    const watermark = 'DEMONSTRATION DRAFT — NOT FOR SUBMISSION'
    page.drawText(watermark, { x: 8, y: height - 12, size: 8, font, color: rgb(0.8, 0, 0) })
    page.drawText(watermark, { x: 8, y: 14, size: 8, font, color: rgb(0.8, 0, 0) })

    if (mode.includeCoordinateGuides) {
      for (let x = 0; x < width; x += 50) {
        page.drawLine({ start: { x, y: 0 }, end: { x, y: height }, thickness: 0.3, color: rgb(0.8, 0, 0), opacity: 0.6 })
        page.drawText(String(x), { x: x + 1, y: 2, size: 6, font, color: rgb(0.8, 0, 0) })
      }
      for (const { field, boxes } of coordinateFields) {
        const number = coordinateNumbers.get(field.id) ?? '??'
        boxes.forEach((box, segmentIndex) => {
          if (box.pageIndex !== pageIndex) return
          const markerColor = rgb(0, 0, 0.8)
          page.drawRectangle({ x: box.x, y: box.y, width: box.width, height: box.height, borderWidth: 0.8, borderColor: markerColor })
          const markerY = Math.min(height - 7, box.y + box.height + 1)
          const segmentSuffix = boxes.length > 1 ? String.fromCharCode(97 + segmentIndex) : ''
          const markerText = `${number}${segmentSuffix}`
          const markerWidth = Math.max(10, markerText.length * 3.2 + 3)
          page.drawRectangle({ x: box.x, y: markerY, width: markerWidth, height: 7, color: rgb(1, 1, 1), borderWidth: 0.5, borderColor: markerColor })
          page.drawText(markerText, { x: box.x + 1, y: markerY + 1.5, size: 4, font, color: markerColor })
        })
      }
      for (let y = 0; y < height; y += 50) {
        page.drawLine({ start: { x: 0, y }, end: { x: width, y }, thickness: 0.3, color: rgb(0.8, 0, 0), opacity: 0.6 })
        page.drawText(String(y), { x: 2, y: y + 1, size: 6, font, color: rgb(0.8, 0, 0) })
      }
    }

    for (const id of Object.keys(answers)) {
      const field = byId.get(id)
      if (!field?.mapping || (field.mapping.kind !== 'coordinate' && field.mapping.kind !== 'coordinate-multiline')) continue
      const boxes = textCoordinateSegments(field.mapping)
      const images = overlayImages.get(id)
      if (images) {
        for (const [index, imageBytes] of images.entries()) {
          const box = boxes[index]
          if (!box || box.pageIndex !== pageIndex) continue
          const image = await pdf.embedPng(imageBytes)
          page.drawImage(image, { x: box.x, y: box.y, width: box.width, height: box.height })
        }
      } else {
        const layout = fittedLayouts.get(id)
        if (layout) drawFittedText(page, font, boxes.filter((box) => box.pageIndex === pageIndex), {
          ...layout,
          linesByRegion: boxes.map((box, index) => box.pageIndex === pageIndex ? layout.linesByRegion[index] ?? [] : []),
        })
      }
    }
  }
  return pdf.save()
}

export async function createCalibrationPdf(bytes: Uint8Array, input: CompleteTemplate, snapshot?: ConfirmedPdfAnswers): Promise<Uint8Array> {
  return createPreview(bytes, input, snapshot, { includeCoordinateGuides: true, requireConfirmedValues: false })
}

export async function createDemonstrationPdf(bytes: Uint8Array, input: CompleteTemplate, snapshot: ConfirmedPdfAnswers): Promise<Uint8Array> {
  return createPreview(bytes, input, snapshot, { includeCoordinateGuides: false, requireConfirmedValues: true })
}
