import { useEffect, useRef, useState } from 'react'
import './document-intelligence.css'
import { createDocumentFixture, documentFixtures, type DocumentFixtureId } from './document-fixtures'
import { evaluateFixtureText } from './ocr-evaluation'
import {
  DEFAULT_MAX_DECODED_PIXELS,
  ImageInputFailure,
  prepareImageForOcr,
  validateImageHeader,
  type CropSelection,
  type ImageUpscaleFactor,
  type ImageRotation,
} from './image-preparation'
import { BrowserOcrProvider, OcrProviderFailure } from '../ocr/browser-ocr-provider'
import {
  createOcrFailureResult,
  type OcrErrorCategory,
  type OcrLanguage,
  type OcrProgress,
  type OcrResult,
  type ImagePreprocessing,
  type OcrModelVariant,
  type PageSegmentationMode,
} from '../ocr/ocr-types'

const languageOptions: { code: OcrLanguage; label: string }[] = [
  { code: 'eng', label: 'English' },
  { code: 'hin', label: 'Hindi' },
  { code: 'tel', label: 'Telugu' },
]

const errorMessages: Record<OcrErrorCategory, string> = {
  'unsupported-file': 'Choose a JPEG or PNG image. PDFs and other file types are not supported.',
  'file-too-large': 'This image is over the 10 MB limit. Choose a smaller image.',
  'decode-failed': 'The image could not be decoded. It may be damaged or unsupported.',
  'pixel-limit': 'This image has too many decoded pixels. Resize it and try again.',
  'invalid-crop': 'The crop area is not valid. Adjust its boundaries and retry.',
  'unsupported-browser': 'This browser does not support the local OCR worker or WebAssembly.',
  'engine-load': 'The local OCR engine could not start. Reload the page and try again.',
  'model-load': 'A selected local language model could not load. Check the same-origin OCR assets and retry.',
  recognition: 'OCR could not process this image. Try another crop, rotation or a sharper image.',
  'invalid-result': 'The OCR engine returned an unexpected result. Retry or type the text manually.',
  cancelled: 'OCR was cancelled. No result from that run was kept.',
}

function categoryFromError(error: unknown): OcrErrorCategory {
  if (error instanceof ImageInputFailure) return error.category
  if (error instanceof OcrProviderFailure) return error.category
  return 'recognition'
}

function invalidateOperations(operationRef: { current: number }) {
  operationRef.current++
}

