import type * as Tesseract from 'tesseract.js'
import type { ImagePreparationDiagnostics, OcrLanguage, OcrModelVariant, OcrProgress, OcrResult, PageSegmentationMode } from './ocr-types'
import { ocrResultSchema } from './ocr-types'

type TesseractWorker = Tesseract.Worker
type WorkerFactory = (
  languages: readonly OcrLanguage[],
  onProgress: (progress: OcrProgress) => void,
  modelVariant: OcrModelVariant,
) => Promise<TesseractWorker>

export class OcrProviderFailure extends Error {
  readonly category: 'unsupported-browser' | 'engine-load' | 'model-load' | 'recognition' | 'invalid-result' | 'cancelled'

  constructor(category: 'unsupported-browser' | 'engine-load' | 'model-load' | 'recognition' | 'invalid-result' | 'cancelled') {
    super(category)
    this.name = 'OcrProviderFailure'
    this.category = category
  }
}

function publicAsset(path: string): string {
  return new URL(`${import.meta.env.BASE_URL}ocr/${path}`, window.location.href).href
}

function validEngineConfidence(value: number): number | null {
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null
}

async function createLocalWorker(
  languages: readonly OcrLanguage[],
  onProgress: (progress: OcrProgress) => void,
  modelVariant: OcrModelVariant,
): Promise<TesseractWorker> {
  if (typeof Worker === 'undefined' || typeof WebAssembly === 'undefined') {
    throw new OcrProviderFailure('unsupported-browser')
  }
  const { createWorker, OEM } = await import('tesseract.js')
  return createWorker([...languages], OEM.LSTM_ONLY, {
    workerPath: publicAsset('worker.min.js'),
    corePath: publicAsset('core'),
    langPath: publicAsset(modelVariant === 'best-int' ? 'lang' : 'lang-standard'),
    gzip: true,
    cacheMethod: 'none',
    workerBlobURL: false,
    logger: (event) => {
      const status = event.status.toLowerCase()
      const stage = status.includes('recogniz') ? 'recognition'
        : status.includes('language') ? 'language-model'
          : 'engine'
      onProgress({
        stage,
        progress: Number.isFinite(event.progress) ? Math.min(1, Math.max(0, event.progress)) : 0,
        message: stage === 'recognition' ? 'Recognizing image text'
          : stage === 'language-model' ? 'Loading selected language models'
            : 'Loading OCR engine',
      })
    },
  })
}

export class BrowserOcrProvider {
  private worker: TesseractWorker | null = null
  private pendingWorker: Promise<TesseractWorker> | null = null
  private initializing: Promise<number> | null = null
  private initializingLanguageKey = ''
  private loadedLanguageKey = ''
  private generation = 0
  private disposed = false
  private readonly workerFactory: WorkerFactory

  constructor(workerFactory: WorkerFactory = createLocalWorker) {
    this.workerFactory = workerFactory
  }

  initialize(
    languages: readonly OcrLanguage[],
    onProgress: (progress: OcrProgress) => void = () => undefined,
    modelVariant: OcrModelVariant = 'best-int',
  ): Promise<number> {
    if (this.disposed) return Promise.reject(new OcrProviderFailure('cancelled'))
    if (!languages.length || new Set(languages).size !== languages.length) {
      return Promise.reject(new OcrProviderFailure('model-load'))
    }
    const key = `${modelVariant}:${[...languages].sort().join('+')}`
    if (this.worker && this.loadedLanguageKey === key) return Promise.resolve(0)
    if (this.initializing && this.initializingLanguageKey === key) return this.initializing

    return this.replaceWorker(languages, key, onProgress, modelVariant)
  }

