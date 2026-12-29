import { z } from 'zod'
import type { InterfaceLanguage } from '../i18n'

export const ocrLanguageSchema = z.enum(['eng', 'hin', 'tel'])
export type OcrLanguage = z.infer<typeof ocrLanguageSchema>

export function defaultOcrLanguagesForInterface(language: InterfaceLanguage): OcrLanguage[] {
  if (language === 'te-IN') return ['eng', 'tel']
  if (language === 'hi-IN') return ['eng', 'hin']
  return ['eng']
}

export const imagePreprocessingSchema = z.enum(['none', 'grayscale', 'contrast', 'adaptive-threshold'])
export type ImagePreprocessing = z.infer<typeof imagePreprocessingSchema>

export const pageSegmentationModeSchema = z.enum(['auto', 'single-block', 'single-line', 'sparse-text'])
export type PageSegmentationMode = z.infer<typeof pageSegmentationModeSchema>

export const ocrModelVariantSchema = z.enum(['best-int', 'standard'])
export type OcrModelVariant = z.infer<typeof ocrModelVariantSchema>

export const ocrErrorCategorySchema = z.enum([
  'unsupported-file',
  'file-too-large',
  'decode-failed',
  'pixel-limit',
  'invalid-crop',
  'unsupported-browser',
  'engine-load',
  'model-load',
  'recognition',
  'invalid-result',
  'cancelled',
])
export type OcrErrorCategory = z.infer<typeof ocrErrorCategorySchema>

export const imagePreparationDiagnosticsSchema = z.object({
  sourceWidth: z.number().int().positive(),
  sourceHeight: z.number().int().positive(),
  croppedWidth: z.number().int().positive(),
  croppedHeight: z.number().int().positive(),
  outputWidth: z.number().int().positive(),
  outputHeight: z.number().int().positive(),
  rotationDegrees: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]),
  crop: z.object({
    left: z.number().min(0).max(100),
    top: z.number().min(0).max(100),
    width: z.number().positive().max(100),
    height: z.number().positive().max(100),
  }),
  preprocessing: imagePreprocessingSchema,
  upscaleFactor: z.union([z.literal(1), z.literal(1.5), z.literal(2)]),
  sharpnessScore: z.number().nonnegative(),
  qualityWarnings: z.array(z.string()),
})
export type ImagePreparationDiagnostics = z.infer<typeof imagePreparationDiagnosticsSchema>

export const ocrTextBoundSchema = z.object({
  text: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number().nonnegative(),
  height: z.number().nonnegative(),
  confidence: z.number().min(0).max(100).nullable(),
})

const ocrResultFields = {
  selectedLanguages: z.array(ocrLanguageSchema).min(1),
  modelVariant: ocrModelVariantSchema,
  pageSegmentationMode: pageSegmentationModeSchema,
  extractedText: z.string(),
  engineConfidence: z.number().min(0).max(100).nullable(),
  modelLoadingDurationMs: z.number().nonnegative(),
  processingDurationMs: z.number().nonnegative(),
  imagePreparationDiagnostics: imagePreparationDiagnosticsSchema.nullable(),
  textBounds: z.array(ocrTextBoundSchema).nullable(),
}

export const ocrResultSchema = z.discriminatedUnion('status', [
  z.object({
    ...ocrResultFields,
    status: z.enum(['success', 'no-text']),
    errorCategory: z.null(),
  }),
  z.object({
    ...ocrResultFields,
    status: z.enum(['error', 'cancelled']),
    errorCategory: ocrErrorCategorySchema,
  }),
])
export type OcrResult = z.infer<typeof ocrResultSchema>

export interface OcrProgress {
  stage: 'engine' | 'language-model' | 'recognition'
  progress: number
  message: string
}

export function createOcrFailureResult(
  status: 'error' | 'cancelled',
  errorCategory: OcrErrorCategory,
  selectedLanguages: readonly OcrLanguage[],
  modelLoadingDurationMs: number,
  imagePreparationDiagnostics: ImagePreparationDiagnostics | null,
  pageSegmentationMode: PageSegmentationMode = 'auto',
  modelVariant: OcrModelVariant = 'best-int',
): OcrResult {
  return ocrResultSchema.parse({
    status,
    errorCategory,
    selectedLanguages: [...selectedLanguages],
    modelVariant,
    pageSegmentationMode,
    extractedText: '',
    engineConfidence: null,
    modelLoadingDurationMs,
    processingDurationMs: 0,
    imagePreparationDiagnostics,
    textBounds: null,
  })
}
