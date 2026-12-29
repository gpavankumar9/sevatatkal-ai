import { describe, expect, it } from 'vitest'
import { normalizeIncomeWords, normalizePinCode, normalizePinCodeResult, normalizeSpokenAmount, suggestIncomeWords } from '../../src/engine/spoken-number'

describe('bounded spoken amount normalization', () => {
  it('converts only supported number words in the selected language', () => {
    expect(normalizeSpokenAmount('twenty five rupees', 'en-US')).toEqual({ status: 'numeric', value: '25' })
    expect(normalizeSpokenAmount('one hundred', 'en-US')).toEqual({ status: 'numeric', value: '100' })
    expect(normalizeSpokenAmount('पाँच', 'hi-IN')).toEqual({ status: 'numeric', value: '5' })
    expect(normalizeSpokenAmount('పది రూపాయలు', 'te-IN')).toEqual({ status: 'numeric', value: '10' })
    expect(normalizeSpokenAmount('ఎనభై వేల రూపాయలు', 'te-IN')).toEqual({ status: 'numeric', value: '80000' })
    expect(normalizeSpokenAmount('పది వేల రూపాయలు', 'te-IN')).toEqual({ status: 'numeric', value: '10000' })
    expect(normalizeSpokenAmount('ఒక లక్ష రూపాయలు', 'te-IN')).toEqual({ status: 'numeric', value: '100000' })
    expect(normalizeSpokenAmount('సున్నా', 'te-IN')).toEqual({ status: 'numeric', value: '0' })
    expect(normalizeSpokenAmount('చెప్పలేని మొత్తం', 'te-IN')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('२५', 'hi-IN')).toEqual({ status: 'numeric', value: '25' })
  })

  it('normalizes currency prefixes, suffixes, and mixed-language number phrases', () => {
    for (const phrase of [
      'fifty thousand rupees',
      '50 thousand',
      'Rs 50000',
      'INR 50000',
      '₹50,000',
      '50,000 INR',
      '50000₹',
      '50,000 rupees',
      'యాభై వేల రూపాయలు',
      'पचास हजार रुपये',
      'fifty వేల rupees',
      '50 हजार रुपये',
    ]) {
      expect(normalizeSpokenAmount(phrase, 'en-US'), phrase).toEqual({ status: 'numeric', value: '50000' })
    }
    expect(normalizeSpokenAmount('about 50 thousand', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('50,00,0000', 'en-US')).toEqual({ status: 'unsupported' })
  })

  it('rejects unsupported, ambiguous and overlong spoken phrases rather than guessing', () => {
    expect(normalizeSpokenAmount('approximately one hundred', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('twenty twenty', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('പതിനായിരം', 'te-IN')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('one thousand - five hundred', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('one thousand and', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('twenty zero', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('ten thousand zero', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('one thousand and five hundred', 'en-US')).toEqual({ status: 'numeric', value: '1500' })
    expect(normalizeSpokenAmount('five lakh fifty eight', 'en-US')).toEqual({ status: 'numeric', value: '500058' })
    expect(normalizeSpokenAmount('ఐదు లక్షల యాభై ఎనిమిది', 'te-IN')).toEqual({ status: 'numeric', value: '500058' })
  })

  it('reconciles supported income-in-words phrases without transliterating or guessing', () => {
    expect(normalizeIncomeWords('Eighty thousand rupees only')).toEqual({ status: 'numeric', value: 80000 })
    expect(normalizeIncomeWords('ఎనభై వేల రూపాయలు')).toEqual({ status: 'numeric', value: 80000 })
    expect(normalizeIncomeWords('दो लाख')).toEqual({ status: 'numeric', value: 200000 })
    expect(normalizeIncomeWords('about eighty thousand')).toEqual({ status: 'unsupported' })
    expect(normalizeIncomeWords('one thousand thousand')).toEqual({ status: 'unsupported' })
  })

  it('normalizes six-digit spoken PIN values and preserves leading zeroes', () => {
    expect(normalizePinCode('zero zero zero zero zero zero')).toBe('000000')
    expect(normalizePinCode('ఐదు సున్నా సున్నా సున్నా ఐదు ఎనిమిది')).toBe('500058')
    expect(normalizePinCode('five 0 zero ० five eight')).toBe('500058')
    expect(normalizePinCode('12345')).toBeNull()
  })

  it('normalizes English and Telugu PIN cardinal and digit-by-digit speech without padding', () => {
    expect(normalizePinCode('five lakh fifty-eight')).toBe('500058')
    expect(normalizePinCode('ఐదు లక్షల యాభై ఎనిమిది')).toBe('500058')
    expect(normalizePinCode('five zero zero zero five eight')).toBe('500058')
    expect(normalizePinCode('ఐదు సున్నా సున్నా సున్నా ఐదు ఎనిమిది')).toBe('500058')
    expect(normalizePinCode('zero zero zero zero zero five')).toBe('000005')
    expect(normalizePinCode('సున్నా సున్నా సున్నా సున్నా సున్నా ఐదు')).toBe('000005')
    expect(normalizePinCode('five hundred fifty-eight')).toBeNull()
    expect(normalizePinCode('ఐదు వందల యాభై ఎనిమిది')).toBeNull()
  })

  it('normalizes Hindi, mixed-language, and digit-sequence PINs without padding', () => {
    expect(normalizePinCode('पाँच लाख अट्ठावन')).toBe('500058')
    expect(normalizePinCode('5 lakh 58')).toBe('500058')
    expect(normalizePinCode('पाँच शून्य शून्य शून्य पाँच आठ')).toBe('500058')
    expect(normalizePinCode('000 058')).toBe('000058')
    expect(normalizePinCode('5 ० ૦ ౦ 0 ８')).toBe('500008')
    expect(normalizePinCode('5,58')).toBeNull()
    expect(normalizePinCodeResult('5,58')).toEqual({ status: 'invalid' })
    expect(normalizePinCode('558')).toBeNull()
    expect(normalizePinCode('zero zero five')).toBeNull()
  })

  it('generates reviewable Telugu annual-income words and preserves other-language suggestions', () => {
    expect(suggestIncomeWords(80000, 'te-IN')).toBe('ఎనభై వేల రూపాయలు')
    expect(suggestIncomeWords(10000, 'hi-IN')).toBe('दस हजार रुपये')
    const generated = suggestIncomeWords(123456, 'te-IN')
    expect(generated).toBe('ఒక లక్ష ఇరవై మూడు వేల నాలుగు వందల యాభై ఆరు రూపాయలు')
    expect(normalizeIncomeWords(generated ?? '')).toEqual({ status: 'numeric', value: 123456 })
    expect(normalizeIncomeWords(suggestIncomeWords(50_000_000, 'te-IN') ?? '')).toEqual({ status: 'numeric', value: 50_000_000 })
    expect(suggestIncomeWords(-1, 'te-IN')).toBeNull()
    expect(suggestIncomeWords(1_000_000_000, 'te-IN')).toBeNull()
  })
})
