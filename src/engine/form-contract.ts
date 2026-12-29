import { z } from 'zod'

const language = z.enum(['en-US', 'te-IN', 'hi-IN'])
const translation = z.object({ 'en-US': z.string().min(1), 'te-IN': z.string().min(1) })
const page = z.object({ width: z.number().positive(), height: z.number().positive(), rotation: z.number().int() })
const box = z.object({ pageIndex: z.number().int().nonnegative(), x: z.number().nonnegative(), y: z.number().nonnegative(), width: z.number().positive(), height: z.number().positive(), fontSize: z.number().positive() })
const textBox = box.extend({ alignment: z.enum(['left', 'center', 'right']) })
const incomeCategoryFieldIds = z.object({
  landAndBuildings: z.string().min(1),
  business: z.string().min(1),
  combinedSalary: z.string().min(1),
  dailyWages: z.string().min(1),
  other: z.string().min(1),
})
const mapping = z.discriminatedUnion('kind', [
  textBox.extend({ kind: z.literal('coordinate'), format: z.enum(['text', 'checkbox']).optional(), status: z.enum(['pending', 'verified']) }),
  z.object({ kind: z.literal('coordinate-multiline'), segments: z.array(textBox).min(2), status: z.enum(['pending', 'verified']) }),
  z.object({ kind: z.literal('coordinate-choice'), options: z.array(box.extend({ value: z.string().min(1) })).min(1), status: z.enum(['pending', 'verified']) }),
  z.object({ kind: z.literal('acroform'), name: z.string().min(1), fontSize: z.number().positive().optional(), status: z.enum(['pending', 'verified']) }),
])

