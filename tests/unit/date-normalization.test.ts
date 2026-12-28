import { describe, expect, it } from 'vitest'
import { formatDateForDisplay, normalizeDateInput } from '../../src/engine/date-normalization'
import { parseSpokenCardinalNumber } from '../../src/engine/spoken-number'

describe('regional date normalization', () => {
  it('uses the configured regional order and preserves ISO dates', () => {
    expect(normalizeDateInput('14-02-1992', 'DMY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(normalizeDateInput('02/14/1992', 'MDY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(normalizeDateInput('1992-02-14', 'MDY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(formatDateForDisplay('1992-02-14', 'DMY')).toBe('14-02-1992')
    expect(formatDateForDisplay('1992-02-14', 'MDY')).toBe('02/14/1992')
  })

  it('parses month names and bounded Telugu spoken dates', () => {
    expect(normalizeDateInput('February 14, 1992', 'DMY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(normalizeDateInput('February fourteenth, nineteen ninety two', 'DMY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(normalizeDateInput('14th February 1992', 'DMY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(normalizeDateInput('14 February 1992', 'DMY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(normalizeDateInput('14 फ़रवरी उन्नीस सौ बानवे', 'DMY')).toEqual({ status: 'valid', iso: '1992-02-14' })
    expect(parseSpokenCardinalNumber('పద్నాలుగు')).toBe(14)
    expect(parseSpokenCardinalNumber('పందొమ్మిది వందల తొంభై రెండు')).toBe(1992)
    expect(normalizeDateInput('ఫిబ్రవరి పద్నాలుగు, పందొమ్మిది వందల తొంభై రెండు', 'DMY'))
      .toEqual({ status: 'valid', iso: '1992-02-14' })
  })

  it('accepts explicit English, Hindi and Telugu month aliases and sentence punctuation', () => {
    const aliases = [
      ['Jan.', 1], ['February', 2], ['Mar', 3], ['April', 4], ['May', 5], ['Jun', 6],
      ['July', 7], ['Aug.', 8], ['Sept', 9], ['Oct', 10], ['November', 11], ['Dec', 12],
      ['जनवरी', 1], ['फरवरी', 2], ['फ़रवरी', 2], ['मार्च', 3], ['अप्रैल', 4], ['मई', 5],
      ['जून', 6], ['जुलाई', 7], ['अगस्त', 8], ['सितंबर', 9], ['सितम्बर', 9],
      ['अक्टूबर', 10], ['अक्तूबर', 10], ['नवंबर', 11], ['नवम्बर', 11], ['दिसंबर', 12], ['दिसम्बर', 12],
      ['జనవరి', 1], ['జనవరీ', 1], ['ఫిబ్రవరి', 2], ['ఫిబ్రవరీ', 2], ['మార్చి', 3], ['మార్చ్', 3],
      ['ఏప్రిల్', 4], ['మే', 5], ['జూన్', 6], ['జూలై', 7], ['ఆగస్టు', 8], ['ఆగస్ట్', 8],
      ['సెప్టెంబర్', 9], ['సెప్టెంబరు', 9], ['అక్టోబర్', 10], ['అక్టోబరు', 10],
      ['నవంబర్', 11], ['నవంబరు', 11], ['డిసెంబర్', 12], ['డిసెంబరు', 12],
    ] as const
    for (const [alias, month] of aliases) {
      expect(normalizeDateInput(`14, ${alias} 1985.`, 'DMY')).toEqual({
        status: 'valid',
        iso: `1985-${String(month).padStart(2, '0')}-14`,
      })
    }
  })

  it('keeps month-first multiword days and spoken years unambiguous', () => {
    expect(normalizeDateInput('March twenty five 1992', 'DMY')).toEqual({ status: 'valid', iso: '1992-03-25' })
    expect(normalizeDateInput('March twenty fifth nineteen ninety two', 'DMY'))
      .toEqual({ status: 'valid', iso: '1992-03-25' })
    expect(normalizeDateInput('Aug. 14, 1985.', 'DMY')).toEqual({ status: 'valid', iso: '1985-08-14' })
    expect(normalizeDateInput('March twenty five 19 92', 'DMY')).toEqual({ status: 'ambiguous' })
    expect(normalizeDateInput('March thirty two 1992', 'DMY')).toEqual({ status: 'invalid' })
  })

  it('rejects invalid calendar dates and reports incomplete spoken dates as ambiguous', () => {
    expect(normalizeDateInput('31/02/1992', 'DMY')).toEqual({ status: 'invalid' })
    expect(normalizeDateInput('13/02/1992', 'MDY')).toEqual({ status: 'invalid' })
    expect(normalizeDateInput('February fourteenth', 'DMY')).toEqual({ status: 'ambiguous' })
  })
})
