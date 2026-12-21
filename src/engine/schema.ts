import { z } from 'zod'

export { completeTemplateSchema, completeRegistrySchema, type CompleteTemplate } from './form-contract'

export const supportedLanguageSchema = z.enum(['en-US', 'te-IN', 'hi-IN'])
export const fieldTypeSchema = z.enum([
  'text', 'number', 'currency', 'date', 'boolean', 'single-choice',
  'multiple-choice', 'address', 'phone', 'email', 'calculated',
])

export const validationRuleSchema = z.object({
  type: z.enum(['required', 'numeric-range', 'string-length', 'date-format', 'allowed-choices', 'conditional', 'cross-field', 'calculated']),
  message: z.string().optional(),
  value: z.unknown().optional(),
})

export const formFieldSchema = z.object({
  id: z.string(),
  type: fieldTypeSchema,
  required: z.boolean(),
  conditional: z.boolean().default(false),
  signature: z.boolean().default(false),
  officialUse: z.boolean().default(false),
  outsideMvp: z.boolean().default(false),
  validation: z.array(validationRuleSchema).default([]),
})

export const pdfFieldMappingSchema = z.object({
  fieldId: z.string(),
  acroFormName: z.string().nullable(),
  pageIndex: z.number().nullable(),
  x: z.number().nullable(),
  y: z.number().nullable(),
  status: z.enum(['verified', 'pending']),
})

export const formTemplateSchema = z.object({
  templateId: z.string(),
  country: z.string(),
  authority: z.string(),
  inputLanguages: z.array(supportedLanguageSchema),
  documentLanguage: supportedLanguageSchema,
  fields: z.array(formFieldSchema),
  pdfMappings: z.array(pdfFieldMappingSchema),
  source: z.object({
    name: z.string(),
    url: z.string().url(),
    localFilename: z.string().nullable(),
  }),
  display: z.object({
    applicationName: z.string(),
    region: z.string(),
    description: z.string(),
    availability: z.enum(['preview', 'pending']),
  }).optional(),
})

export type FormTemplate = z.infer<typeof formTemplateSchema>
