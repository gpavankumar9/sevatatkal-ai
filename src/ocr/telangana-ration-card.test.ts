import { describe, expect, it } from 'vitest'
import { mapDocumentText } from './document-field-mapper'
import { createTelanganaIncomeJourneyTemplate } from '../templates/telangana/conversation-demo'
import { telanganaIncomeTemplate } from '../templates/telangana/income-certificate'

const template = createTelanganaIncomeJourneyTemplate(telanganaIncomeTemplate)
const source = { documentId: 'sample', runId: 'sample-ocr', engineConfidence: null }
function values(text: string) {
  return Object.fromEntries(mapDocumentText(text, template, source).candidates
    .filter((candidate) => candidate.validationStatus === 'valid' && candidate.fieldId)
    .map((candidate) => [candidate.fieldId, candidate.normalizedValue]))
}

describe('Telangana ration card layout', () => {
  it('extracts explicit back-side address labels and a PIN at the end of a multiline residential address', () => {
    expect(values([
      'గ్రామం / Village : Sample Village',
      'మండలం / Mandal : Sample Mandal',
      'జిల్లా / District : Sample District',
      'Residential Address : H.NO - 2-90,',
      'Sample Village, Sample Mandal,',
      'Sample District, 500058',
    ].join('\n'))).toEqual({
      'ward-village': 'Sample Village', mandal: 'Sample Mandal', district: 'Sample District',
      'house-number': '2-90', 'pin-code': '500058',
    })
  })
  it('handles split address labels and blank lines from the photographed layout', () => {
    expect(values('చిరునామా / : H.NO - 2-90,\n\nResidential Address  Sample Village,\nSample Mandal,\n\n0 Sample District, 500058')).toEqual({
      'house-number': '2-90', 'pin-code': '500058',
    })
  })
  it('recovers card-back labels when punctuation was lost by OCR', () => {
    expect(values('Village Sample Village\nMandal Sample Mandal\nDistrict Hyderabad\nResidential Address H.NO - 17,\nHyderabad, 500058')).toEqual({
      'ward-village': 'Sample Village', mandal: 'Sample Mandal', district: 'Hyderabad', 'house-number': '17', 'pin-code': '500058',
    })
  })
  it('keeps an explicitly separated callout out of the ration number', () => {
    expect(values('Ration Card No. : 000000000001 2)')).toEqual({ 'ration-card-number': '000000000001' })
    expect(values('Ration Card No. : 0000000000012')).toEqual({})
  })
  it('extracts a labeled twelve-digit ration number with a separate family-head candidate and no shop number', () => {
    expect(values('Ration Card No. : 000000000001\nHead of the Family : Example Person\nFP Shop No. : 1234567')).toEqual({
      'ration-card-number': '000000000001', 'opening-blank-1': 'Example Person',
    })
  })
  it('does not invent missing digits or infer a PIN from a new labeled field', () => {
    expect(values('Ration Card No. : 000000001\nResidential Address : H.NO - 2-90,\nDistrict : Sample District\nFP Shop No. : 123456')).toEqual({
      'house-number': '2-90', district: 'Sample District',
    })
  })
  it('keeps short or ambiguous PINs invalid and does not select an unlabeled name', () => {
    expect(values('Residential Address : H.NO - 2-90, Sample District, 50058\nHead of the Family : Example Person')).toEqual({
      'house-number': '2-90', 'opening-blank-1': 'Example Person',
    })
  })
})
