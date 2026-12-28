import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { ApplicationConfirmation, ConversationTemplate } from '../engine/session-types'
import { localizedText } from '../engine/application-session'
import { createTextOverlayRenderer } from './rendering'

const pageWidth = 612
const pageHeight = 792
const margin = 42
const rowHeight = 32

function drawHeader(page: ReturnType<PDFDocument['addPage']>, font: Awaited<ReturnType<PDFDocument['embedFont']>>) {
  page.drawRectangle({ x: 0, y: pageHeight - 78, width: pageWidth, height: 78, color: rgb(0.91, 0.96, 0.97) })
  page.drawText('FICTIONAL DIAGNOSTIC SUMMARY', { x: margin, y: pageHeight - 38, size: 15, font, color: rgb(0.05, 0.24, 0.31) })
  page.drawText('SYNTHETIC SAMPLE ONLY - NOT A GOVERNMENT FORM OR SUBMISSION', {
    x: margin,
    y: pageHeight - 58,
    size: 8,
    font,
    color: rgb(0.55, 0.12, 0.12),
  })
}

export async function createFictionalDiagnosticPdf(
  confirmation: ApplicationConfirmation,
  template: ConversationTemplate,
): Promise<Uint8Array> {
  if (confirmation.status !== 'confirmed') throw new Error('A confirmed fictional session is required.')
  const rows = template.fields.flatMap((field) => {
    const value = confirmation.answers[field.id]
    if (!value || !['applicant', 'conditional', 'calculated'].includes(field.classification)) return []
    return [`${localizedText(field.label, template.documentLanguage)}: ${value}`]
  })
  if (!rows.length) throw new Error('There are no reviewed fictional values to include.')

  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const renderText = await createTextOverlayRenderer()
  let page = pdf.addPage([pageWidth, pageHeight])
  drawHeader(page, font)
  let y = pageHeight - 118

  for (const [index, row] of rows.entries()) {
    if (y - rowHeight < margin) {
      page = pdf.addPage([pageWidth, pageHeight])
      drawHeader(page, font)
      y = pageHeight - 118
    }
    const rowIndex = index % 2
    if (rowIndex === 0) {
      page.drawRectangle({
        x: margin,
        y: y - rowHeight + 4,
        width: pageWidth - margin * 2,
        height: rowHeight - 2,
        color: rgb(0.97, 0.98, 0.98),
      })
    }
    const imageBytes = await renderText(row, `Field ${index + 1}`, pageWidth - margin * 2 - 16, rowHeight - 8, 11, 'left')
    const image = await pdf.embedPng(imageBytes)
    page.drawImage(image, { x: margin + 8, y: y - rowHeight + 7, width: pageWidth - margin * 2 - 16, height: rowHeight - 8 })
    y -= rowHeight
  }

  for (const outputPage of pdf.getPages()) {
    outputPage.drawText('No information is submitted or sent to a government service.', {
      x: margin,
      y: 28,
      size: 8,
      font,
      color: rgb(0.35, 0.38, 0.4),
    })
  }
  return pdf.save()
}
