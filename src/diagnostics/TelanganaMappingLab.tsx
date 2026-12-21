import { useEffect, useRef, useState } from 'react'
import { telanganaIncomeTemplate } from '../templates/telangana/income-certificate'
import { verifyPdfSource } from '../pdf/source-validation'
import { createCalibrationPdf } from '../pdf/calibration'
import { fillVerifiedPdf } from '../pdf/fill'
import { confirmPdfAnswers, type ConfirmedPdfAnswers } from '../engine/session-types'

const fictionalAnswers: Readonly<Record<string, string>> = {
  gender: 'Female',
  'date-of-birth': '1959-04-15',
  'locality-landmark': 'Example locality',
  district: 'Example district',
  'pin-code': '500001',
  'annual-income-figures': '80000',
  'annual-income-words': 'Eighty thousand',
  'certificate-purpose': 'Personal records',
  'land-building-income': '20000',
  'business-description': 'Example shop',
  'business-income': '15000',
  'salary-income': '30000',
  'daily-wage-description': 'Example work',
  'daily-wage-income': '15000',
  mandal: 'Example mandal',
  'ward-village': 'Test ward',
  'house-number': '12-3',
  'ration-card-number': '123456789',
  'other-income': '0',
  'opening-blank-1': 'Example One',
  'opening-blank-2': 'Example Two',
}

