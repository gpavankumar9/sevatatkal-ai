import { describe, expect, it } from 'vitest'
import { formatPdfOutputValue, reconcilePdfIncome, textCoordinateSegments } from '../../src/pdf/field-output'
import { telanganaIncomeTemplate } from '../../src/templates/telangana/income-certificate'

describe('Telangana PDF output preparation', () => {
  it('formats Telugu gender and date labels without changing canonical input values', () => {
    const gender = telanganaIncomeTemplate.fields.find((field) => field.id === 'gender')!
    const date = telanganaIncomeTemplate.fields.find((field) => field.id === 'date-of-birth')!
    const annualIncome = telanganaIncomeTemplate.fields.find((field) => field.id === 'annual-income-figures')!
    const incomeTotal = telanganaIncomeTemplate.fields.find((field) => field.id === 'income-total')!
    expect(formatPdfOutputValue(gender, 'Woman', 'te-IN', 'DMY')).toBe('మహిళ')
    expect(formatPdfOutputValue(date, '1992-02-14', 'te-IN', 'DMY')).toBe('14-02-1992')
    expect(formatPdfOutputValue(gender, 'Woman', 'te-IN', 'DMY')).not.toBe('Woman')
    expect(formatPdfOutputValue(date, '1992-02-14', 'te-IN', 'DMY')).not.toBe('1992-02-14')
    expect(formatPdfOutputValue(annualIncome, '85000', 'te-IN', 'DMY')).toBe('85,000')
    expect(formatPdfOutputValue(incomeTotal, '12345678', 'te-IN', 'DMY', true)).toBe('1,23,45,678')
    expect(() => formatPdfOutputValue(annualIncome, '', 'te-IN', 'DMY')).toThrow('Invalid whole-rupee amount')
  })

  it('adds the five-category total only when the declaration and Telugu words agree, including other income', () => {
    const answers = {
      'annual-income-figures': '85000',
      'annual-income-words': 'ఎనభై ఐదు వేల రూపాయలు',
      'land-building-income': '20000',
      'business-income': '15000',
      'salary-income': '30000',
      'daily-wage-income': '15000',
      'other-income': '5000',
    }
    expect(reconcilePdfIncome(telanganaIncomeTemplate, answers)['income-total']).toBe('85000')
    expect(() => reconcilePdfIncome(telanganaIncomeTemplate, { ...answers, 'annual-income-figures': '86000' }))
      .toThrow('Income categories must be complete')
    expect(() => reconcilePdfIncome(telanganaIncomeTemplate, { ...answers, 'annual-income-words': 'సున్నా రూపాయలు' }))
      .toThrow('Annual income words must be confirmed')
  })

  it('keeps the owner-proposed ward or village rectangles as separate pending line regions', () => {
    const field = telanganaIncomeTemplate.fields.find((item) => item.id === 'ward-village')!
    expect(field.mapping?.kind).toBe('coordinate-multiline')
    if (field.mapping?.kind !== 'coordinate-multiline') throw new Error('Expected multiline candidate mapping.')
    expect(textCoordinateSegments(field.mapping).map(({ x, y, width, height }) => ({ x, y, width, height }))).toEqual([
      { x: 445, y: 616, width: 55, height: 12 },
      { x: 111, y: 596, width: 60, height: 12 },
    ])
    expect(field.mapping.status).toBe('pending')
  })

  it('keeps card type and other-income description unmapped without a verified location', () => {
    expect(telanganaIncomeTemplate.fields.find((field) => field.id === 'ration-card-type')?.mapping).toBeNull()
    expect(telanganaIncomeTemplate.fields.find((field) => field.id === 'other-income-description')?.mapping).toBeNull()
  })
})
