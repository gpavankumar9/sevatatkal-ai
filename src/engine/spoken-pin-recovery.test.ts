import { describe, expect, it } from 'vitest'
import { normalizePinCode, normalizeRationCardIdentifier, explicitIdentifierDigits } from './spoken-number'

describe('PIN speech recovery', () => {
  it.each([
    'five lakhs fifty eight',
    '5 lakh 58',
    'ఐదు లక్షల యాభై ఎనిమిది',
    '5 లక్షలు 58',
    'ఐదు లాక్స్ యాభై ఎనిమిది',
    'ఐదు సున్న సున్న సున్న ఐదు ఎనిమిది',
    'ఐదు 000 ఐదు 8',
    '5,0,0,0,5,8',
    '5 triple zero five eight',
    'five three zeros five eight',
    'ఐదు మూడు సున్నాలు ఐదు ఎనిమిది',
    '5 3 జీరోలు 5 8',
    'ఐదు ట్రిపుల్ జీరో ఐదు ఎనిమిది',
    '౫౦౦౦౫౮',
  ])('normalizes %s without inventing digits', (phrase) => {
    expect(normalizePinCode(phrase)).toBe('500058')
  })

  it.each(['50058', '5,58', 'ఐదు 00 5 8', 'five double zero five eight', 'ఐదు 0 5 8', '5000058', 'five three zero five eight'])('rejects incomplete or oversized %s', (phrase) => {
    expect(normalizePinCode(phrase)).toBeNull()
  })

  it('preserves leading zeros in mixed recognition transcripts', () => {
    expect(normalizePinCode('zero 0123 four')).toBe('001234')
  })
})

describe('spoken identifiers', () => {
  it('supports mixed scripts and explicit partial segments without guessing', () => {
    expect(normalizePinCode('ఫైవ్ జీరో జీరో జీరో ఫైవ్ ఎయిట్')).toBe('500058')
    expect(explicitIdentifierDigits('ఐదు 00')).toBe('500')
    expect(explicitIdentifierDigits('0 5 8')).toBe('058')
    expect(explicitIdentifierDigits('5,58')).toBeNull()
    expect(normalizeRationCardIdentifier('zero zero zero zero zero zero zero zero zero zero zero one')).toBe('000000000001')
    expect(normalizeRationCardIdentifier('000000001')).toBeNull()
  })
})
