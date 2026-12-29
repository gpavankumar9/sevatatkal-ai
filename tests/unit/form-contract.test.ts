import { createHash } from 'node:crypto'
import { PDFDocument } from 'pdf-lib'
import { describe, expect, it } from 'vitest'
import { completeRegistrySchema, completeTemplateSchema } from '../../src/engine/form-contract'
import { validateValue } from '../../src/engine/validation'
import { fillVerifiedPdf } from '../../src/pdf/fill'
import { verifyPdfSource } from '../../src/pdf/source-validation'
import { createCalibrationPdf } from '../../src/pdf/calibration'
import { confirmPdfAnswers } from '../../src/engine/session-types'
import { telanganaIncomeTemplate } from '../../src/templates/telangana/income-certificate'
import { formTemplateRegistry, loadDetailedTemplate } from '../../src/templates/registry'

describe('government form contract', () => {
  it('accepts the preliminary template and rejects duplicate IDs', () => {
    expect(completeTemplateSchema.safeParse(telanganaIncomeTemplate).success).toBe(true)
    expect(completeRegistrySchema.safeParse([telanganaIncomeTemplate, telanganaIncomeTemplate]).success).toBe(false)
    expect(completeTemplateSchema.safeParse({ ...telanganaIncomeTemplate, fields: [telanganaIncomeTemplate.fields[0], telanganaIncomeTemplate.fields[0]] }).success).toBe(false)
  })

  it('resolves a detailed template without exposing pending forms as available', async () => {
    const loaded = await loadDetailedTemplate('in-telangana-income-certificate')
    expect(loaded?.templateId).toBe(formTemplateRegistry[0].templateId)
    expect(loaded?.availability).toBe('pending')
    expect(loaded?.fields).toHaveLength(27)
    expect(loaded?.fields.filter((field) => field.mapping?.status === 'verified')).toHaveLength(0)
    expect(loaded?.fields.filter((field) => field.mapping?.kind === 'coordinate')).toHaveLength(21)
    expect(loaded?.fields.filter((field) => field.mapping?.kind === 'coordinate-multiline')).toHaveLength(1)
    expect(loaded?.fields.filter((field) => field.mapping?.status === 'pending')).toHaveLength(22)
    expect(loaded?.fields.find((field) => field.id === 'income-total')?.mapping?.status).toBe('pending')
    expect(loaded?.fields.find((field) => field.id === 'ration-card-type')?.mapping).toBeNull()
    expect(await loadDetailedTemplate('in-bihar-pension')).toBeNull()
  })

  it('limits Telangana document suggestions to explicitly supported fields', () => {
    const ocrFields = telanganaIncomeTemplate.fields.filter((field) => field.documentField)
    expect(ocrFields.map((field) => field.id).sort()).toEqual([
      'gender',
      'date-of-birth',
      'house-number',
      'district',
      'pin-code',
    ].sort())
    expect(ocrFields.every((field) => field.mapping?.status === 'pending')).toBe(true)
    expect(telanganaIncomeTemplate.fields.filter((field) => field.id.startsWith('opening-blank-')).every((field) => !field.documentField)).toBe(true)
  })

  it('keeps multiline and calculated-total mappings pending and rejects unsafe segments', () => {
    const ward = telanganaIncomeTemplate.fields.find((field) => field.id === 'ward-village')!
    expect(ward.mapping?.kind).toBe('coordinate-multiline')
    if (ward.mapping?.kind !== 'coordinate-multiline') throw new Error('Expected the multiline locality proposal.')
    expect(ward.mapping.status).toBe('pending')
    const withSegments = (segments: typeof ward.mapping.segments) => completeTemplateSchema.safeParse({
      ...telanganaIncomeTemplate,
      fields: telanganaIncomeTemplate.fields.map((field) => field.id === ward.id
        ? { ...field, mapping: { ...ward.mapping!, segments } }
        : field),
    }).success
    expect(withSegments([
      ward.mapping.segments[0]!,
      { ...ward.mapping.segments[1]!, x: 600, y: 616 },
    ])).toBe(false)
    expect(withSegments([
      ward.mapping.segments[0]!,
      { ...ward.mapping.segments[1]!, x: 446, y: 616 },
    ])).toBe(false)
    const total = telanganaIncomeTemplate.fields.find((field) => field.id === 'income-total')!
    expect(total.mapping?.status).toBe('pending')
    expect(total.classification).toBe('calculated')
  })

  it('rejects invalid mappings, protected fields, missing and cyclic dependencies', () => {
    const field = telanganaIncomeTemplate.fields[0]
    const map = { kind: 'coordinate', pageIndex: 0, x: 10, y: 10, width: 20, height: 10, fontSize: 8, alignment: 'left', status: 'verified' }
    const test = (change: object) => completeTemplateSchema.safeParse({ ...telanganaIncomeTemplate, incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields: [{ ...field, ...change }] }).success
    expect(test({ mapping: { ...map, pageIndex: 1 } })).toBe(false)
    expect(test({ mapping: { ...map, x: 610 } })).toBe(false)
    expect(test({ mapping: { ...map, width: 0 } })).toBe(false)
    expect(test({ mapping: map, classification: 'signature' })).toBe(false)
    expect(test({ dependencies: ['missing'] })).toBe(false)
    expect(test({ dependencies: [field.id] })).toBe(false)
    expect(test({ conditions: [{ fieldId: 'missing', operator: 'present' }] })).toBe(false)
    expect(test({ conditions: [{ fieldId: field.id, operator: 'equals', value: 'yes' }] })).toBe(false)
    expect(test({ conditions: [{ fieldId: field.id, operator: 'present', value: 'yes' }] })).toBe(false)
    expect(completeTemplateSchema.safeParse({ ...telanganaIncomeTemplate, availability: 'available' }).success).toBe(false)
    const available = { ...telanganaIncomeTemplate, availability: 'available', incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields: [{ ...field, required: 'required', mapping: map }] }
    expect(completeTemplateSchema.safeParse(available).success).toBe(true)
    expect(completeTemplateSchema.safeParse({ ...available, fields: [{ ...available.fields[0], required: 'unknown' }] }).success).toBe(false)
    expect(completeTemplateSchema.safeParse({ ...available, fields: [{ ...available.fields[0], mapping: { ...map, status: 'pending' } }] }).success).toBe(false)
    expect(test({ type: 'number', validation: { min: 10, max: 1 } })).toBe(false)
    expect(test({ type: 'single-choice', choices: ['yes', 'yes'] })).toBe(false)
  })
})

