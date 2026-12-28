import { expect, test, type Page } from '@playwright/test'
import {
  documentFixtures,
  getDocumentFixture,
  type EvaluationField,
  type DocumentFixtureId,
} from '../../src/diagnostics/document-fixtures'
import { evaluateFixtureText } from '../../src/diagnostics/ocr-evaluation'
import type { ImagePreprocessing, OcrLanguage, OcrModelVariant, PageSegmentationMode } from '../../src/ocr/ocr-types'
import type { ImageRotation, ImageUpscaleFactor } from '../../src/diagnostics/image-preparation'

interface EvaluationConfiguration {
  fixture: DocumentFixtureId
  languages: OcrLanguage[]
  modelVariant?: OcrModelVariant
  preprocessing?: ImagePreprocessing
  upscaleFactor?: ImageUpscaleFactor
  pageSegmentationMode?: PageSegmentationMode
  rotation?: ImageRotation
  nameRegion?: { left: number; top: number; width: number; height: number }
  expectedFields?: EvaluationField[]
}

function characterSimilarity(reference: string, actual: string): number {
  const expected = Array.from(reference.normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]/gu, ''))
  const observed = Array.from(actual.normalize('NFKC').toLocaleLowerCase().replace(/[\p{P}\p{Z}\s]/gu, ''))
  const previous = Array.from({ length: observed.length + 1 }, (_, index) => index)
  for (let row = 1; row <= expected.length; row++) {
    let diagonal = previous[0]
    previous[0] = row
    for (let column = 1; column <= observed.length; column++) {
      const above = previous[column]
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (expected[row - 1] === observed[column - 1] ? 0 : 1),
      )
      diagonal = above
    }
  }
  return Math.max(0, 1 - previous[observed.length] / Math.max(expected.length, observed.length, 1))
}

async function setLanguages(page: Page, languages: readonly OcrLanguage[]) {
  const options: { code: OcrLanguage; label: string }[] = [
    { code: 'eng', label: 'English (eng)' },
    { code: 'hin', label: 'Hindi (hin)' },
    { code: 'tel', label: 'Telugu (tel)' },
  ]
  for (const option of options) {
    const checkbox = page.getByRole('checkbox', { name: option.label })
    const shouldBeSelected = languages.includes(option.code)
    if (await checkbox.isChecked() !== shouldBeSelected) {
      if (shouldBeSelected) await checkbox.check()
      else await checkbox.uncheck()
    }
  }
}

async function loadFixture(page: Page, fixtureId: DocumentFixtureId) {
  const fixture = getDocumentFixture(fixtureId)
  const buttonName = fixture.evaluationOnly ? 'Load evaluation sample' : 'Load sample'
  const row = page.locator('.fixture-list li').filter({ hasText: fixture.title })
  await row.getByRole('button', { name: buttonName }).click()
  await expect(page.getByRole('img', { name: 'Selected fictional document image preview' })).toBeVisible({ timeout: 30_000 })
}

async function recognize(page: Page, configuration: EvaluationConfiguration) {
  const fixture = getDocumentFixture(configuration.fixture)
  await setLanguages(page, configuration.languages)
  await page.getByLabel('OCR model variant').selectOption(configuration.modelVariant ?? 'best-int')
  await page.getByLabel('Image preprocessing').selectOption(configuration.preprocessing ?? 'none')
  await page.getByLabel('Image upscale factor').selectOption(String(configuration.upscaleFactor ?? 1))
  await page.getByLabel('Page segmentation mode').selectOption(configuration.pageSegmentationMode ?? 'auto')
  const rotation = configuration.rotation ?? fixture.recommendedRotation ?? (fixture.sourceRotation === 90 ? 270 : 0)
  await page.getByLabel('OCR rotation').selectOption(String(rotation))
  if (configuration.nameRegion) {
    for (const key of ['left', 'top', 'width', 'height'] as const) {
      await page.getByLabel(`Crop ${key} (%)`).fill(String(configuration.nameRegion[key]))
    }
  }
  await page.getByRole('button', { name: 'Extract text', exact: true }).click()
  await expect(page.locator('.ocr-result-metrics')).toBeVisible({ timeout: 240_000 })
  const rawText = await page.getByLabel('Tesseract extracted text (editable)').inputValue()
  const metrics = await page.locator('.ocr-result-metrics').innerText()
  const confidence = Number(metrics.match(/Engine-reported confidence\s+([\d.]+)/)?.[1])
  const modelLoadingMs = Number(metrics.match(/Model loading time\s+([\d.]+) ms/)?.[1])
  const recognitionMs = Number(metrics.match(/OCR processing time\s+([\d.]+) ms/)?.[1])
  const groundTruth = { ...fixture.groundTruth }
  if (configuration.expectedFields) {
    for (const field of Object.keys(groundTruth) as EvaluationField[]) {
      if (!configuration.expectedFields.includes(field)) delete groundTruth[field]
    }
  }
  const fields = evaluateFixtureText(
    { id: fixture.id, groundTruth },
    rawText,
    Number.isFinite(confidence) ? confidence : null,
  )
  const reference = fixture.lines.map((line) => line.text).join('\n')
  return {
    ...configuration,
    modelVariant: configuration.modelVariant ?? 'best-int',
    preprocessing: configuration.preprocessing ?? 'none',
    upscaleFactor: configuration.upscaleFactor ?? 1,
    pageSegmentationMode: configuration.pageSegmentationMode ?? 'auto',
    rotation,
    rawText,
    characterSimilarity: characterSimilarity(reference, rawText),
    fieldExactMatchAccuracy: fields.fieldExactMatchAccuracy,
    fieldExtractionCoverage: fields.fieldExtractionCoverage,
    incorrectHighConfidenceFieldCount: fields.incorrectHighConfidenceFieldCount,
    fields,
    modelLoadingMs,
    recognitionMs,
  }
}

