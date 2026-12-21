import { describe, expect, it } from 'vitest'
import { deterministicExtractor } from '../../src/diagnostics/extraction'

describe('deterministic diagnostic extraction', () => {
  it.each([
    ['en-US', 'My name is Margaret Wilson. I live in Boston.', { name: 'Margaret Wilson', location: 'Boston' }],
    ['hi-IN', 'मेरा नाम पवन कुमार है माय हैदराबाद में रहता हूं', { name: 'पवन कुमार', location: 'हैदराबाद' }],
    ['te-IN', 'నా పేరు లక్ష్మి దేవి. నేను హైదరాబాద్‌లో నివసిస్తున్నాను.', { name: 'లక్ష్మి దేవి', location: 'హైదరాబాద్' }],
    ['en-US', 'My name is Alice Brown and I live in New York. My age is 42. My annual income is 80,000.', { name: 'Alice Brown', location: 'New York', age: '42', income: '80000' }],
    ['hi-IN', 'मेरा नाम सीमा देवी है। मैं पटना में रहती हूँ। मेरी उम्र 35 है। मेरी वार्षिक आय 50000 है।', { name: 'सीमा देवी', location: 'पटना', age: '35', income: '50000' }],
    ['te-IN', 'నా పేరు రమ్య. నేను వరంగల్‌లో ఉంటున్నాను. నా వయస్సు 40. నా వార్షిక ఆదాయం 50000.', { name: 'రమ్య', location: 'వరంగల్', age: '40', income: '50000' }],
  ] as const)('extracts explicit values in %s', async (language, text, expected) => {
    expect(await deterministicExtractor.extract(text, language)).toEqual(expected)
  })

  it('ignores unsupported, missing and conflicting values', async () => {
    expect(await deterministicExtractor.extract('Hello, Boston. I am happy.', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My name is Alice. My name is Bob. I live in Denver.', 'en-US')).toEqual({ location: 'Denver' })
    expect(await deterministicExtractor.extract('My name is Alice my name is Bob', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My name is Alice or Bob. I live in Denver.', 'en-US')).toEqual({ location: 'Denver' })
    expect(await deterministicExtractor.extract('My age is 65.5. My annual income is 80,00.', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My age is 42abc.', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My annual income is 80 thousand.', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My annual income is 80 lakh.', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My annual income is 1,00,000.', 'en-US')).toEqual({ income: '100000' })
    expect(await deterministicExtractor.extract('My age is 999.', 'en-US')).toEqual({})
    expect(await deterministicExtractor.extract('My name is not Alice.', 'en-US')).toEqual({})
  })
})
