import { z } from 'zod'
import { formTemplateSchema, type FormTemplate } from '../engine/schema'
import type { CompleteTemplate } from '../engine/form-contract'

const placeholders: FormTemplate[] = [
  {
    templateId: 'in-telangana-income-certificate',
    country: 'India - Telangana',
    authority: 'Telangana CCLA / MeeSeva',
    inputLanguages: ['te-IN', 'en-US'],
    documentLanguage: 'te-IN',
    fields: [],
    pdfMappings: [],
    source: {
      name: 'Telangana MeeSeva Income Certificate Application',
      url: 'https://ccla.telangana.gov.in/pdf/downloadForms/7.Income%20General%20Application%20Form.pdf',
      localFilename: 'IncomeGeneralApplicationForm.pdf',
    },
    display: {
      applicationName: 'Telangana Income Certificate',
      region: 'Telangana, India',
      description: 'Prepare an income certificate application in your preferred language.',
      availability: 'pending',
    },
  },
  {
    templateId: 'in-bihar-pension',
    country: 'India - Bihar',
    authority: 'Bihar Social Welfare Department',
    inputLanguages: ['hi-IN', 'en-US'],
    documentLanguage: 'hi-IN',
    fields: [],
    pdfMappings: [],
    source: {
      name: 'Social Security Pension Application',
      url: 'https://state.bihar.gov.in/socialwelfare/cache/39/Forms/Pension-Form.pdf',
      localFilename: 'Pension-Form-Hindi.pdf',
    },
    display: {
      applicationName: 'Bihar Social Security Pension',
      region: 'Bihar, India',
      description: 'Prepare an old-age social security pension application draft.',
      availability: 'pending',
    },
  },
  {
    templateId: 'us-massachusetts-snap',
    country: 'United States - Massachusetts',
    authority: 'Massachusetts Department of Transitional Assistance',
    inputLanguages: ['en-US'],
    documentLanguage: 'en-US',
    fields: [],
    pdfMappings: [],
    source: {
      name: 'SNAP Benefits Application for Seniors',
      url: 'https://www.mass.gov/files/documents/2026/08/28/snap_app_seniors_english_7.2026-complete.pdf',
      localFilename: 'snap_app_seniors_english_7.2026-complete.pdf',
    },
    display: {
      applicationName: 'Massachusetts SNAP for Seniors',
      region: 'Massachusetts, USA',
      description: 'Prepare a focused initial draft for selected parts of the senior SNAP application.',
      availability: 'pending',
    },
  },
]

export const formTemplateRegistry = placeholders.map((template) => formTemplateSchema.parse(template))

export async function loadDetailedTemplate(templateId: string): Promise<CompleteTemplate | null> {
  if (templateId === 'in-telangana-income-certificate') {
    const { telanganaIncomeTemplate } = await import('./telangana/income-certificate')
    return telanganaIncomeTemplate
  }
  return null
}

export function validateTemplate(value: unknown): { valid: true; template: FormTemplate } | { valid: false; error: z.ZodError } {
  const result = formTemplateSchema.safeParse(value)
  return result.success ? { valid: true, template: result.data } : { valid: false, error: result.error }
}
