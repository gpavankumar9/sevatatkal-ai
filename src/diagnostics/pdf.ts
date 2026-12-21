import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { createTextOverlayRenderer } from '../pdf/rendering'
import type { SampleValues } from './samples'

export { samples } from './samples'
export type { SampleValues } from './samples'

const fields = [
  { key: 'name', label: 'Applicant name', y: 680 },
  { key: 'location', label: 'Location', y: 630 },
  { key: 'age', label: 'Age', y: 580 },
  { key: 'income', label: 'Annual income', y: 530 },
] as const

const fieldX = 180
const fieldWidth = 340
const fieldHeight = 28

export async function createSyntheticTemplate(): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const page = doc.addPage([612, 792])
  const font = await doc.embedFont(StandardFonts.Helvetica)
  page.drawText('SYNTHETIC APPLICATION - FICTIONAL DATA ONLY', { x: 45, y: 745, size: 15, font })
  page.drawText('Review all entries. This is not a government form.', { x: 45, y: 718, size: 11, font })
  for (const field of fields) {
    page.drawText(field.label, { x: 45, y: field.y + 8, size: 11, font })
    page.drawRectangle({ x: fieldX, y: field.y, width: fieldWidth, height: fieldHeight, borderWidth: 0.7, borderColor: rgb(0.35, 0.4, 0.38) })
  }
  page.drawText('Signature (leave blank): ___________________________________', { x: 45, y: 410, size: 11, font })
  page.drawText('UNSIGNED SAMPLE - DO NOT SUBMIT', { x: 45, y: 370, size: 11, font })
  return doc.save()
}

export function validateSample(values: SampleValues): void {
  for (const field of fields) {
    const value = values[field.key]
    if (!value.trim()) continue
    if (/[\r\n]/u.test(value)) throw new Error(`${field.label} must fit on one line.`)
    if ([...value].some((character) => {
      const code = character.codePointAt(0)!
      return !(code >= 0x20 && code <= 0x7e) && !(code >= 0x900 && code <= 0x97f) && !(code >= 0xc00 && code <= 0xc7f) && code !== 0x200c && code !== 0x200d
    })) {
      throw new Error(`${field.label} contains unsupported characters; use Latin, Telugu or Devanagari text.`)
    }
  }
  if ((values.age && !/^\d+$/.test(values.age)) || (values.income && !/^\d+$/.test(values.income))) {
    throw new Error('Age and annual income must contain digits only.')
  }
}

export async function fillSyntheticTemplate(
  template: Uint8Array,
  images: Partial<Record<keyof SampleValues, Uint8Array>>,
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(template)
  if (doc.getPageCount() !== 1) throw new Error('Expected the one-page synthetic fixture.')
  const page = doc.getPage(0)
  for (const field of fields) {
    const imageBytes = images[field.key]
    if (!imageBytes) continue
    const image = await doc.embedPng(imageBytes)
    page.drawImage(image, { x: fieldX + 2, y: field.y + 2, width: fieldWidth - 4, height: fieldHeight - 4 })
  }
  return doc.save()
}

export async function generateSamplePdf(values: SampleValues): Promise<Uint8Array> {
  validateSample(values)
  if (Object.values(values).every((value) => !value)) return createSyntheticTemplate()
  const textImage = await createTextOverlayRenderer()
  const template = await createSyntheticTemplate()
  const images: Partial<Record<keyof SampleValues, Uint8Array>> = {}
  for (const field of fields) {
    if (values[field.key]) images[field.key] = await textImage(values[field.key], field.label, fieldWidth - 4, fieldHeight - 4, 15, 'left')
  }
  return fillSyntheticTemplate(template, images)
}
