import { describe, expect, it } from 'vitest'
import { fictionalDemoTemplate } from '../../src/templates/demo'
import { extractLabeledFields } from '../../src/ocr/field-extraction'
import { mapDocumentText, toValueCandidate } from '../../src/ocr/document-field-mapper'

const source = { documentId: 'document-test', runId: 'run-test', engineConfidence: 92 }

describe('OCR document field mapping', () => {
  it('maps only configured fields and derives a house number without treating district as city', () => {
    const mapped = mapDocumentText([
      'Full name: Meera Example',
      'Date of birth: 14/02/1992',
      'Gender: Woman',
      'Address: 17 Fictional Lane, Sample Town',
      'District: Demo District',
      'PIN code: 000000',
      'City: Sample Town',
    ].join('\n'), fictionalDemoTemplate, source)

    expect(mapped.candidates.map((candidate) => [candidate.fieldId, candidate.normalizedValue])).toEqual([
      ['name', 'Meera Example'],
      ['dateOfBirth', '1992-02-14'],
      ['gender', 'Woman'],
      ['houseNumber', '17'],
      ['district', 'Demo District'],
      ['pinCode', '000000'],
    ])
    expect(mapped.unsupportedFields).toEqual([])
  })

  it('parses multiple labels on one OCR line and groups equivalent repeated values', () => {
    const occurrences = extractLabeledFields('Full name: Alice Example Date of birth: 14/02/1992\nName: Alice Example')
    expect(occurrences.map((item) => item.field)).toEqual(['name', 'dateOfBirth', 'name'])
    const mapped = mapDocumentText('Full name: Alice Example\nName: Alice Example', fictionalDemoTemplate, source)
    expect(mapped.candidates).toHaveLength(1)
    expect(mapped.duplicateCount).toBe(1)
    expect(mapped.candidates[0]?.duplicateOriginalValues).toEqual(['Alice Example'])
  })

  it('maps bounded OCR label confusions and missing Telugu label spacing', () => {
    const mapped = mapDocumentText([
      'Fu11 name: Meera Example',
      'Date of b1rth: 14/02/1992',
      'P1N C0de: 000000',
      'పూర్తిపేరు: మీరా ఉదాహరణ',
    ].join('\n'), fictionalDemoTemplate, source)
    expect(mapped.candidates.map((candidate) => [candidate.fieldId, candidate.normalizedValue])).toEqual([
      ['name', 'Meera Example'],
      ['name', 'మీరా ఉదాహరణ'],
      ['dateOfBirth', '1992-02-14'],
      ['pinCode', '000000'],
    ])
  })

  it('surfaces conflicting values and does not choose the first occurrence', () => {
    const mapped = mapDocumentText('पूरा नाम: मीरा उदाहरण\nFull name: Meera Example', fictionalDemoTemplate, source)
    const names = mapped.candidates.filter((candidate) => candidate.fieldId === 'name')
    expect(names).toHaveLength(2)
    expect(names.every((candidate) => candidate.validationStatus === 'ambiguous')).toBe(true)
    expect(names.every((candidate) => candidate.normalizedValue !== null)).toBe(true)
    expect(mapped.conflictCount).toBe(1)
  })

  it('normalizes bilingual equivalent values but retains the original Indic value and document confidence scope', () => {
    const mapped = mapDocumentText('లింగం: మహిళ\nGender: Woman', fictionalDemoTemplate, source)
    expect(mapped.candidates).toHaveLength(1)
    const candidate = mapped.candidates[0]!
    expect(candidate.originalValue).toBe('మహిళ')
    expect(candidate.duplicateOriginalValues).toEqual(['Woman'])
    expect(candidate.documentConfidence).toEqual({ scope: 'document', score: 92 })
    const valueCandidate = toValueCandidate(candidate, fictionalDemoTemplate.fields.find((field) => field.id === 'gender')!, 'Woman', 92, true)
    expect(valueCandidate.source).toBe('ocr')
    expect(valueCandidate.confidence).toBeUndefined()
    expect(valueCandidate.evidence).toMatchObject({
      sourceType: 'ocr',
      originalValue: 'మహిళ',
      normalizedValue: 'Woman',
      sourceDocumentId: 'document-test',
      ocrRunId: 'run-test',
      documentConfidence: { scope: 'document', score: 92 },
      editedByUser: true,
    })
  })

  it('keeps raw OCR date and gender text until the user confirms canonical values', () => {
    const mapped = mapDocumentText('Date of birth: 14/02/1992\nGender: महिला', fictionalDemoTemplate, source)
    const dateCandidate = mapped.candidates.find((candidate) => candidate.fieldId === 'dateOfBirth')!
    const genderCandidate = mapped.candidates.find((candidate) => candidate.fieldId === 'gender')!
    expect(dateCandidate.originalValue).toBe('14/02/1992')
    expect(genderCandidate.originalValue).toBe('महिला')

    const dateValue = toValueCandidate(
      dateCandidate,
      fictionalDemoTemplate.fields.find((field) => field.id === 'dateOfBirth')!,
      dateCandidate.originalValue,
      92,
      false,
    )
    const genderValue = toValueCandidate(
      genderCandidate,
      fictionalDemoTemplate.fields.find((field) => field.id === 'gender')!,
      genderCandidate.originalValue,
      92,
      false,
    )
    expect(dateValue.value).toBe('1992-02-14')
    expect(genderValue.value).toBe('Woman')
    expect(dateValue.evidence).toMatchObject({ originalValue: '14/02/1992', normalizedValue: '1992-02-14' })
    expect(genderValue.evidence).toMatchObject({ originalValue: 'महिला', normalizedValue: 'Woman' })
  })

  it('rejects malformed dates and identifiers instead of proposing them', () => {
    const mapped = mapDocumentText('Date of birth: 31/02/1992\nPIN code: 12-3456', fictionalDemoTemplate, source)
    expect(mapped.invalidCount).toBe(2)
    expect(mapped.candidates.every((candidate) => candidate.validationStatus === 'invalid' && candidate.normalizedValue === null)).toBe(true)
  })

  it('uses the selected template date format when mapping document dates', () => {
    const mapped = mapDocumentText('Date of birth: 02/14/1992', {
      ...fictionalDemoTemplate,
      dateFormat: 'MDY',
    }, source)
    expect(mapped.candidates.find((candidate) => candidate.fieldId === 'dateOfBirth')?.normalizedValue).toBe('1992-02-14')
  })

  it('does not map values unless the template explicitly declares a document field', () => {
    const template = {
      ...fictionalDemoTemplate,
      fields: fictionalDemoTemplate.fields.map((field) => ({ ...field, documentField: undefined })),
    }
    const mapped = mapDocumentText('Full name: Meera Example', template, source)
    expect(mapped.candidates).toMatchObject([{
      fieldId: null,
      sourceField: 'name',
      originalValue: 'Meera Example',
      normalizedValue: null,
      validationStatus: 'invalid',
    }])
    expect(mapped.unsupportedFields).toEqual([{ sourceField: 'name', originalValue: 'Meera Example' }])
  })
})