export function DocumentIntelligenceLab() {
  const providerRef = useRef<BrowserOcrProvider | null>(null)
  const operationRef = useRef(0)
  const previewUrlRef = useRef<string | null>(null)
  const uploadInputRef = useRef<HTMLInputElement>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [selectedFixtureId, setSelectedFixtureId] = useState<DocumentFixtureId | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [languages, setLanguages] = useState<OcrLanguage[]>(['eng'])
  const [rotation, setRotation] = useState<ImageRotation>(0)
  const [crop, setCrop] = useState<CropSelection>({ left: 0, top: 0, width: 100, height: 100 })
  const [preprocessing, setPreprocessing] = useState<ImagePreprocessing>('none')
  const [upscaleFactor, setUpscaleFactor] = useState<ImageUpscaleFactor>(1)
  const [pageSegmentationMode, setPageSegmentationMode] = useState<PageSegmentationMode>('auto')
  const [modelVariant, setModelVariant] = useState<OcrModelVariant>('best-int')
  const [busy, setBusy] = useState(false)
  const [stage, setStage] = useState<'idle' | 'preparing' | 'loading-models' | 'recognizing'>('idle')
  const [progress, setProgress] = useState<OcrProgress | null>(null)
  const [modelStatus, setModelStatus] = useState('Models have not been loaded.')
  const [recognitionStatus, setRecognitionStatus] = useState('No OCR has been run.')
  const [status, setStatus] = useState('Use a fictional sample or select a JPEG/PNG image.')
  const [result, setResult] = useState<OcrResult | null>(null)
  const [editedText, setEditedText] = useState('')

  useEffect(() => {
    const activeProvider = new BrowserOcrProvider()
    providerRef.current = activeProvider
    return () => {
      invalidateOperations(operationRef)
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
      if (providerRef.current === activeProvider) providerRef.current = null
      void activeProvider.dispose().catch((error: unknown) => {
        console.error('OCR provider cleanup failed.', error instanceof OcrProviderFailure ? error.category : 'worker-cleanup')
      })
    }
  }, [])

  function setDocument(nextFile: File | null, recommendedRotation: ImageRotation = 0, fixtureId: DocumentFixtureId | null = null) {
    operationRef.current++
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current)
    const nextUrl = nextFile ? URL.createObjectURL(nextFile) : null
    previewUrlRef.current = nextUrl
    setPreviewUrl(nextUrl)
    setFile(nextFile)
    setSelectedFixtureId(fixtureId)
    setRotation(recommendedRotation)
    setCrop({ left: 0, top: 0, width: 100, height: 100 })
    setResult(null)
    setEditedText('')
    setProgress(null)
    setModelStatus('Models have not been loaded.')
    setRecognitionStatus('No OCR has been run.')
    setStatus(nextFile ? 'Image selected. Choose OCR language(s), then extract text.' : 'Document and OCR results cleared.')
  }

  async function acceptFile(selected: File | undefined) {
    if (!selected) return
    setDocument(null)
    const operation = operationRef.current
    setStatus('Checking image format and file size.')
    try {
      const header = new Uint8Array(await selected.slice(0, 8).arrayBuffer())
      validateImageHeader(selected.type, selected.size, header)
      if (operation !== operationRef.current) return
      setDocument(selected)
    } catch (error) {
      if (operation !== operationRef.current) return
      const category = categoryFromError(error)
      setResult(createOcrFailureResult('error', category, languages, 0, null))
      setEditedText('')
      setStatus(errorMessages[category])
    }
  }

  function toggleLanguage(language: OcrLanguage) {
    if (languages.includes(language) && languages.length === 1) {
      setStatus('At least one OCR language must remain selected.')
      return
    }
    setLanguages((current) => current.includes(language)
      ? current.filter((item) => item !== language)
      : [...current, language])
    setResult(null)
    setEditedText('')
  }

  function updateCrop(key: keyof CropSelection, rawValue: string) {
    const parsed = Number(rawValue)
    if (!Number.isFinite(parsed)) return
    setCrop((current) => {
      const next = { ...current, [key]: Math.max(0, Math.min(100, parsed)) }
      if (key === 'left') next.width = Math.min(next.width, 100 - next.left)
      if (key === 'top') next.height = Math.min(next.height, 100 - next.top)
      if (key === 'width') next.width = Math.min(next.width, 100 - next.left)
      if (key === 'height') next.height = Math.min(next.height, 100 - next.top)
      return next
    })
    setResult(null)
    setEditedText('')
  }

  async function loadFixture(id: DocumentFixtureId) {
    setDocument(null)
    const operation = operationRef.current
    try {
      const fixture = documentFixtures.find((item) => item.id === id)
      if (!fixture) throw new Error('Unknown fictional image fixture.')
      setStatus(`Generating ${fixture.title} in this browser.`)
      const generated = await createDocumentFixture(id)
      if (operation !== operationRef.current) return
      setDocument(
        new File([generated.blob], generated.filename, { type: generated.type }),
        fixture.recommendedRotation ?? (fixture.sourceRotation === 90 ? 270 : 0),
        id,
      )
      setLanguages([...fixture.languages])
      setStatus(`${fixture.title} loaded. This is synthetic information, not an identity document.`)
    } catch {
      if (operation === operationRef.current) setStatus('The fictional sample could not be created in this browser. Choose a JPEG or PNG file instead.')
    }
  }

  async function downloadFixture(id: DocumentFixtureId) {
    try {
      const generated = await createDocumentFixture(id)
      const url = URL.createObjectURL(generated.blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = generated.filename
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setStatus('The fictional sample could not be downloaded in this browser.')
    }
  }

  function onProgress(next: OcrProgress) {
    setProgress(next)
    if (next.stage === 'language-model' || next.stage === 'engine') setModelStatus(next.message)
    if (next.stage === 'recognition') setRecognitionStatus(next.message)
    setStatus(next.message)
  }

  async function extractText() {
    if (!file) {
      setStatus('Select or load a fictional JPEG/PNG image first.')
      return
    }
    if (!languages.length) {
      setStatus('Select at least one OCR language.')
      return
    }
    const activeProvider = providerRef.current
    if (!activeProvider) {
      setStatus('The OCR session is not ready. Reload this diagnostics page and retry.')
      return
    }
    const operation = ++operationRef.current
    setBusy(true)
    setStage('preparing')
    setProgress(null)
    setResult(null)
    setEditedText('')
    setStatus('Preparing a rotated/cropped image in this browser.')
    setRecognitionStatus('Waiting for language models.')
    let diagnostics = null
    let modelLoadingDurationMs = 0
    try {
      const prepared = await prepareImageForOcr(file, crop, rotation, DEFAULT_MAX_DECODED_PIXELS, { preprocessing, upscaleFactor })
      diagnostics = prepared.diagnostics
      if (operation !== operationRef.current) return

      setStage('loading-models')
      setModelStatus('Loading selected OCR models from this application origin.')
      const modelStartedAt = performance.now()
      try {
        modelLoadingDurationMs = await activeProvider.initialize(languages, onProgress, modelVariant)
      } catch (error) {
        modelLoadingDurationMs = Math.max(0, performance.now() - modelStartedAt)
        throw error
      }
      if (operation !== operationRef.current) return
      if (!modelLoadingDurationMs) setModelStatus('Selected models already loaded in this session.')

      setStage('recognizing')
      setRecognitionStatus('Recognizing the prepared image in a browser worker.')
      const extracted = await activeProvider.recognize(
        prepared.canvas,
        languages,
        prepared.diagnostics,
        modelLoadingDurationMs,
        onProgress,
        pageSegmentationMode,
        modelVariant,
      )
      if (operation !== operationRef.current) return
      setResult(extracted)
      setEditedText(extracted.extractedText)
      setRecognitionStatus(extracted.status === 'no-text' ? 'OCR finished; no text was detected.' : 'OCR finished. Review and edit the text.')
      setStatus(extracted.status === 'no-text' ? 'No text detected. Try a clearer image or enter text manually.' : 'OCR complete. Review the extracted text; it may contain errors.')
    } catch (error) {
      if (operation !== operationRef.current) return
      const category = categoryFromError(error)
      const failure = createOcrFailureResult(
        category === 'cancelled' ? 'cancelled' : 'error',
        category,
        languages,
        modelLoadingDurationMs,
        diagnostics,
        pageSegmentationMode,
        modelVariant,
      )
      setResult(failure)
      setEditedText('')
      setRecognitionStatus(errorMessages[category])
      setStatus(errorMessages[category])
    } finally {
      if (operation === operationRef.current) {
        setBusy(false)
        setStage('idle')
      }
    }
  }

  async function cancelExtraction() {
    if (!busy) return
    const activeProvider = providerRef.current
    if (!activeProvider) {
      setStatus('The OCR worker is unavailable. Leave this page to release any remaining worker.')
      return
    }
    operationRef.current++
    setBusy(false)
    setStage('idle')
    setProgress(null)
    setStatus('Cancelling OCR and releasing the active worker.')
    try {
      await activeProvider.cancel()
      setResult(createOcrFailureResult('cancelled', 'cancelled', languages, 0, null, pageSegmentationMode, modelVariant))
      setRecognitionStatus('Extraction cancelled; no text from that run was kept.')
      setStatus('Extraction cancelled. You can retry or clear the document.')
    } catch {
      setStatus('Cancellation failed. Navigate away from this lab to release its worker, then retry.')
    }
  }

  async function clearDocument() {
    const activeProvider = providerRef.current
    operationRef.current++
    setBusy(false)
    setStage('idle')
    setProgress(null)
    setResult(null)
    setEditedText('')
    setDocument(null)
    try {
      if (activeProvider) await activeProvider.cancel()
      setStatus('Document, extracted text and active OCR worker cleared.')
    } catch {
      setStatus('The document was cleared, but the OCR worker did not stop cleanly. Leave this page to release it.')
    }
  }

  const errorResult = result?.status === 'error' || result?.status === 'cancelled' ? result : null
  const successfulResult = result?.status === 'success' || result?.status === 'no-text' ? result : null
  const selectedFixture = selectedFixtureId ? documentFixtures.find((fixture) => fixture.id === selectedFixtureId) : undefined
  const fixtureEvaluation = successfulResult && selectedFixture?.groundTruth
    ? evaluateFixtureText(selectedFixture, successfulResult.extractedText, successfulResult.engineConfidence)
    : null
  const sampleFixtures = documentFixtures.filter((fixture) => !fixture.evaluationOnly)
  const evaluationFixtures = documentFixtures.filter((fixture) => fixture.evaluationOnly)

  return (
    <div className="page-container document-intelligence-page">
      <header className="page-heading">
        <p className="section-kicker">Developer diagnostics</p>
        <h1>Document Intelligence Lab</h1>
        <p>Browser-local OCR practice with synthetic documents. No public application fields are populated.</p>
      </header>

      <section className="diagnostic-card document-privacy" aria-label="Document privacy notice">
        <strong>Use fictional sample documents only. Do not upload real Aadhaar cards or sensitive personal documents. OCR processing takes place in this browser.</strong>
        <p>OCR image and text data are not uploaded or saved. Browser speech has separate privacy considerations; this lab does not start the microphone.</p>
      </section>

      <section className="diagnostic-card" aria-labelledby="document-input-heading">
        <h2 id="document-input-heading">1. Choose a fictional document image</h2>
        <p>JPEG and PNG only. Maximum file size: 10 MB; decoded images are limited to {DEFAULT_MAX_DECODED_PIXELS.toLocaleString()} pixels.</p>
        <div className="document-actions">
          <button type="button" className="button button-primary" disabled={busy} onClick={() => cameraInputRef.current?.click()}>Take photograph</button>
          <button type="button" className="button button-secondary" disabled={busy} onClick={() => uploadInputRef.current?.click()}>Upload image</button>
          <button type="button" className="button button-secondary" onClick={() => void clearDocument()}>Clear document and results</button>
          <input
            ref={cameraInputRef}
            className="ocr-file-input"
            type="file"
            accept="image/jpeg,image/png"
            capture="environment"
            aria-label="Take a photograph of a fictional sample"
            disabled={busy}
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              void acceptFile(selected)
            }}
          />
          <input
            ref={uploadInputRef}
            className="ocr-file-input"
            type="file"
            accept="image/jpeg,image/png"
            aria-label="Choose a JPEG or PNG image"
            disabled={busy}
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0]
              event.currentTarget.value = ''
              void acceptFile(selected)
            }}
          />
        </div>
        <h3>Load or download fictional fixtures</h3>
        <ul className="fixture-list">
          {sampleFixtures.map((fixture) => (
            <li key={fixture.id}>
              <span>{fixture.title}</span>
              <div>
                <button type="button" className="button button-secondary" disabled={busy} onClick={() => void loadFixture(fixture.id)}>Load sample</button>
                <button type="button" className="button button-quiet" onClick={() => void downloadFixture(fixture.id)}>Download PNG/JPEG</button>
              </div>
            </li>
          ))}
        </ul>
        <h3>Held-out evaluation fixtures</h3>
        <p>Separate fictional layouts and names used for generalization checks, not as the primary sample set.</p>
        <ul className="fixture-list">
          {evaluationFixtures.map((fixture) => (
            <li key={fixture.id}>
              <span>{fixture.title}</span>
              <div>
                <button type="button" className="button button-secondary" disabled={busy} onClick={() => void loadFixture(fixture.id)}>Load evaluation sample</button>
                <button type="button" className="button button-quiet" onClick={() => void downloadFixture(fixture.id)}>Download PNG/JPEG</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="diagnostic-card" aria-labelledby="image-setup-heading">
        <h2 id="image-setup-heading">2. Preview and prepare the image</h2>
        {previewUrl ? (
          <>
            <div className="document-preview">
              <div className="document-preview-image">
                <img src={previewUrl} alt="Selected fictional document image preview" onError={() => setStatus('The image preview could not be displayed. Choose another JPEG or PNG image.')} />
                <div
                  className="document-crop-overlay"
                  aria-hidden="true"
                  style={{ left: `${crop.left}%`, top: `${crop.top}%`, width: `${crop.width}%`, height: `${crop.height}%` }}
                />
              </div>
            </div>
            <p>The dashed box shows the source-image crop. Rotation is applied after cropping during preparation.</p>
            <div className="document-image-controls">
              <label>OCR rotation
                <select value={rotation} disabled={busy} onChange={(event) => {
                  setRotation(Number(event.target.value) as ImageRotation)
                  setResult(null)
                  setEditedText('')
                }}>
                  <option value={0}>No rotation</option><option value={90}>90° clockwise</option><option value={180}>180°</option><option value={270}>270° clockwise</option>
                </select>
              </label>
              {([
                ['left', 'Crop left (%)'],
                ['top', 'Crop top (%)'],
                ['width', 'Crop width (%)'],
                ['height', 'Crop height (%)'],
              ] as const).map(([key, label]) => (
                <label key={key}>{label}
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    value={crop[key]}
                    disabled={busy}
                    onChange={(event) => updateCrop(key, event.target.value)}
                  />
                </label>
              ))}
              <div className="document-processing-controls">
                <label>Image preprocessing
                  <select value={preprocessing} disabled={busy} onChange={(event) => {
                    setPreprocessing(event.target.value as ImagePreprocessing)
                    setResult(null)
                    setEditedText('')
                  }}>
                    <option value="none">Original color</option>
                    <option value="grayscale">Grayscale</option>
                    <option value="contrast">Contrast enhancement</option>
                    <option value="adaptive-threshold">Adaptive threshold</option>
                  </select>
                </label>
                <label>Image upscale factor
                  <select value={upscaleFactor} disabled={busy} onChange={(event) => {
                    setUpscaleFactor(Number(event.target.value) as ImageUpscaleFactor)
                    setResult(null)
                    setEditedText('')
                  }}>
                    <option value={1}>1× (no upscale)</option>
                    <option value={1.5}>1.5×</option>
                    <option value={2}>2×</option>
                  </select>
                </label>
              </div>
            </div>
          </>
        ) : <p>No document selected. Choose a sample or upload a supported image.</p>}
      </section>

      <section className="diagnostic-card" aria-labelledby="ocr-language-heading">
        <h2 id="ocr-language-heading">3. Select OCR language(s) and extract</h2>
        <p>Select multiple languages for a mixed English/Hindi or English/Telugu document.</p>
        <fieldset className="ocr-language-options" disabled={busy}>
          <legend>Recognition languages</legend>
          {languageOptions.map((option) => (
            <label key={option.code}>
              <input type="checkbox" checked={languages.includes(option.code)} onChange={() => toggleLanguage(option.code)} />
              {option.label} ({option.code})
            </label>
          ))}
        </fieldset>
        <label className="ocr-segmentation-control">Page segmentation
          <select aria-label="Page segmentation mode" value={pageSegmentationMode} disabled={busy} onChange={(event) => {
            setPageSegmentationMode(event.target.value as PageSegmentationMode)
            setResult(null)
            setEditedText('')
          }}>
            <option value="auto">Automatic page (PSM 3)</option>
            <option value="single-block">Single text block (PSM 6)</option>
            <option value="single-line">Single line / cropped region (PSM 7)</option>
            <option value="sparse-text">Sparse text (PSM 11)</option>
          </select>
        </label>
        <label className="ocr-segmentation-control">OCR model
          <select aria-label="OCR model variant" value={modelVariant} disabled={busy} onChange={(event) => {
            setModelVariant(event.target.value as OcrModelVariant)
            setResult(null)
            setEditedText('')
          }}>
            <option value="best-int">Best integer model (default)</option>
            <option value="standard">Standard 4.0.0 model (larger)</option>
          </select>
        </label>
        <div className="document-actions">
          <button type="button" className="button button-primary" disabled={busy || !file || !languages.length} onClick={() => void extractText()}>Extract text</button>
          <button type="button" className="button button-secondary" disabled={!busy} onClick={() => void cancelExtraction()}>Cancel extraction</button>
          <button type="button" className="button button-secondary" disabled={!file || busy} onClick={() => void extractText()}>Retry extraction</button>
        </div>
        <div className="ocr-progress" aria-busy={busy}>
          <p role="status" aria-live="polite">{status}</p>
          <p>Model loading: {modelStatus}</p>
          <p>Recognition: {recognitionStatus}</p>
          {busy && <progress aria-label={stage === 'loading-models' ? 'OCR model loading progress' : stage === 'recognizing' ? 'OCR recognition progress' : 'Image preparation progress'} max={1} value={progress?.progress ?? 0} />}
          {stage === 'loading-models' && <p>Selected language models are loaded only when requested. This first-load time is measured separately from recognition.</p>}
        </div>
      </section>

      <section className="diagnostic-card" aria-labelledby="ocr-results-heading">
        <h2 id="ocr-results-heading">4. Review OCR results</h2>
        {successfulResult && (
          <>
            <label htmlFor="ocr-extracted-text">Tesseract extracted text (editable)</label>
            <textarea id="ocr-extracted-text" value={editedText} onChange={(event) => setEditedText(event.target.value)} rows={12} />
            <dl className="ocr-result-metrics">
              <div><dt>Selected languages</dt><dd>{successfulResult.selectedLanguages.join(' + ')}</dd></div>
              <div><dt>OCR model</dt><dd>{successfulResult.modelVariant}</dd></div>
              <div><dt>Page segmentation</dt><dd>{successfulResult.pageSegmentationMode}</dd></div>
              <div><dt>Engine-reported confidence</dt><dd>{successfulResult.engineConfidence === null ? 'Not available' : `${successfulResult.engineConfidence.toFixed(1)} / 100 (not a calibrated probability)`}</dd></div>
              <div><dt>Model loading time</dt><dd>{successfulResult.modelLoadingDurationMs.toFixed(0)} ms{successfulResult.modelLoadingDurationMs === 0 ? ' (already loaded in this session)' : ''}</dd></div>
              <div><dt>OCR processing time</dt><dd>{successfulResult.processingDurationMs.toFixed(0)} ms</dd></div>
            </dl>
            {successfulResult.imagePreparationDiagnostics && (
              <>
                <h3>Image preparation diagnostics</h3>
                <p>Source {successfulResult.imagePreparationDiagnostics.sourceWidth} × {successfulResult.imagePreparationDiagnostics.sourceHeight}; prepared {successfulResult.imagePreparationDiagnostics.outputWidth} × {successfulResult.imagePreparationDiagnostics.outputHeight}; rotation {successfulResult.imagePreparationDiagnostics.rotationDegrees}°; sharpness heuristic {successfulResult.imagePreparationDiagnostics.sharpnessScore.toFixed(1)}.</p>
                <p>Preprocessing: {successfulResult.imagePreparationDiagnostics.preprocessing}; upscale: {successfulResult.imagePreparationDiagnostics.upscaleFactor}×.</p>
                {successfulResult.imagePreparationDiagnostics.qualityWarnings.map((warning) => <p className="ocr-quality-warning" key={warning}>{warning}</p>)}
              </>
            )}
            {successfulResult.textBounds?.length ? <p>{successfulResult.textBounds.length} OCR text bounds are available for future review tooling.</p> : <p>Text bounds were not returned.</p>}
            <p>OCR may misread or omit text. Verify every value against the image before any future use.</p>
            {fixtureEvaluation && (
              <div className="ocr-field-evaluation" aria-label="Fictional field evaluation">
                <h3>Fictional ground-truth comparison</h3>
                <p>Computed from the unedited OCR output and synthetic reference fields; this is evaluation only, not a document mapping or trusted value proposal.</p>
                <p>Field exact match: {fixtureEvaluation.exactMatches}/{fixtureEvaluation.fieldCount} ({(fixtureEvaluation.fieldExactMatchAccuracy * 100).toFixed(1)}%); extracted coverage: {fixtureEvaluation.extractedFieldCount}/{fixtureEvaluation.fieldCount} ({(fixtureEvaluation.fieldExtractionCoverage * 100).toFixed(1)}%); wrong fields with engine score ≥80: {fixtureEvaluation.incorrectHighConfidenceFieldCount}. The engine score is uncalibrated.</p>
                <div className="ocr-field-table-wrap">
                  <table>
                    <thead><tr><th>Field</th><th>Fictional reference</th><th>Parsed from raw OCR</th><th>Exact</th></tr></thead>
                    <tbody>{fixtureEvaluation.fields.map((field) => (
                      <tr key={field.field}>
                        <th scope="row">{field.field}</th>
                        <td>{field.expected}</td>
                        <td>{field.extracted ?? 'Not extracted'}</td>
                        <td>{field.exactMatch ? 'Yes' : field.extracted === null ? 'Missing' : 'No'}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
        {errorResult && (
          <div className="status-message status-error" role="alert">
            <p>{errorMessages[errorResult.errorCategory]}</p>
            <p>Error category: {errorResult.errorCategory}</p>
          </div>
        )}
        {!result && <p>Extracted text, engine confidence and processing time will appear here. No public application fields are populated.</p>}
      </section>
    </div>
  )
}
