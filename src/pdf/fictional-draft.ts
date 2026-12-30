import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { ApplicationConfirmation, ConversationTemplate } from '../engine/session-types'
import { localizedText } from '../engine/application-session'
import { formatDateForDisplay } from '../engine/date-normalization'
import type { ConversationFieldDefinition } from '../engine/session-types'
import { createTextOverlayRenderer } from './rendering'

const pageWidth = 612
const pageHeight = 792
const margin = 42
const rowHeight = 48
const maximumRowsPerPage = 14

function drawHeader(page: ReturnType<PDFDocument['addPage']>, font: Awaited<ReturnType<PDFDocument['embedFont']>>, incomeCopy: boolean) {
  page.drawRectangle({ x: 0, y: pageHeight - 78, width: pageWidth, height: 78, color: rgb(0.91, 0.96, 0.97) })
  page.drawText(incomeCopy ? 'TELANGANA INCOME CERTIFICATE | ANSWER COPY' : 'FICTIONAL DIAGNOSTIC SUMMARY', { x: margin, y: pageHeight - 38, size: 15, font, color: rgb(0.05, 0.24, 0.31) })
  page.drawText(incomeCopy ? 'DEMONSTRATION DRAFT - NOT FOR SUBMISSION | NOT THE OFFICIAL FORM' : 'SYNTHETIC SAMPLE ONLY - NOT A GOVERNMENT FORM OR SUBMISSION', {
    x: margin,
    y: pageHeight - 58,
    size: 8,
    font,
    color: rgb(0.55, 0.12, 0.12),
  })
}

function localizedBoolean(value: string, language: ConversationTemplate['documentLanguage']): string {
  const booleanLabels = {
    'en-US': { yes: 'Yes', no: 'No' },
    'te-IN': { yes: 'అవును', no: 'కాదు' },
    'hi-IN': { yes: 'हाँ', no: 'नहीं' },
  } as const
  return booleanLabels[language][value as 'yes' | 'no'] ?? value
}

export function formatFictionalPdfValue(
  value: string,
  field: ConversationFieldDefinition,
  template: ConversationTemplate,
): string {
  if (field.type === 'date') return formatDateForDisplay(value, template.dateFormat)
  const choiceLabel = field.choiceLabels?.[value]?.[template.documentLanguage]
  if (choiceLabel) return choiceLabel
  if (field.type === 'boolean' && (value === 'yes' || value === 'no')) return localizedBoolean(value, template.documentLanguage)
  const calculatedTotalFieldId = template.incomeReconciliation?.calculatedTotalFieldId
  const isCurrency = field.type === 'currency' || field.id === calculatedTotalFieldId
  if (isCurrency && template.currencyCode && Number.isSafeInteger(Number(value))) {
    return new Intl.NumberFormat(template.documentLanguage, {
      style: 'currency',
      currency: template.currencyCode,
      maximumFractionDigits: 0,
    }).format(Number(value))
  }
  return value
}

export async function createFictionalDiagnosticPdf(
  confirmation: ApplicationConfirmation,
  template: ConversationTemplate,
): Promise<Uint8Array> {
  if (confirmation.status !== 'confirmed') throw new Error('A confirmed fictional session is required.')
  const incomeCopy = template.templateId === 'telangana-income-certificate-demo'
  const rows = template.fields.flatMap((field) => {
    if (incomeCopy && field.id.endsWith('-income-present')) return []
    const value = confirmation.answers[field.id]
    if (!value || !['applicant', 'conditional', 'calculated'].includes(field.classification)) return []
    return [{
      label: localizedText(field.label, template.documentLanguage),
      value: formatFictionalPdfValue(value, field, template),
    }]
  })
  if (!rows.length) throw new Error('There are no reviewed fictional values to include.')

  const pdf = await PDFDocument.create()
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const renderText = await createTextOverlayRenderer()
  const pageCount = Math.ceil(rows.length / maximumRowsPerPage)
  const rowsPerPage = Math.ceil(rows.length / pageCount)
  let page = pdf.addPage([pageWidth, pageHeight])
  let y = pageHeight - 108
  drawHeader(page, font, incomeCopy)

  for (const [index, row] of rows.entries()) {
    const pageRowIndex = index % rowsPerPage
    if (index > 0 && pageRowIndex === 0) {
      page = pdf.addPage([pageWidth, pageHeight])
      drawHeader(page, font, incomeCopy)
      y = pageHeight - 108
    }
    if (index % 2 === 0) {
      page.drawRectangle({
        x: margin,
        y: y - rowHeight + 4,
        width: pageWidth - margin * 2,
        height: rowHeight - 2,
        color: rgb(0.97, 0.98, 0.98),
      })
    }
    const imageBytes = await renderText(
      `${row.label}: ${row.value}`,
      row.label,
      pageWidth - margin * 2 - 16,
      rowHeight - 8,
      11,
      'left',
    )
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
