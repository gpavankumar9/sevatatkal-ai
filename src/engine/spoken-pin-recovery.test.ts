import { describe, expect, it } from 'vitest'
import { normalizePinCode } from './spoken-number'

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
    'ఐదు ట్రిపుల్ జీరో ఐదు ఎనిమిది',
    '౫౦౦౦౫౮',
  ])('normalizes %s without inventing digits', (phrase) => {
    expect(normalizePinCode(phrase)).toBe('500058')
  })

  it.each(['50058', '5,58', 'ఐదు 00 5 8', 'five double zero five eight', 'ఐదు 0 5 8', '5000058'])('rejects incomplete or oversized %s', (phrase) => {
    expect(normalizePinCode(phrase)).toBeNull()
  })

  it('preserves leading zeros in mixed recognition transcripts', () => {
    expect(normalizePinCode('zero 0123 four')).toBe('001234')
  })
})
