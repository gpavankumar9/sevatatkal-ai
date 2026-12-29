import { useEffect, useRef, useState } from 'react'
import { telanganaIncomeTemplate } from '../templates/telangana/income-certificate'
import { verifyPdfSource } from '../pdf/source-validation'
import { createCalibrationPdf, createDemonstrationPdf } from '../pdf/calibration'
import { confirmPdfAnswers, type ConfirmedPdfAnswers } from '../engine/session-types'
import { reconcileAnnualIncome } from '../engine/income-reconciliation'

const fictionalAnswers: Readonly<Record<string, string>> = {
  gender: 'Woman',
  'date-of-birth': '1959-04-15',
  'locality-landmark': 'బడంగ్‌పేట్',
  district: 'రంగారెడ్డి జిల్లా',
  'pin-code': '500001',
  'annual-income-figures': '85000',
  'annual-income-words': 'ఎనభై ఐదు వేల రూపాయలు',
  'certificate-purpose': 'కల్పిత వ్యక్తిగత అవసరం',
  'land-building-income': '20000',
  'business-description': 'చిన్న కిరాణా దుకాణం',
  'business-income': '15000',
  'salary-income': '30000',
  'daily-wage-description': 'వ్యవసాయ కూలి పని',
  'daily-wage-income': '15000',
  mandal: 'చింతలపల్లి మండలం',
  'ward-village': 'బడంగ్‌పేట్ గ్రామం',
  'house-number': '16-101',
  'ration-card-number': '123456789',
  'other-income': '5000',
  'opening-blank-1': 'లక్ష్మీదేవి నారాయణమ్మ',
  'opening-blank-2': 'శ్రీకాంత్ కుమార్',
}