  private async replaceWorker(
    languages: readonly OcrLanguage[],
    key: string,
    onProgress: (progress: OcrProgress) => void,
    modelVariant: OcrModelVariant,
  ): Promise<number> {
    if (this.worker || this.pendingWorker) await this.cancel()
    const generation = ++this.generation
    const startedAt = performance.now()
    let stage: OcrProgress['stage'] = 'engine'
    const pending = this.workerFactory(languages, (progress) => {
      if (this.generation !== generation) return
      stage = progress.stage
      onProgress(progress)
    }, modelVariant)
    this.pendingWorker = pending
    this.initializingLanguageKey = key
    const initialization = pending.then((worker) => {
      if (this.generation !== generation) throw new OcrProviderFailure('cancelled')
      this.worker = worker
      this.loadedLanguageKey = key
      return Math.max(0, performance.now() - startedAt)
    }).catch((error: unknown) => {
      if (error instanceof OcrProviderFailure) throw error
      throw new OcrProviderFailure(stage === 'language-model' ? 'model-load' : 'engine-load')
    }).finally(() => {
      if (this.pendingWorker === pending) this.pendingWorker = null
      if (this.initializing === initialization) {
        this.initializing = null
        this.initializingLanguageKey = ''
      }
    })
    this.initializing = initialization
    return initialization
  }

  async recognize(
    image: HTMLCanvasElement,
    languages: readonly OcrLanguage[],
    imagePreparationDiagnostics: ImagePreparationDiagnostics,
    modelLoadingDurationMs: number,
    onProgress: (progress: OcrProgress) => void = () => undefined,
    pageSegmentationMode: PageSegmentationMode = 'auto',
    modelVariant: OcrModelVariant = 'best-int',
  ): Promise<OcrResult> {
    const worker = this.worker
    if (!worker || this.loadedLanguageKey !== `${modelVariant}:${[...languages].sort().join('+')}`) {
      throw new OcrProviderFailure('engine-load')
    }
    const generation = this.generation
    const startedAt = performance.now()
    let data: Awaited<ReturnType<TesseractWorker['recognize']>>['data']
    try {
      const segmentationModes: Record<PageSegmentationMode, string> = {
        auto: '3',
        'single-block': '6',
        'single-line': '7',
        'sparse-text': '11',
      }
      await worker.setParameters({ tessedit_pageseg_mode: segmentationModes[pageSegmentationMode] as Tesseract.PSM })
      const recognition = await worker.recognize(image, {}, { text: true, blocks: true })
      data = recognition.data
      if (generation !== this.generation) throw new OcrProviderFailure('cancelled')
      onProgress({ stage: 'recognition', progress: 1, message: 'Recognition finished' })
    } catch (error) {
      if (generation !== this.generation || (error instanceof OcrProviderFailure && error.category === 'cancelled')) {
        throw new OcrProviderFailure('cancelled')
      }
      throw new OcrProviderFailure('recognition')
    }

    try {
      const textBounds = (data.blocks ?? []).flatMap((block) =>
        block.paragraphs.flatMap((paragraph) => paragraph.lines.flatMap((line) => line.words.map((word) => ({
          text: word.text,
          x: word.bbox.x0,
          y: word.bbox.y0,
          width: Math.max(0, word.bbox.x1 - word.bbox.x0),
          height: Math.max(0, word.bbox.y1 - word.bbox.y0),
          confidence: validEngineConfidence(word.confidence),
        })))))
      const rawConfidence = data.confidence
      const result = ocrResultSchema.parse({
        status: data.text.trim() ? 'success' : 'no-text',
        errorCategory: null,
        selectedLanguages: [...languages],
        modelVariant,
        pageSegmentationMode,
        extractedText: data.text,
        engineConfidence: validEngineConfidence(rawConfidence),
        modelLoadingDurationMs,
        processingDurationMs: Math.max(0, performance.now() - startedAt),
        imagePreparationDiagnostics,
        textBounds,
      })
      return result
    } catch (error) {
      if (generation !== this.generation || (error instanceof OcrProviderFailure && error.category === 'cancelled')) {
        throw new OcrProviderFailure('cancelled')
      }
      if (error instanceof OcrProviderFailure) throw error
      throw new OcrProviderFailure('invalid-result')
    }
  }

  async cancel(): Promise<void> {
    this.generation++
    const worker = this.worker
    const pendingWorker = this.pendingWorker
    const initializing = this.initializing
    this.worker = null
    this.pendingWorker = null
    this.initializing = null
    this.initializingLanguageKey = ''
    this.loadedLanguageKey = ''
    if (worker) await worker.terminate()
    if (pendingWorker) {
      const resolved = await pendingWorker.catch(() => null)
      if (resolved) await resolved.terminate()
    }
    if (initializing) await initializing.catch(() => undefined)
  }

  async dispose(): Promise<void> {
    if (this.disposed) return
    this.disposed = true
    await this.cancel()
  }
}
