import { describe, expect, it } from 'vitest'
import { acceptValueCandidates, createApplicationSession, submitSessionAnswer } from '../engine/application-session'
import { mapDocumentText, toValueCandidate } from './document-field-mapper'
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
  it('recovers card-back rows with OCR-confused labels, callouts and a split value', () => {
    expect(values('గ్రామం / Vi11age 9 : Sample Village\nమండలం / Manda1 :\nSample Mandal\nజిల్లా / D1strict : Sample District\nResidentia1 Address : H.N0 - 2-90,\nSample District, 500058')).toEqual({
      'ward-village': 'Sample Village', mandal: 'Sample Mandal', district: 'Sample District',
      'house-number': '2-90', 'pin-code': '500058',
    })
  })
  it('recovers a complete ordered three-row address column split by page segmentation', () => {
    expect(values('Village :\nMandal :\nDistrict :\nSample Village\nSample Mandal\nSample District')).toEqual({
      'ward-village': 'Sample Village', mandal: 'Sample Mandal', district: 'Sample District',
    })
  })
  it('recovers an explicit house number and address PIN even if the address heading is unreadable', () => {
    expect(values('H.N0 - 2-90,\nSample District, 500058')).toEqual({ 'house-number': '2-90', 'pin-code': '500058' })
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
  it('retains seven reviewed card fields during the remaining conversation', () => {
    const mapped = mapDocumentText('Ration Card No. : 000000000001\nHead of the Family : Example Person\nVillage : Sample Village\nMandal : Sample Mandal\nDistrict : Sample District\nResidential Address : H.NO - 17, Sample District, 500058', template, source)
    const approved = mapped.candidates.filter((candidate) => candidate.validationStatus === 'valid').map((candidate) => {
      const field = template.fields.find((item) => item.id === candidate.fieldId)!
      return toValueCandidate(candidate, field, candidate.originalValue, null, false)
    })
    expect(approved).toHaveLength(7)
    let session = acceptValueCandidates(createApplicationSession(template, 'te-IN'), approved)
    const ids = new Set(approved.map((candidate) => candidate.fieldId))
    expect(ids.has(session.currentQuestionId!)).toBe(false)
    for (const proposal of approved) {
      expect(session.fieldStates[proposal.fieldId]?.answered).toBe(true)
      expect(session.fieldStates[proposal.fieldId]?.provenance).toBe('ocr')
    }
    // Continue past the questions that are not present on a ration card.
    const answers: Record<string, string> = { gender: 'మహిళ', 'date-of-birth': '14-02-1992', 'opening-blank-2': 'Example Beneficiary', 'locality-landmark': 'Example locality' }
    for (let index = 0; index < 4 && session.currentQuestionId; index++) {
      const question = session.currentQuestionId
      expect(ids.has(question)).toBe(false)
      const answer = answers[question]
      if (!answer) break
      session = submitSessionAnswer(session, answer, 'voice')
    }
    for (const proposal of approved) expect(session.fieldStates[proposal.fieldId]?.value).toBe(proposal.value)
  })

})

describe('noisy card photo regression', () => {
  it('rejects a merged Telugu label, QR noise and callout digit instead of preselecting them', () => {
    const mapped = mapDocumentText('Village : మండలంO. / wan | | 1\nMandal : 4\nDistrict : | 9', template, source)
    expect(mapped.candidates).toHaveLength(3)
    expect(mapped.candidates.every((item) => item.validationStatus === 'invalid' && item.normalizedValue === null)).toBe(true)
  })
  it('handles whitespace inside the printed house number and preserves all five back fields', () => {
    expect(values('గ్రామం / Village : Example Town\nమండలం / Mandal : Example Region\nజిల్లా / D1strict 9 : Example District\nH. N0 — 2 - 90,\nExample Town, Example Region,\nExample District, 500058')).toEqual({
      'ward-village': 'Example Town', mandal: 'Example Region', district: 'Example District',
      'house-number': '2-90', 'pin-code': '500058',
    })
  })
  it('deduplicates a trailing pipe from the same head-of-family value while keeping raw evidence', () => {
    const mapped = mapDocumentText('Head of the Family : Example Person |\nHead of the Family : Example Person', template, source)
    expect(mapped.candidates).toHaveLength(1)
    expect(mapped.candidates[0]).toMatchObject({ normalizedValue: 'Example Person', originalValue: 'Example Person |', validationStatus: 'valid' })
  })
  it('does not assign a nearby label or a number to an empty location label', () => {
    expect(values('Village :\nMandal : 4\nDistrict : | 9')).toEqual({})
  })
})

