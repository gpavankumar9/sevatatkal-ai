import { useEffect, useRef, useState } from 'react'
import { telanganaIncomeTemplate } from '../templates/telangana/income-certificate'
import { verifyPdfSource } from '../pdf/source-validation'
import { createCalibrationPdf } from '../pdf/calibration'
import { confirmPdfAnswers, type ConfirmedPdfAnswers } from '../engine/session-types'

const fictionalAnswers: Readonly<Record<string, string>> = {
  gender: 'Female',
  'date-of-birth': '1959-04-15',
  'locality-landmark': 'బడంగ్‌పేట్',
  district: 'రంగారెడ్డి',
  'pin-code': '500001',
  'annual-income-figures': '80000',
  'annual-income-words': 'ఎనభై వేల రూపాయలు',
  'certificate-purpose': 'కల్పిత వ్యక్తిగత అవసరం',
  'land-building-income': '20000',
  'business-description': 'Example shop',
  'business-income': '15000',
  'salary-income': '30000',
  'daily-wage-description': 'Example work',
  'daily-wage-income': '15000',
  mandal: 'కల్పిత మండలం',
  'ward-village': 'బడంగ్‌పేట్',
  'house-number': '16-101',
  'ration-card-number': '123456789',
  'other-income': '0',
  'opening-blank-1': 'లక్ష్మి',
  'opening-blank-2': 'రవి',
}

export default function TelanganaMappingLab() {
  const [status, setStatus] = useState('Select the original local Telangana PDF to verify its identity and geometry.')
  const [source, setSource] = useState<Uint8Array | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [confirmed, setConfirmed] = useState<ConfirmedPdfAnswers | null>(null)
  const [url, setUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const selection = useRef(0)
  const calibrationRun = useRef(0)
  const urlRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => {
    selection.current++
    calibrationRun.current++
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
  }, [])

  function clearCalibration() {
    calibrationRun.current++
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    urlRef.current = null
    setUrl(null)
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
      setStatus('Checksum, page count, size, rotation and AcroForm field count match. Independent field review remains necessary; no application draft is available.')
    } catch (error) {
      if (request !== selection.current) return
      setStatus(`PDF verification failed: ${error instanceof Error ? error.message : 'Unknown error.'}`)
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
      setStatus('Demonstration draft preview ready. Numbered boxes and fictional values are diagnostic only; do not submit this document.')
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
      <p>Original PDF remains on your device. This engineering screen is not an application workflow. Loaded sample names are fictional placeholders; the two opening-blank roles are unverified.</p>
      <label htmlFor="telangana-source">Select local Telangana PDF</label>
      <input ref={inputRef} id="telangana-source" type="file" accept=".pdf,application/pdf" onChange={(event) => void check(event.target.files?.[0])} />
      <p role="status">{status}</p>
      {source && <p>Original document: Telugu · 1 page · 612 × 792 points · rotation 0°</p>}
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!source || busy} onClick={() => void calibrate()}>Create calibration PDF</button>
        {url && <><a className="button button-secondary" href={url} target="_blank" rel="noreferrer">Open calibration PDF</a><a className="button button-secondary" href={url} download="telangana-demonstration-draft-not-for-submission.pdf">Download calibration PDF</a></>}
      </div>
      <p>The calibration grid is measured in PDF points from the lower-left corner. Numbered blue boxes follow top-to-bottom, left-to-right reading order; every position remains a proposal pending independent review. Confirmed fictional values appear only in this marked demonstration copy. This is not an application draft.</p>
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
        <button type="button" className="button button-secondary" onClick={() => { setAnswers({ ...fictionalAnswers }); setConfirmed(null); clearCalibration() }}>Load fictional Telugu calibration values</button>
        <button type="button" className="button button-secondary" onClick={() => { setConfirmed(confirmPdfAnswers(answers)); clearCalibration() }}>Confirm test values</button>
        <button type="button" className="button button-secondary" onClick={clearSession}>Clear test session</button>
      </div>
      <p aria-live="polite">{confirmed ? 'Test values confirmed for review. Changes will require confirmation again.' : 'Test values have not been confirmed.'}</p>
      <h3>Preliminary remaining inventory</h3>
      <p>These visual interpretations, including protected areas, require independent review. They are not mapped for filling.</p>
      <ul>{telanganaIncomeTemplate.fields.filter((field) => !field.mapping).map((field) => <li key={field.id}>{field.label['en-US']} — {field.classification} — pending</li>)}</ul>
      <p className="lab-warning"><strong>Calibration-only gate:</strong> Actual application PDF generation is disabled. The roles of the two opening name blanks, required fields, conditional questions, income wording, calculated total, declaration/signature boundaries and Telugu rendering still require independent review. Do not submit a calibration document.</p>
    </section>
  )
}
