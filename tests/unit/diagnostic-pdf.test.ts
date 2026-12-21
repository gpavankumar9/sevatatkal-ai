import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'
import { createSyntheticTemplate, fillSyntheticTemplate, samples, validateSample } from '../../src/diagnostics/pdf'

async function extractText(bytes: Uint8Array) {
  const task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true })
  const document = await task.promise
  const content = await (await document.getPage(1)).getTextContent()
  const text = content.items.map((item) => 'str' in item ? item.str : '').join(' ')
  await task.destroy()
  return text
}

describe('synthetic PDF', () => {
  it('keeps the original page dimensions, instructions and blank signature label', async () => {
    const template = await createSyntheticTemplate()
    const pixel = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==', 'base64'))
    const filled = await fillSyntheticTemplate(template, { name: pixel, location: pixel, age: pixel, income: pixel })
    const originalDoc = await PDFDocument.load(template)
    const filledDoc = await PDFDocument.load(filled)
    expect(filledDoc.getPageCount()).toBe(originalDoc.getPageCount())
    expect(filledDoc.getPage(0).getSize()).toEqual(originalDoc.getPage(0).getSize())
    const text = await extractText(filled)
    expect(text).toBe(await extractText(template))
    expect(text).toContain('Signature (leave blank)')
    expect(text).toContain('DO NOT SUBMIT')
  })

  it('accepts fictional samples but rejects unsupported or invalid values', () => {
    for (const sample of Object.values(samples)) expect(() => validateSample(sample)).not.toThrow()
    expect(() => validateSample({ name: '', location: 'Boston', age: '', income: '' })).not.toThrow()
    expect(() => validateSample({ name: 'క\u200cష', location: '', age: '', income: '' })).not.toThrow()
    expect(() => validateSample({ ...samples['en-US'], name: 'Jane 🐱' })).toThrow('unsupported characters')
    expect(() => validateSample({ ...samples['en-US'], name: 'A\nB' })).toThrow('one line')
    expect(() => validateSample({ ...samples['en-US'], age: '65.5' })).toThrow('digits only')
  })
})
