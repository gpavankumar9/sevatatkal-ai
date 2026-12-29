import { describe, expect, it } from 'vitest'
import { fitTextIntoRegions } from '../../src/pdf/text-fitting'

const graphemeMeasure = (text: string, fontSize: number) =>
  Array.from(new Intl.Segmenter('te-IN', { granularity: 'grapheme' }).segment(text)).length * fontSize * 0.45

describe('shared PDF text fitting', () => {
  it('wraps long Telugu names, district names and villages across safe line regions', () => {
    const regions = [{ width: 45, height: 12 }, { width: 45, height: 12 }]
    for (const value of ['శ్రీ లక్ష్మి దేవి నారాయణమ్మ', 'రంగారెడ్డి జిల్లా పట్టణ ప్రాంతం', 'చిన్నపల్లె గ్రామం గిరిజన ప్రాంతం']) {
      const fitted = fitTextIntoRegions(value, regions, 8, graphemeMeasure)
      expect(fitted, value).not.toBeNull()
      expect(fitted!.linesByRegion.flat().join(' ').replace(/\s+/gu, ' ').trim().length).toBeGreaterThan(0)
      expect(fitted!.linesByRegion.flat()).toHaveLength(2)
    }
  })

  it('rejects content that still overflows at the minimum readable size', () => {
    expect(fitTextIntoRegions('గ్రామం'.repeat(80), [{ width: 72, height: 12 }, { width: 72, height: 12 }], 8, graphemeMeasure)).toBeNull()
    expect(fitTextIntoRegions('A'.repeat(200), [{ width: 50, height: 12 }], 8, (text, size) => text.length * size)).toBeNull()
  })
})
