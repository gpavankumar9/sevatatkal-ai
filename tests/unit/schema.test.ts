import { describe, expect, it } from 'vitest'
import { formTemplateSchema } from '../../src/engine/schema'
import { formTemplateRegistry, validateTemplate } from '../../src/templates/registry'

describe('form template registry', () => {
  it('contains the three expected templates', () => {
    expect(formTemplateRegistry.map((template) => template.templateId)).toEqual([
      'in-telangana-income-certificate',
      'in-bihar-pension',
      'us-massachusetts-snap',
    ])
  })

  it('rejects invalid language and source configuration', () => {
    expect(validateTemplate({ templateId: 'bad', documentLanguage: 'fr-FR' }).valid).toBe(false)
  })

  it('allows explicitly empty fields and pending PDF mappings', () => {
    const result = formTemplateSchema.safeParse({
      templateId: 'test',
      country: 'Test',
      authority: 'Test authority',
      inputLanguages: ['en-US'],
      documentLanguage: 'en-US',
      fields: [],
      pdfMappings: [{ fieldId: 'name', acroFormName: null, pageIndex: null, x: null, y: null, status: 'pending' }],
      source: { name: 'Test PDF', url: 'https://example.com/test.pdf', localFilename: null },
    })
    expect(result.success).toBe(true)
  })
})
