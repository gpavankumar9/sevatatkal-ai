import type * as Tesseract from 'tesseract.js'
import { describe, expect, it, vi } from 'vitest'
import { BrowserOcrProvider, OcrProviderFailure } from '../../src/ocr/browser-ocr-provider'
import type { ImagePreparationDiagnostics, OcrLanguage } from '../../src/ocr/ocr-types'

const diagnostics: ImagePreparationDiagnostics = {
  sourceWidth: 100,
  sourceHeight: 100,
  croppedWidth: 100,
  croppedHeight: 100,
  outputWidth: 100,
  outputHeight: 100,
  rotationDegrees: 0,
  crop: { left: 0, top: 0, width: 100, height: 100 },
  preprocessing: 'none',
  upscaleFactor: 1,
  sharpnessScore: 0,
  qualityWarnings: [],
}

function fakeWorker(recognize: () => Promise<unknown> = async () => ({
  data: { text: 'FICTIONAL SAMPLE', confidence: 90, blocks: [] },
})) {
  const terminate = vi.fn(async () => undefined)
  const setParameters = vi.fn(async () => ({ jobId: 'test', data: {} }))
  const worker = { recognize, terminate, setParameters } as unknown as Tesseract.Worker
  return { worker, terminate, setParameters }
}

describe('browser OCR provider lifecycle', () => {
  it('shares in-flight initialization for the same language set', async () => {
    let resolveWorker: (worker: Tesseract.Worker) => void = () => undefined
    const pending = new Promise<Tesseract.Worker>((resolve) => { resolveWorker = resolve })
    const createWorker = vi.fn(async (_languages: readonly OcrLanguage[]) => await pending)
    const provider = new BrowserOcrProvider(createWorker)
    const first = provider.initialize(['eng'])
    const second = provider.initialize(['eng'])
    expect(createWorker).toHaveBeenCalledTimes(1)
    const worker = fakeWorker()
    resolveWorker(worker.worker)
    await expect(first).resolves.toBeGreaterThanOrEqual(0)
    await expect(second).resolves.toBeGreaterThanOrEqual(0)
    await provider.dispose()
    expect(worker.terminate).toHaveBeenCalledTimes(1)
  })

  it('terminates a worker that resolves after cancellation and ignores its result', async () => {
    let resolveWorker: (worker: Tesseract.Worker) => void = () => undefined
    const pending = new Promise<Tesseract.Worker>((resolve) => { resolveWorker = resolve })
    const provider = new BrowserOcrProvider(async () => await pending)
    const initialization = provider.initialize(['eng'])
    const cancellation = provider.cancel()
    const worker = fakeWorker()
    resolveWorker(worker.worker)
    await expect(initialization).rejects.toMatchObject({ category: 'cancelled' })
    await cancellation
    expect(worker.terminate).toHaveBeenCalledTimes(1)
  })

  it('rejects stale recognition after cancellation and classifies engine errors', async () => {
    let resolveRecognition: (result: unknown) => void = () => undefined
    let recognitionStarted: () => void = () => undefined
    const started = new Promise<void>((resolve) => { recognitionStarted = resolve })
    const worker = fakeWorker(() => {
      recognitionStarted()
      return new Promise((resolve) => { resolveRecognition = resolve })
    })
    const provider = new BrowserOcrProvider(async () => worker.worker)
    await provider.initialize(['eng'])
    const recognition = provider.recognize({} as HTMLCanvasElement, ['eng'], diagnostics, 0)
    await started
    const cancellation = provider.cancel()
    resolveRecognition({ data: { text: 'stale synthetic text', confidence: 90, blocks: [] } })
    await expect(recognition).rejects.toMatchObject({ category: 'cancelled' })
    await cancellation

    const failedProvider = new BrowserOcrProvider(async () => fakeWorker(async () => { throw new Error('synthetic recognition failure') }).worker)
    await failedProvider.initialize(['eng'])
    await expect(failedProvider.recognize({} as HTMLCanvasElement, ['eng'], diagnostics, 0))
      .rejects.toMatchObject({ category: 'recognition' })
    await failedProvider.dispose()
  })

  it('maps worker initialization failures to a typed provider error', async () => {
    const provider = new BrowserOcrProvider(async () => { throw new Error('synthetic worker failure') })
    await expect(provider.initialize(['eng'])).rejects.toBeInstanceOf(OcrProviderFailure)
    await expect(provider.initialize(['eng'])).rejects.toMatchObject({ category: 'engine-load' })
  })

  it('treats out-of-range engine confidence as unavailable instead of invalidating OCR text', async () => {
    const worker = fakeWorker(async () => ({ data: { text: 'FICTIONAL SAMPLE', confidence: -1, blocks: [] } }))
    const provider = new BrowserOcrProvider(async () => worker.worker)
    await provider.initialize(['eng'])
    await expect(provider.recognize({} as HTMLCanvasElement, ['eng'], diagnostics, 0))
      .resolves.toMatchObject({ status: 'success', engineConfidence: null })
    await provider.dispose()
  })

  it('sets the requested segmentation mode and records the selected model variant', async () => {
    const worker = fakeWorker()
    const provider = new BrowserOcrProvider(async () => worker.worker)
    await provider.initialize(['eng'], undefined, 'standard')
    const result = await provider.recognize(
      {} as HTMLCanvasElement,
      ['eng'],
      diagnostics,
      0,
      undefined,
      'single-line',
      'standard',
    )
    expect(worker.setParameters).toHaveBeenCalledWith({ tessedit_pageseg_mode: '7' })
    expect(result).toMatchObject({ pageSegmentationMode: 'single-line', modelVariant: 'standard' })
    await provider.dispose()
  })

  it('replaces a loaded worker when the selected model variant changes', async () => {
    const first = fakeWorker()
    const second = fakeWorker()
    const modelVariants: string[] = []
    const provider = new BrowserOcrProvider(async (_languages, _onProgress, modelVariant) => {
      modelVariants.push(modelVariant)
      return modelVariants.length === 1 ? first.worker : second.worker
    })
    await provider.initialize(['eng'])
    await provider.initialize(['eng'], undefined, 'standard')
    expect(modelVariants).toEqual(['best-int', 'standard'])
    expect(first.terminate).toHaveBeenCalledTimes(1)
    await expect(provider.recognize({} as HTMLCanvasElement, ['eng'], diagnostics, 0))
      .rejects.toMatchObject({ category: 'engine-load' })
    await expect(provider.recognize(
      {} as HTMLCanvasElement,
      ['eng'],
      diagnostics,
      0,
      undefined,
      'auto',
      'standard',
    )).resolves.toMatchObject({ modelVariant: 'standard' })
    await provider.dispose()
  })
})