export default function TelanganaMappingLab() {
  const [status, setStatus] = useState('Select the original local Telangana PDF to verify its identity.')
  const [source, setSource] = useState<Uint8Array | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [confirmed, setConfirmed] = useState<ConfirmedPdfAnswers | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [draftUrl, setDraftUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const selection = useRef(0)
  const calibrationRun = useRef(0)
  const urlRef = useRef<string | null>(null)
  const draftUrlRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => {
    selection.current++
    calibrationRun.current++
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    if (draftUrlRef.current) URL.revokeObjectURL(draftUrlRef.current)
  }, [])

  function clearCalibration() {
    calibrationRun.current++
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    if (draftUrlRef.current) URL.revokeObjectURL(draftUrlRef.current)
    urlRef.current = null
    draftUrlRef.current = null
    setUrl(null)
    setDraftUrl(null)
    setBusy(false)
  }

  async function check(file: File | undefined) {
    const request = ++selection.current
    setSource(null)
    setBusy(false)
    clearCalibration()
    if (!file) { setStatus('No PDF selected.'); return }
    setStatus('Checking local PDF identity…')
    try {
      const bytes = new Uint8Array(await file.arrayBuffer())
      await verifyPdfSource(bytes, telanganaIncomeTemplate)
      if (request !== selection.current) return
      setSource(bytes)
      setStatus('Checksum, page count, size and rotation match. Independent field and draft review remains necessary.')
    } catch (error) {
      if (request !== selection.current) return
      setStatus(`PDF verification failed: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    }
  }

  async function generateDraft() {
    if (!source || !confirmed) return
    clearCalibration()
    const request = calibrationRun.current
    setBusy(true)
    setStatus('Creating an unsigned fictional draft in your browser…')
    try {
      const bytes = await fillVerifiedPdf(source, telanganaIncomeTemplate, confirmed)
      if (request !== calibrationRun.current) return
      const next = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      draftUrlRef.current = next
      setDraftUrl(next)
      setStatus('Unsigned incomplete draft generated. Manually inspect every value and protected area; do not submit this test document.')
    } catch (error) {
      if (request === calibrationRun.current) setStatus(`Draft generation failed: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    } finally {
      if (request === calibrationRun.current) setBusy(false)
    }
  }

  async function calibrate() {
    if (!source) return
    clearCalibration()
    const request = calibrationRun.current
    setBusy(true)
    setStatus('Creating a separate calibration PDF…')
    try {
      const bytes = await createCalibrationPdf(source, telanganaIncomeTemplate, confirmed ?? undefined)
      if (request !== calibrationRun.current) return
      const next = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      urlRef.current = next
      setUrl(next)
      setStatus('Calibration PDF ready. Red grid lines and any test values are diagnostic only; do not submit this document.')
    } catch (error) {
      if (request === calibrationRun.current) setStatus(`Calibration failed: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    } finally {
      if (request === calibrationRun.current) setBusy(false)
    }
  }

  function clearSession() {
    selection.current++
    setSource(null)
    setAnswers({})
    setConfirmed(null)
    setBusy(false)
    clearCalibration()
    if (inputRef.current) inputRef.current.value = ''
    setStatus('Test session cleared. Select the local original PDF to begin again.')
  }

  return (
    <section className="diagnostic-card lab" aria-labelledby="telangana-heading">
      <h2 id="telangana-heading">Telangana mapping readiness</h2>
      <p>Original PDF remains on your device. This engineering screen is not an application workflow.</p>
      <label htmlFor="telangana-source">Select local Telangana PDF</label>
      <input ref={inputRef} id="telangana-source" type="file" accept=".pdf,application/pdf" onChange={(event) => void check(event.target.files?.[0])} />
      <p role="status">{status}</p>
      {source && <p>Original document: Telugu · 1 page · 612 × 792 points · rotation 0°</p>}
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!source || busy} onClick={() => void calibrate()}>Create calibration PDF</button>
        {url && <><a className="button button-secondary" href={url} target="_blank" rel="noreferrer">Open calibration PDF</a><a className="button button-secondary" href={url} download="telangana-calibration.pdf">Download calibration PDF</a></>}
      </div>
      <p>The calibration grid is measured in PDF points from the lower-left corner. Blue boxes include pending and developer-reviewed positions; independent review is still required. Confirmed fictional values appear in the calibration copy; unconfirmed values do not. This is not an application draft.</p>
      <h3>Preliminary explicitly labelled applicant fields</h3>
      {telanganaIncomeTemplate.fields.filter((field) => field.mapping?.kind === 'coordinate').map((field) => (
        <div key={field.id}>
          <label htmlFor={`telangana-${field.id}`}>{field.label['en-US']} ({field.originalLabel}) — {field.mapping?.status}</label>
          <input id={`telangana-${field.id}`} value={answers[field.id] ?? ''} onChange={(event) => {
            setAnswers({ ...answers, [field.id]: event.target.value })
            setConfirmed(null)
            clearCalibration()
          }} />
        </div>
      ))}
      <div className="lab-actions">
        <button type="button" className="button button-secondary" onClick={() => { setAnswers({ ...fictionalAnswers }); setConfirmed(null); clearCalibration() }}>Load fictional test data</button>
        <button type="button" className="button button-secondary" onClick={() => { setConfirmed(confirmPdfAnswers(answers)); clearCalibration() }}>Confirm test values</button>
        <button type="button" className="button button-secondary" onClick={clearSession}>Clear test session</button>
      </div>
      <p aria-live="polite">{confirmed ? 'Test values confirmed for review. Changes will require confirmation again.' : 'Test values have not been confirmed.'}</p>
      <h3>Preliminary remaining inventory</h3>
      <p>These visual interpretations, including protected areas, require independent review. They are not mapped for filling.</p>
      <ul>{telanganaIncomeTemplate.fields.filter((field) => !field.mapping).map((field) => <li key={field.id}>{field.label['en-US']} — {field.classification} — pending</li>)}</ul>
      <p className="lab-warning"><strong>Incomplete fictional draft:</strong> Only the mapped test fields can be filled. The roles of the two opening name blanks are not verified; do not assume which person each names. Income amounts and words are not cross-checked or totaled. Other fields are not filled; declarations and signatures remain untouched. Indic rendering and the final PDF require manual visual review; do not submit this test document.</p>
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!source || !confirmed || !Object.values(confirmed.answers).some((value) => value.trim()) || busy} onClick={() => void generateDraft()}>Generate actual government draft</button>
        {draftUrl && <><a className="button button-secondary" href={draftUrl} target="_blank" rel="noreferrer">Open actual draft</a><a className="button button-secondary" href={draftUrl} download="telangana-fictional-unsigned-draft.pdf">Download actual draft</a></>}
      </div>
    </section>
  )
}