test('real OCR evaluation compares fixture, language, preprocessing, segmentation, and local model variants', async ({ page }, testInfo) => {
  test.setTimeout(900_000)
  await page.goto('/dev/document-intelligence')
  const runs: Awaited<ReturnType<typeof recognize>>[] = []
  const baselineRuns: Awaited<ReturnType<typeof recognize>>[] = []

  for (const fixture of documentFixtures) {
    await loadFixture(page, fixture.id)
    const baseline = await recognize(page, {
      fixture: fixture.id,
      languages: [...fixture.languages],
    })
    runs.push(baseline)
    baselineRuns.push(baseline)
  }

  const languageRuns: EvaluationConfiguration[] = [
    { fixture: 'hindi-card', languages: ['eng'] },
    { fixture: 'hindi-card', languages: ['hin'] },
    { fixture: 'telugu-card', languages: ['eng'] },
    { fixture: 'telugu-card', languages: ['tel'] },
  ]
  for (const configuration of languageRuns) {
    await loadFixture(page, configuration.fixture)
    runs.push(await recognize(page, configuration))
  }

  const preprocessingRuns: EvaluationConfiguration[] = []
  for (const preprocessing of ['grayscale', 'contrast', 'adaptive-threshold'] as const) {
    preprocessingRuns.push(
      { fixture: 'english-card', languages: ['eng'], preprocessing },
      { fixture: 'hindi-card', languages: ['eng', 'hin'], preprocessing },
      { fixture: 'telugu-card', languages: ['eng', 'tel'], preprocessing },
      { fixture: 'holdout-compact', languages: ['eng'], preprocessing },
    )
  }
  for (const configuration of preprocessingRuns) {
    await loadFixture(page, configuration.fixture)
    runs.push(await recognize(page, configuration))
  }

  for (const upscaleFactor of [1.5, 2] as const) {
    await loadFixture(page, 'holdout-compact')
    runs.push(await recognize(page, { fixture: 'holdout-compact', languages: ['eng'], upscaleFactor }))
  }

  for (const rotation of [0, 90, 180, 270] as const) {
    await loadFixture(page, 'holdout-telugu-rotated')
    runs.push(await recognize(page, {
      fixture: 'holdout-telugu-rotated',
      languages: ['eng', 'tel'],
      rotation,
    }))
  }

  const segmentationRuns: EvaluationConfiguration[] = [
    { fixture: 'english-card', languages: ['eng'], pageSegmentationMode: 'single-block' },
    { fixture: 'english-card', languages: ['eng'], pageSegmentationMode: 'sparse-text' },
    { fixture: 'hindi-card', languages: ['eng', 'hin'], pageSegmentationMode: 'single-block' },
    { fixture: 'hindi-card', languages: ['eng', 'hin'], pageSegmentationMode: 'sparse-text' },
    { fixture: 'telugu-card', languages: ['eng', 'tel'], pageSegmentationMode: 'single-block' },
    { fixture: 'telugu-card', languages: ['eng', 'tel'], pageSegmentationMode: 'sparse-text' },
    {
      fixture: 'holdout-compact',
      languages: ['eng'],
      pageSegmentationMode: 'single-line',
      nameRegion: getDocumentFixture('holdout-compact').nameRegion,
      expectedFields: ['name'],
    },
    ...(['english-card', 'hindi-card', 'telugu-card'] as const).map((fixture) => ({
      fixture,
      languages: [...getDocumentFixture(fixture).languages],
      pageSegmentationMode: 'single-line' as const,
      nameRegion: getDocumentFixture(fixture).nameRegion,
      expectedFields: ['name'],
    })),
  ]
  for (const configuration of segmentationRuns) {
    await loadFixture(page, configuration.fixture)
    runs.push(await recognize(page, configuration))
  }

  for (const fixture of ['english-card', 'hindi-card', 'telugu-card'] as const) {
    const item = getDocumentFixture(fixture)
    await loadFixture(page, fixture)
    runs.push(await recognize(page, {
      fixture,
      languages: [...item.languages],
      modelVariant: 'standard',
    }))
  }

  await testInfo.attach('actual-ocr-evaluation.json', {
    body: JSON.stringify(runs, null, 2),
    contentType: 'application/json',
  })
  console.info(`Raw OCR output by fixture: ${JSON.stringify(baselineRuns.map((run) => ({
    fixture: run.fixture,
    rawText: run.rawText,
    fieldEvaluation: run.fields,
  })))}`)
  console.info(`Raw cropped single-line OCR output: ${JSON.stringify(runs.filter((run) => run.pageSegmentationMode === 'single-line').map((run) => ({
    fixture: run.fixture,
    rotation: run.rotation,
    rawText: run.rawText,
    fieldEvaluation: run.fields,
  })))}`)
  console.info(`Actual OCR evaluation summary: ${JSON.stringify(runs.map((run) => ({
    fixture: run.fixture,
    languages: run.languages,
    modelVariant: run.modelVariant,
    preprocessing: run.preprocessing,
    upscaleFactor: run.upscaleFactor,
    pageSegmentationMode: run.pageSegmentationMode,
    characterSimilarityPercent: Math.round(run.characterSimilarity * 1000) / 10,
    fieldAccuracyPercent: Math.round(run.fieldExactMatchAccuracy * 1000) / 10,
    fieldCoveragePercent: Math.round(run.fieldExtractionCoverage * 1000) / 10,
    wrongHighConfidenceFields: run.incorrectHighConfidenceFieldCount,
    modelLoadingMs: run.modelLoadingMs,
    recognitionMs: run.recognitionMs,
  })))}`)
})