export default function TelanganaMappingLab() {
  const [status, setStatus] = useState('Select the original local Telangana PDF to verify its identity and geometry.')
  const [source, setSource] = useState<Uint8Array | null>(null)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [confirmed, setConfirmed] = useState<ConfirmedPdfAnswers | null>(null)
  const [engineeringUrl, setEngineeringUrl] = useState<string | null>(null)
  const [demonstrationUrl, setDemonstrationUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const selection = useRef(0)
  const calibrationRun = useRef(0)
  const engineeringUrlRef = useRef<string | null>(null)
  const demonstrationUrlRef = useRef<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => () => {
    selection.current++
    calibrationRun.current++
    if (engineeringUrlRef.current) URL.revokeObjectURL(engineeringUrlRef.current)
    if (demonstrationUrlRef.current) URL.revokeObjectURL(demonstrationUrlRef.current)
  }, [])

  function clearCalibration() {
    calibrationRun.current++
    if (engineeringUrlRef.current) URL.revokeObjectURL(engineeringUrlRef.current)
    if (demonstrationUrlRef.current) URL.revokeObjectURL(demonstrationUrlRef.current)
    engineeringUrlRef.current = null
    demonstrationUrlRef.current = null
    setEngineeringUrl(null)
    setDemonstrationUrl(null)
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

  const incomePreview = reconcileAnnualIncome({
    categories: {
      landAndBuildings: { value: answers['land-building-income'] ?? null, applicable: true },
      business: { value: answers['business-income'] ?? null, applicable: true },
      combinedSalary: { value: answers['salary-income'] ?? null, applicable: true },
      dailyWages: { value: answers['daily-wage-income'] ?? null, applicable: true },
      other: { value: answers['other-income'] ?? null, applicable: true },
    },
    declaredAnnualIncome: answers['annual-income-figures'],
  })

  async function calibrate(kind: 'engineering' | 'demonstration') {
    if (!source) return
    const request = ++calibrationRun.current
    if (kind === 'engineering') {
      if (engineeringUrlRef.current) URL.revokeObjectURL(engineeringUrlRef.current)
      engineeringUrlRef.current = null
      setEngineeringUrl(null)
    } else {
      if (demonstrationUrlRef.current) URL.revokeObjectURL(demonstrationUrlRef.current)
      demonstrationUrlRef.current = null
      setDemonstrationUrl(null)
    }
    setBusy(true)
    setStatus(kind === 'engineering' ? 'Creating the numbered engineering preview…' : 'Creating the clean watermarked demonstration PDF…')
    try {
      const bytes = kind === 'engineering'
        ? await createCalibrationPdf(source, telanganaIncomeTemplate, confirmed ?? undefined)
        : confirmed ? await createDemonstrationPdf(source, telanganaIncomeTemplate, confirmed) : null
      if (!bytes) throw new Error('Confirm fictional values before creating the clean demonstration PDF.')
      if (request !== calibrationRun.current) return
      const next = URL.createObjectURL(new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' }))
      if (kind === 'engineering') {
        engineeringUrlRef.current = next
        setEngineeringUrl(next)
        setStatus('Numbered engineering preview ready. Candidate boxes and fictional values are diagnostic only.')
      } else {
        demonstrationUrlRef.current = next
        setDemonstrationUrl(next)
        setStatus('Clean demonstration draft ready with its submission warning; no calibration grid or coordinate boxes are included.')
      }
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
      <p>The original PDF remains on your device. This engineering screen is not an application workflow. The opening blanks are identified as the declaring parent and named beneficiary; subsequent first-person address and income statements appear to describe the declaring parent. Gender and date-of-birth subjects remain unverified.</p>
      <label htmlFor="telangana-source">Select local Telangana PDF</label>
      <input ref={inputRef} id="telangana-source" type="file" accept=".pdf,application/pdf" onChange={(event) => void check(event.target.files?.[0])} />
      <p role="status">{status}</p>
      {source && <p>Original document: Telugu · 1 page · 612 × 792 points · rotation 0°</p>}
      <div className="lab-actions">
        <button type="button" className="button button-secondary" disabled={!source || busy} onClick={() => void calibrate('engineering')}>Create numbered engineering preview</button>
        <button type="button" className="button button-secondary" disabled={!source || !confirmed || busy} onClick={() => void calibrate('demonstration')}>Create clean demonstration PDF</button>
        {engineeringUrl && <><a className="button button-secondary" href={engineeringUrl} target="_blank" rel="noreferrer">Open engineering preview</a><a className="button button-secondary" href={engineeringUrl} download="telangana-income-certificate-numbered-coordinate-preview.pdf">Download engineering preview</a></>}
        {demonstrationUrl && <><a className="button button-secondary" href={demonstrationUrl} target="_blank" rel="noreferrer">Open clean demonstration PDF</a><a className="button button-secondary" href={demonstrationUrl} download="IncomeGeneralApplicationForm-DEMONSTRATION-DRAFT-NOT-FOR-SUBMISSION.pdf">Download clean demonstration PDF</a></>}
      </div>
      <p>The engineering preview has a coordinate grid and numbered candidate boxes, all pending owner verification. The separate clean demonstration has no grid or blue boxes and retains a prominent DEMONSTRATION DRAFT — NOT FOR SUBMISSION watermark. Neither is an application workflow; the original declaration and signature areas are not automated.</p>
      <h3>Preliminary explicitly labelled applicant fields</h3>
      {telanganaIncomeTemplate.fields.filter((field) => field.mapping?.kind === 'coordinate' || field.mapping?.kind === 'coordinate-multiline').map((field) => (
        <div key={field.id}>
          <label htmlFor={`telangana-${field.id}`}>{field.label['en-US']} ({field.originalLabel}) — {field.mapping?.status}</label>
          <input id={`telangana-${field.id}`} value={field.id === 'income-total' ? incomePreview.calculatedTotal === null ? '' : String(incomePreview.calculatedTotal) : answers[field.id] ?? ''} readOnly={field.id === 'income-total'} onChange={(event) => {
            setAnswers({ ...answers, [field.id]: event.target.value })
            setConfirmed(null)
            clearCalibration()
          }} />
        </div>
      ))}
      <div className="lab-actions">
        <button type="button" className="button button-secondary" onClick={() => { setAnswers({ ...fictionalAnswers }); setConfirmed(null); clearCalibration() }}>Load fictional Telugu calibration values</button>
        <button type="button" className="button button-secondary" onClick={() => {
          const confirmationAnswers = incomePreview.calculatedTotal === null ? answers : { ...answers, 'income-total': String(incomePreview.calculatedTotal) }
          setConfirmed(confirmPdfAnswers(confirmationAnswers))
          clearCalibration()
        }}>Confirm test values</button>
        <button type="button" className="button button-secondary" onClick={clearSession}>Clear test session</button>
      </div>
      <p aria-live="polite">{confirmed ? 'Test values confirmed for review. Changes will require confirmation again.' : 'Test values have not been confirmed.'}</p>
      <h3>Preliminary remaining inventory</h3>
      <p>These visual interpretations, including protected areas, require independent review. They are not mapped for filling.</p>
      <ul>{telanganaIncomeTemplate.fields.filter((field) => !field.mapping).map((field) => <li key={field.id}>{field.label['en-US']} — {field.classification} — pending</li>)}</ul>
      <p className="lab-warning"><strong>Calibration-only gate:</strong> Actual government PDF generation and submission remain disabled. All PDF coordinates, requiredness, card-type marks and official income rules remain unverified. The pink/white card type is kept separate from the number and is not placed on the PDF. Do not submit either output.</p>
    </section>
  )
}
