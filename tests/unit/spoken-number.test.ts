import { describe, expect, it } from 'vitest'
import { normalizeIncomeWords, normalizeSpokenAmount } from '../../src/engine/spoken-number'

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
    expect(normalizeSpokenAmount('२५', 'hi-IN')).toEqual({ status: 'numeric', value: '25' })
  })

  it('rejects unsupported, ambiguous and overlong spoken phrases rather than guessing', () => {
    expect(normalizeSpokenAmount('approximately one hundred', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('twenty twenty', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('പതിനായിരം', 'te-IN')).toEqual({ status: 'unsupported' })
  })

  it('reconciles supported income-in-words phrases without transliterating or guessing', () => {
    expect(normalizeIncomeWords('Eighty thousand rupees only')).toEqual({ status: 'numeric', value: 80000 })
    expect(normalizeIncomeWords('ఎనభై వేల రూపాయలు')).toEqual({ status: 'numeric', value: 80000 })
    expect(normalizeIncomeWords('दो लाख')).toEqual({ status: 'numeric', value: 200000 })
    expect(normalizeIncomeWords('about eighty thousand')).toEqual({ status: 'unsupported' })
    expect(normalizeIncomeWords('one thousand thousand')).toEqual({ status: 'unsupported' })
  })
})