test('recommended correction recovers the rotated Telugu holdout fields with real OCR', async ({ page }, testInfo) => {
  test.setTimeout(180_000)
  await page.goto('/dev/document-intelligence')
  const fixture = getDocumentFixture('holdout-telugu-rotated')
  await loadFixture(page, fixture.id)
  expect(await page.getByLabel('OCR rotation').inputValue()).toBe(String(fixture.recommendedRotation))
  const result = await recognize(page, { fixture: fixture.id, languages: [...fixture.languages] })
  expect(result.characterSimilarity).toBeGreaterThanOrEqual(0.95)
  expect(result.fieldExactMatchAccuracy).toBe(1)
  expect(result.fieldExtractionCoverage).toBe(1)
  expect(result.incorrectHighConfidenceFieldCount).toBe(0)
  await testInfo.attach('rotated-telugu-holdout-result.json', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  })
  console.info(`Recommended Telugu holdout correction: ${JSON.stringify({
    rotation: result.rotation,
    rawText: result.rawText,
    characterSimilarityPercent: Math.round(result.characterSimilarity * 1000) / 10,
    fields: result.fields,
    modelLoadingMs: result.modelLoadingMs,
    recognitionMs: result.recognitionMs,
  })}`)
})

test('cropped field regions evaluate only the requested name field with real OCR', async ({ page }, testInfo) => {
  test.setTimeout(240_000)
  await page.goto('/dev/document-intelligence')
  const runs: Awaited<ReturnType<typeof recognize>>[] = []
  for (const fixtureId of ['holdout-compact', 'english-card', 'hindi-card', 'telugu-card'] as const) {
    const fixture = getDocumentFixture(fixtureId)
    if (!fixture.nameRegion) throw new Error(`Missing fictional name region for ${fixtureId}.`)
    await loadFixture(page, fixtureId)
    runs.push(await recognize(page, {
      fixture: fixtureId,
      languages: [...fixture.languages],
      pageSegmentationMode: 'single-line',
      nameRegion: fixture.nameRegion,
      expectedFields: ['name'],
    }))
  }
  expect(runs.every((run) => run.fields.fieldCount === 1)).toBe(true)
  await testInfo.attach('single-line-name-region-results.json', {
    body: JSON.stringify(runs, null, 2),
    contentType: 'application/json',
  })
  console.info(`Single-line field-region comparison: ${JSON.stringify(runs.map((run) => ({
    fixture: run.fixture,
    rawText: run.rawText,
    exactFields: `${run.fields.exactMatches}/${run.fields.fieldCount}`,
    coverage: `${run.fields.extractedFieldCount}/${run.fields.fieldCount}`,
    modelLoadingMs: run.modelLoadingMs,
    recognitionMs: run.recognitionMs,
  })))}`)
})
