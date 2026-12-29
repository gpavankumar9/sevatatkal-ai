import { describe, expect, it } from 'vitest'
import { createOcrFailureResult, defaultOcrLanguagesForInterface, ocrResultSchema } from '../../src/ocr/ocr-types'

const diagnostics = {
  sourceWidth: 100,
  sourceHeight: 100,
  croppedWidth: 100,
  croppedHeight: 100,
  outputWidth: 100,
  outputHeight: 100,
  rotationDegrees: 0 as const,
  crop: { left: 0, top: 0, width: 100, height: 100 },
  preprocessing: 'none',
  upscaleFactor: 1,
  sharpnessScore: 0,
  qualityWarnings: [],
}

describe('OCR result contract', () => {
  it('defaults OCR languages by conversation language while keeping English enabled', () => {
    expect(defaultOcrLanguagesForInterface('en-US')).toEqual(['eng'])
    expect(defaultOcrLanguagesForInterface('te-IN')).toEqual(['eng', 'tel'])
    expect(defaultOcrLanguagesForInterface('hi-IN')).toEqual(['eng', 'hin'])
  })

  it('accepts successful OCR metrics and nullable bounds', () => {
    expect(ocrResultSchema.parse({
      status: 'success',
      errorCategory: null,
      selectedLanguages: ['eng', 'tel'],
      modelVariant: 'best-int',
      pageSegmentationMode: 'auto',
      extractedText: 'FICTIONAL SAMPLE',
      engineConfidence: 81.5,
      modelLoadingDurationMs: 1200,
      processingDurationMs: 350,
      imagePreparationDiagnostics: diagnostics,
      textBounds: null,
    }).status).toBe('success')
  })

  it('rejects invalid confidence and creates typed failure results', () => {
    expect(ocrResultSchema.safeParse({
      status: 'success',
      errorCategory: null,
      selectedLanguages: ['eng'],
      modelVariant: 'best-int',
      pageSegmentationMode: 'auto',
      extractedText: 'sample',
      engineConfidence: 101,
      modelLoadingDurationMs: 0,
      processingDurationMs: 0,
      imagePreparationDiagnostics: diagnostics,
      textBounds: [],
    }).success).toBe(false)
    expect(createOcrFailureResult('error', 'model-load', ['hin'], 25, null)).toMatchObject({
      status: 'error',
      errorCategory: 'model-load',
      selectedLanguages: ['hin'],
      extractedText: '',
    })
  })
})
