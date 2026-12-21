import { lazy, Suspense, useRef, useState } from 'react'
import type { InterfaceLanguage } from '../i18n'
import { deterministicExtractor, type ExtractionResult } from './extraction'
import { samples, type SampleValues } from './samples'
import { SpeechLab } from './SpeechLab'

const PdfLab = lazy(() => import('./PdfLab').then((module) => ({ default: module.PdfLab })))

type Field = { draft: string; confirmed: string; proposal: string | null }
type Fields = Record<keyof SampleValues, Field>

const fieldLabels: Record<keyof SampleValues, string> = {
  name: 'Applicant name', location: 'City', age: 'Age', income: 'Annual income',
}
const fieldKeys: (keyof SampleValues)[] = ['name', 'location', 'age', 'income']

function blankFields(): Fields {
  return {
    name: { draft: '', confirmed: '', proposal: null },
    location: { draft: '', confirmed: '', proposal: null },
    age: { draft: '', confirmed: '', proposal: null },
    income: { draft: '', confirmed: '', proposal: null },
  }
}

function proposeValues(current: Fields, values: ExtractionResult): Fields {
  const next = { ...current }
  for (const key of fieldKeys) {
    const value = values[key]
    if (!value) continue
    const field = current[key]
    if (!field.draft && !field.confirmed) next[key] = { ...field, draft: value, proposal: null }
    else if (value !== field.draft.trim()) next[key] = { ...field, proposal: value }
    else if (field.proposal !== null) next[key] = { ...field, proposal: null }
  }
  return next
}

export function DiagnosticSession() {
  const [language, setLanguage] = useState<InterfaceLanguage>('en-US')
  const [transcript, setTranscript] = useState('')
  const [fields, setFields] = useState<Fields>(blankFields)
  const [revision, setRevision] = useState(0)
  const [speechSession, setSpeechSession] = useState(0)
  const [status, setStatus] = useState('Fields start empty. Extract or type values, then confirm each one.')
  const extractionRun = useRef(0)

  function changeTranscript(value: string) {
    extractionRun.current++
    setTranscript(value)
  }

  async function extract() {
    const run = ++extractionRun.current
    setStatus('Extracting explicit fields from the unconfirmed text…')
    try {
      const values = await deterministicExtractor.extract(transcript, language)
      if (run !== extractionRun.current) return
      setFields((current) => proposeValues(current, values))
      setStatus(Object.keys(values).length
        ? 'Review extracted drafts and proposed changes. Nothing is confirmed automatically.'
        : 'No unambiguous supported fields found. You can enter values manually.')
    } catch (error) {
      if (run === extractionRun.current) setStatus(`Extraction failed: ${error instanceof Error ? error.message : 'Unknown error.'}`)
    }
  }

  function clearAll() {
    extractionRun.current++
    setTranscript('')
    setFields(blankFields())
    setSpeechSession((current) => current + 1)
    setRevision((current) => current + 1)
    setStatus('Session cleared. All applicant fields and confirmations are empty.')
  }

  const confirmed: SampleValues = {
    name: fields.name.confirmed, location: fields.location.confirmed,
    age: fields.age.confirmed, income: fields.income.confirmed,
  }

  return (
    <>
      <section className="diagnostic-card lab" aria-labelledby="diagnostic-language-heading">
        <h2 id="diagnostic-language-heading">1. Select language</h2>
        <label htmlFor="speech-language">Speech and PDF test language</label>
        <select id="speech-language" value={language} onChange={(event) => {
          extractionRun.current++
          setSpeechSession((current) => current + 1)
          setLanguage(event.target.value as InterfaceLanguage)
          setStatus('Language changed. Existing drafts and confirmed answers are unchanged.')
        }}>
          <option value="en-US">English (en-US)</option><option value="te-IN">Telugu (te-IN)</option><option value="hi-IN">Hindi (hi-IN)</option>
        </select>
        <div className="lab-actions">
          <button type="button" className="button button-secondary" onClick={() => {
            extractionRun.current++
            setFields((current) => proposeValues(current, samples[language]))
            setStatus('Fictional sample values are drafts or proposed changes. Review and confirm them.')
          }}>Load sample data</button>
          <button type="button" className="button button-secondary" onClick={clearAll}>Clear all</button>
        </div>
      </section>
      <SpeechLab key={speechSession} language={language} transcript={transcript} setTranscript={changeTranscript} />
      <section className="diagnostic-card lab" aria-labelledby="review-fields-heading">
        <h2 id="review-fields-heading">3. Review and confirm extracted fields</h2>
        <p>Extract only explicitly stated information, or type directly. Confirm each value before generating a PDF. Existing confirmed values are never replaced automatically.</p>
        <button type="button" className="button button-secondary" onClick={extract}>Extract draft fields</button>
        <p role="status" aria-live="polite">{status}</p>
        <div className="lab-fields">
          {fieldKeys.map((key) => {
            const field = fields[key]
            const label = fieldLabels[key]
            return (
              <div className="lab-field" key={key}>
                <label htmlFor={`diagnostic-${key}`}>{label}</label>
                <input id={`diagnostic-${key}`} inputMode={key === 'age' || key === 'income' ? 'numeric' : 'text'} value={field.draft} onChange={(event) => {
                  const draft = event.target.value
                  setFields((current) => ({ ...current, [key]: { ...current[key], draft, proposal: null } }))
                }} />
                <p>Confirmed: {field.confirmed || 'Not confirmed'}</p>
                {field.proposal !== null && <div className="lab-warning"><p>Proposed {label} change: <strong>{field.proposal}</strong>. Current confirmed value: {field.confirmed || 'none'}.</p>
                  <button type="button" className="button button-secondary" onClick={() => setFields((current) => ({ ...current, [key]: { ...current[key], draft: current[key].proposal ?? current[key].draft, proposal: null } }))}>Use proposed {label}</button>
                </div>}
                <button type="button" className="button button-secondary" disabled={field.draft.trim() === field.confirmed} onClick={() => {
                  const value = field.draft.trim()
                  setFields((current) => ({ ...current, [key]: { draft: value, confirmed: value, proposal: null } }))
                  setRevision((current) => current + 1)
                  setStatus(`${label} ${value ? 'confirmed' : 'cleared'}. Generate a new PDF to include this change.`)
                }}>Confirm {label}</button>
              </div>
            )
          })}
        </div>
      </section>
      <Suspense fallback={<p role="status">Loading PDF Lab…</p>}>
        <PdfLab key={revision} language={language} confirmed={confirmed} />
      </Suspense>
    </>
  )
}