export const completeTemplateSchema = z.object({
  templateId: z.string().min(1),
  version: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  country: z.string().min(1),
  region: z.string().min(1),
  dateFormat: z.enum(['DMY', 'MDY']),
  authority: z.string().min(1),
  sourceUrl: z.url(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  documentLanguage: language,
  interactionLanguages: z.array(language).min(1),
  availability: z.enum(['pending', 'available']),
  pages: z.array(page).min(1),
  acroFormFieldCount: z.number().int().nonnegative().optional(),
  incomeReconciliation: z.object({
    categoryFieldIds: incomeCategoryFieldIds,
    declaredFieldId: z.string().min(1),
    calculatedTotalFieldId: z.string().min(1),
  }).optional(),
  incomeWordsConsistency: z.object({
    amountFieldId: z.string().min(1),
    wordsFieldId: z.string().min(1),
    languages: z.array(language).min(1),
  }).optional(),
  dateAgeConsistency: z.object({
    dateOfBirthFieldId: z.string().min(1),
    ageFieldId: z.string().min(1),
    mode: z.enum(['derive', 'validate']),
  }).optional(),
  fields: z.array(z.object({
    id: z.string().min(1),
    documentField: z.enum(['name', 'dateOfBirth', 'gender', 'houseNumber', 'district', 'pinCode']).optional(),
    originalLabel: z.string().min(1),
    label: translation,
    question: translation,
    help: translation,
    type: z.enum(['text', 'number', 'currency', 'date', 'boolean', 'single-choice', 'multiple-choice', 'address', 'phone', 'email', 'calculated']),
    dateKind: z.literal('date-of-birth').optional(),
    validation: z.object({ min: z.number().optional(), max: z.number().optional() }).optional(),
    choices: z.array(z.string().min(1)).min(1).optional(),
    choiceLabels: z.partialRecord(language, z.record(z.string(), z.string().min(1))).optional(),
    required: z.enum(['required', 'optional', 'unknown']),
    classification: z.enum(['applicant', 'calculated', 'conditional', 'declaration', 'signature', 'official', 'outside-mvp']),
    dependencies: z.array(z.string()),
    conditions: z.array(z.object({
      fieldId: z.string().min(1),
      operator: z.enum(['equals', 'not-equals', 'present', 'positive']),
      value: z.string().min(1).optional(),
    })).optional(),
    conversation: z.object({
      questionId: z.string().min(1),
      skippable: z.enum(['yes', 'no', 'unknown']),
      clarification: translation,
      audio: z.partialRecord(language, z.string().min(1)).optional(),
    }).optional(),
    order: z.number().int().nonnegative(),
    outputLanguage: language.nullable(),
    conversionReview: z.boolean(),
    mapping: mapping.nullable(),
  })),
}).superRefine((template, ctx) => {
  const ids = new Set<string>()
  const acroNames = new Set<string>()
  const questionIds = new Set<string>()
  for (const [index, field] of template.fields.entries()) {
    const issue = (message: string) => ctx.addIssue({ code: 'custom', message, path: ['fields', index] })
    if (ids.has(field.id)) issue('Duplicate field ID')
    ids.add(field.id)
    if (field.conversation) {
      if (questionIds.has(field.conversation.questionId)) issue('Duplicate question ID')
      questionIds.add(field.conversation.questionId)
    }
    for (const condition of field.conditions ?? []) {
      if ((condition.operator === 'present' || condition.operator === 'positive') === (condition.value !== undefined)) issue('Invalid conditional value')
    }
    if (field.mapping && !['applicant', 'conditional'].includes(field.classification)
      && !(field.classification === 'calculated' && field.type === 'calculated')) {
      issue('Protected field cannot be mapped')
    }
    if (field.dateKind && field.type !== 'date') issue('Date-of-birth semantics require a date field')
    if (field.mapping?.kind === 'acroform') {
      if (acroNames.has(field.mapping.name)) issue('Duplicate AcroForm mapping')
      acroNames.add(field.mapping.name)
      if (field.mapping.status === 'verified' && !['boolean', 'single-choice'].includes(field.type) && !field.mapping.fontSize) issue('Verified text field requires a font size')
      if (field.type === 'single-choice' && !field.choices) issue('Choice mapping requires configured choices')
    }
    const boxes = field.mapping?.kind === 'coordinate'
      ? [field.mapping]
      : field.mapping?.kind === 'coordinate-multiline'
        ? field.mapping.segments
        : field.mapping?.kind === 'coordinate-choice' ? field.mapping.options : []
    for (const m of boxes) {
      const target = template.pages[m.pageIndex]
      if (!target) issue('Invalid page index')
      else if (m.x + m.width > target.width || m.y + m.height > target.height) issue('Mapping outside page')
    }
    if (field.mapping?.kind === 'coordinate' && (field.mapping.format === 'checkbox') !== (field.type === 'boolean')) issue('Checkbox mappings require boolean fields')
    if (field.mapping?.kind === 'coordinate-multiline') {
      const { segments } = field.mapping
      if (segments.some((segment) => segment.pageIndex !== segments[0]?.pageIndex)) issue('Multiline coordinate segments must be on the same page')
      for (let first = 0; first < segments.length; first += 1) {
        for (let second = first + 1; second < segments.length; second += 1) {
          const a = segments[first]
          const b = segments[second]
          if (a && b && a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y) {
            issue('Multiline coordinate segments must not overlap')
          }
        }
      }
    }
    if (field.mapping?.kind === 'coordinate-choice') {
      const values = field.mapping.options.map((option) => option.value)
      const choices = field.choices
      if (field.type !== 'single-choice' || !choices || values.length !== choices.length || new Set(values).size !== values.length || values.some((value) => !choices.includes(value))) issue('Choice mapping must cover each configured option exactly once')
    }
    if (template.availability === 'available' && ['applicant', 'conditional'].includes(field.classification) && field.mapping?.status !== 'verified') issue('An available applicant field requires a verified mapping')
    if (template.availability === 'available' && ['applicant', 'conditional'].includes(field.classification) && field.required === 'unknown') issue('An available applicant field requires a known required status')
    if (field.validation?.min !== undefined && field.validation?.max !== undefined && field.validation.min > field.validation.max) issue('Invalid numeric range')
    if (field.validation && !['number', 'currency'].includes(field.type)) issue('Numeric validation requires a numeric field')
    if (field.choices && !['single-choice', 'multiple-choice'].includes(field.type)) issue('Choices require a choice field')
    if (field.choices && new Set(field.choices).size !== field.choices.length) issue('Duplicate choice')
  }
  const fields = new Map(template.fields.map((field) => [field.id, field]))
  const visiting = new Set<string>()
  const visited = new Set<string>()
  function visit(id: string): void {
    if (visiting.has(id)) { ctx.addIssue({ code: 'custom', message: `Cyclic dependency: ${id}`, path: ['fields'] }); return }
    if (visited.has(id)) return
    visiting.add(id)
    const field = fields.get(id)
    const dependencies = [...(field?.dependencies ?? []), ...(field?.conditions?.map((condition) => condition.fieldId) ?? [])]
    for (const dependency of dependencies) {
      if (!fields.has(dependency)) ctx.addIssue({ code: 'custom', message: `Unknown dependency: ${dependency}`, path: ['fields'] })
      else visit(dependency)
    }
    visiting.delete(id)
    visited.add(id)
  }
  for (const id of ids) visit(id)
  if (template.incomeReconciliation) {
    const config = template.incomeReconciliation
    const categories = Object.values(config.categoryFieldIds)
    if (new Set(categories).size !== categories.length || categories.includes(config.declaredFieldId) || categories.includes(config.calculatedTotalFieldId) || config.declaredFieldId === config.calculatedTotalFieldId) {
      ctx.addIssue({ code: 'custom', message: 'Income reconciliation fields must be distinct', path: ['incomeReconciliation'] })
    }
    if (template.incomeWordsConsistency) {
      const config = template.incomeWordsConsistency
      const amount = fields.get(config.amountFieldId)
      const words = fields.get(config.wordsFieldId)
      if (!amount || amount.type !== 'currency') ctx.addIssue({ code: 'custom', message: 'Income words consistency requires a currency amount field', path: ['incomeWordsConsistency'] })
      if (!words || words.type !== 'text') ctx.addIssue({ code: 'custom', message: 'Income words consistency requires a text words field', path: ['incomeWordsConsistency'] })
      if (config.amountFieldId === config.wordsFieldId) ctx.addIssue({ code: 'custom', message: 'Income amount and words fields must be distinct', path: ['incomeWordsConsistency'] })
    }
    for (const fieldId of [...categories, config.declaredFieldId]) {
      const field = fields.get(fieldId)
      if (!field || field.type !== 'currency') ctx.addIssue({ code: 'custom', message: `Income amount field must be a currency field: ${fieldId}`, path: ['incomeReconciliation'] })
    }
    const totalField = fields.get(config.calculatedTotalFieldId)
    if (!totalField || totalField.type !== 'calculated' || totalField.classification !== 'calculated') {
      ctx.addIssue({ code: 'custom', message: 'Calculated income total must reference a calculated field', path: ['incomeReconciliation'] })
    }
  }
  if (template.dateAgeConsistency) {
    const config = template.dateAgeConsistency
    const birthDate = fields.get(config.dateOfBirthFieldId)
    const age = fields.get(config.ageFieldId)
    if (!birthDate || birthDate.type !== 'date' || birthDate.dateKind !== 'date-of-birth') {
      ctx.addIssue({ code: 'custom', message: 'Date-age consistency requires a date-of-birth field', path: ['dateAgeConsistency'] })
    }
    if (config.mode === 'derive' && (!age || age.type !== 'calculated' || age.classification !== 'calculated')) {
      ctx.addIssue({ code: 'custom', message: 'Derived age must reference a calculated field', path: ['dateAgeConsistency'] })
    }
    if (config.mode === 'validate' && (!age || age.type !== 'number' || age.classification !== 'applicant')) {
      ctx.addIssue({ code: 'custom', message: 'Validated age must reference an applicant number field', path: ['dateAgeConsistency'] })
    }
  }
})

export const completeRegistrySchema = z.array(completeTemplateSchema).superRefine((templates, ctx) => {
  const ids = new Set<string>()
  templates.forEach((template, index) => {
    if (ids.has(template.templateId)) ctx.addIssue({ code: 'custom', message: 'Duplicate template ID', path: [index] })
    ids.add(template.templateId)
  })
})

export type CompleteTemplate = z.infer<typeof completeTemplateSchema>