describe('numeric input', () => {
  it('validates missing, grouping, ambiguous values and range', () => {
    expect(validateValue('', { required: true }).status).toBe('missing')
    expect(validateValue('', { required: false })).toEqual({ status: 'valid', value: '' })
    expect(validateValue('1,00,000', { required: true, numeric: true })).toEqual({ status: 'valid', value: '100000' })
    expect(validateValue('1,000,000', { required: true, numeric: true })).toEqual({ status: 'valid', value: '1000000' })
    expect(validateValue('80 lakh', { required: true, numeric: true }).status).toBe('ambiguous')
    expect(validateValue('200', { required: true, numeric: true, min: 0, max: 120 }).status).toBe('invalid')
    expect(validateValue('not Alice', { required: true }).status).toBe('ambiguous')
    expect(validateValue('unknown', { required: true, choices: ['yes', 'no'] }).status).toBe('invalid')
  })
})

describe('PDF source and filling', () => {
  it('checks identity and page geometry and rejects pending mappings', async () => {
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const template = { ...telanganaIncomeTemplate, sha256 }
    await expect(verifyPdfSource(bytes, template)).resolves.toBeUndefined()
    await expect(verifyPdfSource(bytes, { ...template, sha256: '0'.repeat(64) })).rejects.toThrow('checksum')
    await expect(verifyPdfSource(bytes, { ...template, pages: [{ width: 600, height: 792, rotation: 0 }] })).rejects.toThrow('dimensions')
    const formDocument = await PDFDocument.create()
    formDocument.addPage([612, 792])
    formDocument.getForm().createTextField('unexpected')
    const formBytes = await formDocument.save()
    const formTemplate = { ...telanganaIncomeTemplate, sha256: createHash('sha256').update(formBytes).digest('hex') }
    await expect(verifyPdfSource(formBytes, formTemplate)).rejects.toThrow('AcroForm field count')
    const pending = { ...template, incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields: [{ ...template.fields[0], mapping: null }] }
    await expect(fillVerifiedPdf(bytes, pending, confirmPdfAnswers({ gender: 'Woman' }))).rejects.toThrow('not verified')
    const output = await fillVerifiedPdf(bytes, template, confirmPdfAnswers({}))
    expect((await PDFDocument.load(output)).getPageCount()).toBe(1)
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ gender: '   ' }))).resolves.toBeInstanceOf(Uint8Array)
    const calibration = await PDFDocument.load(await createCalibrationPdf(bytes, template))
    expect(calibration.getPage(0).getSize()).toEqual({ width: 612, height: 792 })
    const numberedPreview = await createCalibrationPdf(bytes, template)
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const previewDocument = await getDocument({ data: new Uint8Array(numberedPreview), useSystemFonts: true }).promise
    const previewItems = (await (await previewDocument.getPage(1)).getTextContent()).items
      .filter((item) => 'str' in item)
      .map((item) => 'str' in item ? item.str : '')
    expect(previewItems).toContain('DEMONSTRATION DRAFT — NOT FOR SUBMISSION')
    expect(previewItems).toContain('01')
    expect(previewItems).toContain('22')
    await expect(createCalibrationPdf(bytes, { ...template, sha256: '0'.repeat(64) })).rejects.toThrow('checksum')
    await expect(createCalibrationPdf(bytes, { ...template, fields: [{ ...template.fields[0], mapping: { kind: 'coordinate', pageIndex: 0, x: 610, y: 1, width: 10, height: 10, fontSize: 8, alignment: 'left', status: 'pending' } }] })).rejects.toThrow('Mapping outside page')
    await expect(createCalibrationPdf(bytes, template, confirmPdfAnswers({ 'applicant-signature': 'X' }))).rejects.toThrow('not eligible')
    await expect(createCalibrationPdf(bytes, template, confirmPdfAnswers({ 'opening-blank-1': 'A'.repeat(100) }))).rejects.toThrow('exceeds')
  })

  it('fills only verified synthetic mappings and rejects overflow and protected answers', async () => {
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const field = {
      ...telanganaIncomeTemplate.fields.find((item) => item.id === 'opening-blank-1')!,
      mapping: { kind: 'coordinate' as const, pageIndex: 0, x: 30, y: 30, width: 80, height: 15, fontSize: 10, alignment: 'left' as const, status: 'verified' as const },
    }
    const template = { ...telanganaIncomeTemplate, sha256, incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields: [field] }
    const draft = { [field.id]: 'Example' }
    const snapshot = confirmPdfAnswers(draft)
    draft[field.id] = 'Changed'
    expect(snapshot.answers[field.id]).toBe('Example')
    const filled = await fillVerifiedPdf(bytes, template, snapshot)
    const page = (await PDFDocument.load(filled)).getPage(0)
    expect(page.getSize()).toEqual({ width: 612, height: 792 })
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const parsed = await getDocument({ data: new Uint8Array(filled), useSystemFonts: true }).promise
    const renderedText = (await (await parsed.getPage(1)).getTextContent()).items
      .find((item) => 'str' in item && item.str === 'Example')
    expect(renderedText && 'transform' in renderedText ? renderedText.transform[4] : null).toBe(34)
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ [field.id]: 'A'.repeat(100) }))).rejects.toThrow('exceeds')
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ signature: 'Example' }))).rejects.toThrow('not eligible')
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ [field.id]: 'తెలుగు' }))).rejects.toThrow('required Noto fonts')
    await expect(fillVerifiedPdf(bytes, { ...template, fields: [{ ...field, required: 'required' }] }, confirmPdfAnswers({}))).rejects.toThrow('required')
    await expect(fillVerifiedPdf(bytes, { ...template, fields: [{ ...field, type: 'number', validation: { min: 0, max: 120 } }] }, confirmPdfAnswers({ [field.id]: '200' }))).rejects.toThrow('Invalid value')
  })

  it('aggregates field validation and text-fit issues before drawing any PDF values', async () => {
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const tinyMapping = { kind: 'coordinate' as const, pageIndex: 0, x: 30, y: 30, width: 20, height: 15, fontSize: 8, alignment: 'left' as const, status: 'verified' as const }
    const fields = [
      { ...telanganaIncomeTemplate.fields.find((field) => field.id === 'opening-blank-1')!, mapping: tinyMapping },
      { ...telanganaIncomeTemplate.fields[1]!, type: 'number' as const, validation: { min: 0, max: 10 }, mapping: { ...tinyMapping, x: 60 } },
    ]
    const template = { ...telanganaIncomeTemplate, sha256, incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields }
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({
      [fields[0]!.id]: 'A'.repeat(100),
      [fields[1]!.id]: '100',
    }))).rejects.toThrow(/PDF preflight failed:[\s\S]*Value for opening-blank-1 exceeds the mapped area[\s\S]*Invalid value for date-of-birth/)
  })

  it('marks only the explicitly selected verified checkbox or choice', async () => {
    const doc = await PDFDocument.create()
    doc.addPage([612, 792])
    const bytes = await doc.save()
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const box = { pageIndex: 0, x: 30, y: 30, width: 15, height: 15, fontSize: 8 }
    const field = {
      ...telanganaIncomeTemplate.fields[0], documentField: undefined, choices: undefined, choiceLabels: undefined, type: 'boolean' as const,
      mapping: { ...box, kind: 'coordinate' as const, alignment: 'center' as const, format: 'checkbox' as const, status: 'verified' as const },
    }
    const template = { ...telanganaIncomeTemplate, sha256, incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields: [field] }
    const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
    const positions = async (pdf: Uint8Array) => {
      const loaded = await getDocument({ data: new Uint8Array(pdf), useSystemFonts: true }).promise
      const content = await (await loaded.getPage(1)).getTextContent()
      return content.items.filter((item) => 'str' in item && item.str === 'X').map((item) => 'transform' in item ? item.transform[4] : -1)
    }
    expect(await positions(await fillVerifiedPdf(bytes, template, confirmPdfAnswers({ [field.id]: 'false' })))).toEqual([])
    expect(await positions(await fillVerifiedPdf(bytes, template, confirmPdfAnswers({ [field.id]: 'true' })))).toHaveLength(1)
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ [field.id]: 'maybe' }))).rejects.toThrow('Invalid value')
    const choiceField = {
      ...field, type: 'single-choice' as const, choices: ['first', 'second'],
      mapping: { kind: 'coordinate-choice' as const, options: [{ ...box, value: 'first' }, { ...box, x: 100, value: 'second' }], status: 'verified' as const },
    }
    const choiceTemplate = { ...template, fields: [choiceField] }
    expect((await positions(await fillVerifiedPdf(bytes, choiceTemplate, confirmPdfAnswers({ [field.id]: 'second' })) ))[0]).toBeGreaterThan(100)
    expect(completeTemplateSchema.safeParse({ ...choiceTemplate, fields: [{ ...choiceField, choices: ['first'] }] }).success).toBe(false)
    await expect(fillVerifiedPdf(bytes, { ...choiceTemplate, fields: [{ ...choiceField, mapping: { ...choiceField.mapping, status: 'pending' } }] }, confirmPdfAnswers({ [field.id]: 'first' }))).rejects.toThrow('not verified')
  })

  it('fills only verified and supported AcroForm fields', async () => {
    const doc = await PDFDocument.create()
    const page = doc.addPage([612, 792])
    const form = doc.getForm()
    form.createTextField('person').addToPage(page, { x: 30, y: 80, width: 140, height: 20 })
    form.createCheckBox('check').addToPage(page, { x: 30, y: 50, width: 15, height: 15 })
    const radio = form.createRadioGroup('option')
    radio.addOptionToPage('first', page, { x: 30, y: 20, width: 15, height: 15 })
    radio.addOptionToPage('second', page, { x: 60, y: 20, width: 15, height: 15 })
    const bytes = await doc.save()
    const sha256 = createHash('sha256').update(bytes).digest('hex')
    const base = { ...telanganaIncomeTemplate.fields[0], documentField: undefined, choices: undefined, choiceLabels: undefined, conversation: undefined }
    const fields = [
      { ...base, id: 'person', type: 'text' as const, mapping: { kind: 'acroform' as const, name: 'person', fontSize: 10, status: 'verified' as const } },
      { ...base, id: 'check', type: 'boolean' as const, mapping: { kind: 'acroform' as const, name: 'check', status: 'verified' as const } },
      { ...base, id: 'option', type: 'single-choice' as const, choices: ['first', 'second'], mapping: { kind: 'acroform' as const, name: 'option', status: 'verified' as const } },
    ]
    const template = { ...telanganaIncomeTemplate, sha256, acroFormFieldCount: 3, incomeReconciliation: undefined, incomeWordsConsistency: undefined, fields }
    const filled = await PDFDocument.load(await fillVerifiedPdf(bytes, template, confirmPdfAnswers({ person: 'Example', check: 'true', option: 'second' })))
    expect(filled.getForm().getTextField('person').getText()).toBe('Example')
    expect(filled.getForm().getCheckBox('check').isChecked()).toBe(true)
    expect(filled.getForm().getRadioGroup('option').getSelected()).toBe('second')
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ person: 'A'.repeat(100) }))).rejects.toThrow('exceeds')
    await expect(fillVerifiedPdf(bytes, template, confirmPdfAnswers({ person: 'తెలుగు' }))).rejects.toThrow('not supported')
    expect(completeTemplateSchema.safeParse({ ...template, fields: [fields[0], { ...fields[1], mapping: { ...fields[1].mapping, name: 'person' } }] }).success).toBe(false)
  })
})
