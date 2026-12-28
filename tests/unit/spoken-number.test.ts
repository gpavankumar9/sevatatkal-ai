import { describe, expect, it } from 'vitest'
import { normalizeSpokenAmount } from '../../src/engine/spoken-number'

describe('bounded spoken amount normalization', () => {
  it('converts only supported number words in the selected language', () => {
    expect(normalizeSpokenAmount('twenty five rupees', 'en-US')).toEqual({ status: 'numeric', value: '25' })
    expect(normalizeSpokenAmount('पाँच', 'hi-IN')).toEqual({ status: 'numeric', value: '5' })
    expect(normalizeSpokenAmount('పది రూపాయలు', 'te-IN')).toEqual({ status: 'numeric', value: '10' })
    expect(normalizeSpokenAmount('२५', 'hi-IN')).toEqual({ status: 'numeric', value: '25' })
  })

  it('rejects unsupported, ambiguous and overlong spoken phrases rather than guessing', () => {
    expect(normalizeSpokenAmount('one hundred', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('twenty twenty', 'en-US')).toEqual({ status: 'unsupported' })
    expect(normalizeSpokenAmount('പതിനായിരം', 'te-IN')).toEqual({ status: 'unsupported' })
  })
})