describe('owner district OCR regression', () => {
  it('consolidates the three observed district variants while keeping their raw evidence', () => {
    const mapped = mapDocumentText('District : Rangareddy |\nDistrict : గ Rangareddy - త్త\nDistrict : గ Rangareddy -', template, source)
    expect(mapped.candidates).toHaveLength(1)
    expect(mapped.candidates[0]).toMatchObject({
      fieldId: 'district', normalizedValue: 'Rangareddy', originalValue: 'Rangareddy |',
      duplicateOriginalValues: ['గ Rangareddy - త్త', 'గ Rangareddy -'], validationStatus: 'valid',
    })
    expect(mapped).toMatchObject({ duplicateCount: 2, conflictCount: 0, invalidCount: 0 })
    const candidate = mapped.candidates[0]!
    const field = template.fields.find((item) => item.id === 'district')!
    const approved = toValueCandidate(candidate, field, candidate.normalizedValue!, null, false)
    const session = acceptValueCandidates(createApplicationSession(template, 'te-IN'), [approved])
    expect(session.fieldStates.district).toMatchObject({ value: 'Rangareddy', answered: true, provenance: 'ocr' })
  })
  it('preserves Telugu names and internal punctuation, and retains distinct districts as conflicts', () => {
    expect(values('District : రంగారెడ్డి |')).toEqual({ district: 'రంగారెడ్డి' })
    expect(values('District : Example-Name —')).toEqual({ district: 'Example-Name' })
    const mapped = mapDocumentText('District : Rangareddy |\nDistrict : Hyderabad', template, source)
    expect(mapped.conflictCount).toBe(1)
    expect(mapped.candidates.every((candidate) => candidate.validationStatus === 'ambiguous')).toBe(true)
  })
  it('does not infer an uncorroborated mixed-script value or discard a meaningful Telugu word', () => {
    expect(values('District : గ Rangareddy - త్త')).toEqual({})
    const mapped = mapDocumentText('District : Rangareddy |\nDistrict : కొత్త Rangareddy', template, source)
    expect(mapped.candidates).toHaveLength(2)
    expect(mapped.invalidCount).toBe(1)
    expect(mapped.candidates.some((candidate) => candidate.originalValue === 'కొత్త Rangareddy' && candidate.validationStatus === 'invalid')).toBe(true)
    expect(values('Mandal : Example Mandal\nVillage : Example Village\nDistrict : | 9')).toEqual({ mandal: 'Example Mandal', 'ward-village': 'Example Village' })
  })
})

describe('owner mandal and village OCR regression', () => {
  it('cleans the observed trailing comma and ignores separator-only alternatives before review', () => {
    const mapped = mapDocumentText('Mandal : Amangal ,\nMandal : ,\nVillage : Amangal ,\nVillage : |\nDistrict : Rangareddy |', template, source)
    expect(mapped.candidates).toHaveLength(3)
    expect(mapped).toMatchObject({ conflictCount: 0, invalidCount: 0 })
    expect(mapped.candidates).toEqual(expect.arrayContaining([
      expect.objectContaining({ fieldId: 'mandal', originalValue: 'Amangal ,', normalizedValue: 'Amangal', validationStatus: 'valid' }),
      expect.objectContaining({ fieldId: 'ward-village', originalValue: 'Amangal ,', normalizedValue: 'Amangal', validationStatus: 'valid' }),
      expect.objectContaining({ fieldId: 'district', normalizedValue: 'Rangareddy', validationStatus: 'valid' }),
    ]))
    const approved = mapped.candidates.map((candidate) => {
      const field = template.fields.find((item) => item.id === candidate.fieldId)!
      return toValueCandidate(candidate, field, candidate.normalizedValue!, null, false)
    })
    const session = acceptValueCandidates(createApplicationSession(template, 'te-IN'), approved)
    for (const candidate of approved) {
      expect(session.fieldStates[candidate.fieldId]).toMatchObject({ value: candidate.value, answered: true, provenance: 'ocr' })
      expect(session.currentQuestionId).not.toBe(candidate.fieldId)
    }
  })
  it('recovers separate location names from a split column or split row with edge noise', () => {
    expect(values('Village :\nMandal :\nDistrict :\nExample-Town ,\nExample Region |\nExample District —')).toEqual({
      'ward-village': 'Example-Town', mandal: 'Example Region', district: 'Example District',
    })
    expect(values('Village :\nఆమనగల్ ,\nMandal : Example Region ,')).toEqual({
      'ward-village': 'ఆమనగల్', mandal: 'Example Region',
    })
  })
  it('keeps corroboration within the same label and does not invent an absent village', () => {
    expect(values('Mandal : Amangal ,\nVillage : ,')).toEqual({ mandal: 'Amangal' })
    expect(values('Mandal : Amangal ,\nVillage : గ Amangal -')).toEqual({ mandal: 'Amangal' })
    expect(values('Village : Example Town ,\nVillage : గ Example Town - త్త')).toEqual({ 'ward-village': 'Example Town' })
  })
  it('does not hide distinct candidates or accept an internal separator or callout digits', () => {
    const mapped = mapDocumentText('Mandal : Example Region ,\nMandal : Other Region |\nVillage : Example, Town\nDistrict : | 9', template, source)
    expect(mapped.conflictCount).toBe(1)
    expect(mapped.invalidCount).toBe(2)
    expect(mapped.candidates.filter((candidate) => candidate.fieldId === 'mandal').every((candidate) => candidate.validationStatus === 'ambiguous')).toBe(true)
  })
})
