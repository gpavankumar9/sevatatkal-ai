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

describe('repeated digits are not limited to zeros', () => {
  it.each(['five five five one two three', 'triple five one two three', 'three fives 1 2 3', '3 5s 123', 'మూడు ఐదులు ఒకటి రెండు మూడు', 'ఐదు ఐదు ఐదు ఒకటి రెండు మూడు'])('preserves %s', (phrase) => {
    expect(normalizePinCode(phrase)).toBe('555123')
  })
  it.each(['one three twos nine eight', '1 triple 2 9 8', '1 మూడు రెండులు 9 8'])('handles other digits: %s', (phrase) => {
    expect(normalizePinCode(phrase)).toBe('122298')
  })
  it('never fills a repeated digit the browser failed to report', () => {
    expect(normalizePinCode('five five one two three')).toBeNull()
    expect(normalizePinCode('three five 123')).toBeNull()
    expect(normalizeRationCardIdentifier('triple five 123456789')).toBe('555123456789')
    expect(normalizeRationCardIdentifier('55 123456789')).toBeNull()
  })
})
