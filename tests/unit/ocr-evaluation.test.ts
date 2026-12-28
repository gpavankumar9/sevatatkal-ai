import { describe, expect, it } from 'vitest'
import { evaluateFixtureText, extractFictionalFieldValues } from '../../src/diagnostics/ocr-evaluation'

describe('fictional OCR field evaluation', () => {
  it('extracts labeled values and house numbers from real OCR text independently of ground truth', () => {
    expect(extractFictionalFieldValues([
      'Full name: Nisha Rao',
      'Date of birth: 21/06/1990',
      'Gender: Woman',
      'Address: 8-4 Practice Road',
      'District: Sample District',
      'PIN code: 500081',
    ].join('\n'))).toEqual({
      name: 'Nisha Rao',
      dateOfBirth: '21/06/1990',
      gender: 'Woman',
      district: 'Sample District',
      pinCode: '500081',
      houseNumber: '8-4',
    })
  })

  it('handles adjacent fields on a line and localized Telugu labels', () => {
    expect(extractFictionalFieldValues([
      'Full name: Asha Nair Date of birth: 09/08/1987',
      'Gender: Woman Address: 63B Cypress Walk',
      'District: Riverbend District PIN code: 682001',
      'పూర్తి పేరు: కిరణ్ నమూనా',
      'చిరునామా: 8-4 కల్పిత రహదారి',
      'జిల్లా: సూర్య జిల్లా',
      'పిన్‌ కోడ్‌: 500081',
    ].join('\n'))).toMatchObject({
      name: 'Asha Nair',
      dateOfBirth: '09/08/1987',
      gender: 'Woman',
      houseNumber: '63B',
      district: 'Riverbend District',
      pinCode: '682001',
    })
  })

  it('parses Hindi field labels and values', () => {
    expect(extractFictionalFieldValues([
      'पूरा नाम: मीरा उदाहरण',
      'जन्म तिथि: 14/02/1992',
      'लिंग: महिला',
      'पता: 17 काल्पनिक मार्ग, नमूना नगर',
      'जिला: नमूना जिला',
      'पिन कोड: 000000',
    ].join('\n'))).toMatchObject({
      name: 'मीरा उदाहरण',
      dateOfBirth: '14/02/1992',
      gender: 'महिला',
      houseNumber: '17',
      district: 'नमूना जिला',
      pinCode: '000000',
    })
  })

  it('reports exact match, coverage, and wrong high-confidence fields separately', () => {
    const evaluation = evaluateFixtureText({
      id: 'synthetic-eval',
      groundTruth: { name: 'Nisha Rao', houseNumber: '8-4', pinCode: '500081' },
    }, 'Full name: Nisha Rao\nAddress: 6-4 Practice Road\nPIN code: 500081', 92)

    expect(evaluation).toMatchObject({
      fieldCount: 3,
      extractedFieldCount: 3,
      exactMatches: 2,
      fieldExactMatchAccuracy: 2 / 3,
      fieldExtractionCoverage: 1,
      incorrectHighConfidenceFieldCount: 1,
    })
    expect(evaluation.fields.find((field) => field.field === 'houseNumber')).toMatchObject({
      extracted: '6-4',
      exactMatch: false,
      highConfidenceIncorrect: true,
    })
  })

  it('does not count missing fields as exact matches or hide them from coverage', () => {
    const evaluation = evaluateFixtureText({
      id: 'synthetic-missing',
      groundTruth: { name: 'Nisha Rao', dateOfBirth: '21/06/1990' },
    }, 'Full name: Nisha Rao', 99)

    expect(evaluation.fieldExactMatchAccuracy).toBe(0.5)
    expect(evaluation.fieldExtractionCoverage).toBe(0.5)
    expect(evaluation.incorrectHighConfidenceFieldCount).toBe(1)
  })

  it('ignores layout punctuation at the edges of an OCR field value', () => {
    const evaluation = evaluateFixtureText({
      id: 'synthetic-line',
      groundTruth: { name: 'Meera Example' },
    }, '| Full name: Meera Example |', 91)

    expect(evaluation).toMatchObject({
      exactMatches: 1,
      fieldExactMatchAccuracy: 1,
      fieldExtractionCoverage: 1,
    })
  })
})
