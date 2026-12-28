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

  it('rejects invalid calendar dates and reports incomplete spoken dates as ambiguous', () => {
    expect(normalizeDateInput('31/02/1992', 'DMY')).toEqual({ status: 'invalid' })
    expect(normalizeDateInput('13/02/1992', 'MDY')).toEqual({ status: 'invalid' })
    expect(normalizeDateInput('February fourteenth', 'DMY')).toEqual({ status: 'ambiguous' })
  })
})
