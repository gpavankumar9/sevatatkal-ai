import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useParams } from 'react-router-dom'
import './App.css'
import { AppFooter, AppHeader } from './components/Shell'
import { FormCard, ProgressIndicator, StatusMessage } from './components/ExperienceComponents'
import { i18n, type InterfaceLanguage } from './i18n'
import { formTemplateRegistry } from './templates/registry'
import { DiagnosticSession } from './diagnostics/DiagnosticSession'
import './diagnostics/readiness.css'

const TelanganaMappingLab = lazy(() => import('./diagnostics/TelanganaMappingLab'))

type SpeechResultEvent = Event & { results: ArrayLike<{ 0: { transcript: string } }> }
declare global {
  interface Window {
    SpeechRecognition?: new () => { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; abort: () => void; onresult: ((event: SpeechResultEvent) => void) | null; onend: (() => void) | null; onerror: ((event: Event & { error: string }) => void) | null }
    webkitSpeechRecognition?: Window['SpeechRecognition']
  }
}

const languageName: Record<string, string> = { 'te-IN': 'Telugu', 'hi-IN': 'Hindi', 'en-US': 'English' }

function AppLayout() {
  const [language, setLanguage] = useState<InterfaceLanguage>('en-US')
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])
  return (
    <>
      <AppHeader language={language} onLanguageChange={setLanguage} />
      <main id="main-content">
        <Routes>
          <Route path="/" element={<Home language={language} />} />
          <Route path="/forms" element={<FormLibrary />} />
          <Route path="/forms/:id" element={<FormDetail />} />
          <Route path="/apply/:id" element={<SampleExperience />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/complete" element={<CompletePage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/dev/readiness" element={<ReadinessPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <AppFooter />
    </>
  )
}

function Home({ language }: { language: InterfaceLanguage }) {
  const copy = i18n[language]
  return (
    <>
      <section className="hero-section">
        <div className="hero-copy">
          <p className="eyebrow">{copy.brandTag}</p>
          <h1>{copy.headline}</h1>
          <p className="hero-subhead">{copy.subhead}</p>
          <p className="hero-intro">{copy.intro}</p>
          <div className="hero-actions">
            <Link className="button button-primary" to="/forms">{copy.start}</Link>
            <Link className="button button-secondary" to="/apply/demo">{copy.sample}</Link>
          </div>
          <div className="trust-line" aria-label="Accessibility and privacy features">
            <span>✓ Voice or text</span><span>✓ English, Telugu & Hindi</span><span>✓ Private by design</span>
          </div>
        </div>
        <figure className="hero-photo">
          <img src="/images/elderly-technology.jpg" alt="An elderly woman using a smartphone outdoors" />
          <figcaption>Photo by Heng Chiu / Unsplash</figcaption>
        </figure>
      </section>

      <section className="how-section" id="how-it-works" aria-labelledby="how-heading">
        <p className="section-kicker">How it works</p>
        <h2 id="how-heading">From question to review, one step at a time</h2>
        <div className="steps">
          <article><span>1</span><h3>Choose a form</h3><p>Find a supported application and read its scope.</p></article>
          <article><span>2</span><h3>Answer comfortably</h3><p>Use your voice or type. Every answer remains editable.</p></article>
          <article><span>3</span><h3>Review and prepare</h3><p>Confirm your answers before creating an unsigned draft.</p></article>
        </div>
      </section>

      <section className="product-strip">
        <div><h2>Built for clear, independent use</h2><p>Large controls, plain language, keyboard navigation and alternatives for spoken interaction.</p></div>
        <div className="strip-languages"><span>English</span><span>తెలుగు</span><span>हिन्दी</span></div>
      </section>

      <section className="privacy-section" aria-labelledby="privacy-heading">
        <div><p className="section-kicker">Privacy approach</p><h2 id="privacy-heading">Your answers stay with you</h2></div>
        <p>SevaTatkal AI does not require an account and does not save applicant details in this prototype. Browser speech recognition may use an external provider. Text input is always available.</p>
      </section>
    </>
  )
}

function FormLibrary() {
  return (
    <div className="page-container">
      <header className="page-heading"><p className="section-kicker">Form library</p><h1>Find an application</h1><p>Each form is listed only after basic scope and source information is available.</p></header>
      <div className="form-grid">
        {formTemplateRegistry.map((template) => (
          <FormCard key={template.templateId} title={template.display?.applicationName ?? template.source.name} region={template.display?.region ?? template.country} language={template.documentLanguage === 'te-IN' ? 'Telugu' : template.documentLanguage === 'hi-IN' ? 'Hindi' : 'English'} description={template.display?.description ?? ''} availability={template.display?.availability ?? 'pending'} to={`/forms/${template.templateId}`} />
        ))}
      </div>
    </div>
  )
}

function FormDetail() {
  const { id } = useParams()
  const template = formTemplateRegistry.find((item) => item.templateId === id)
  if (!template) return <NotFound />
  return (
    <div className="page-container detail-layout">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/forms">Form library</Link><span aria-hidden="true">/</span><span>{template.display?.applicationName}</span></nav>
      <article className="detail-main">
        <p className="section-kicker">{template.display?.region}</p>
        <h1>{template.display?.applicationName}</h1>
        <p className="detail-lead">{template.display?.description}</p>
        <section><h2>What this application covers</h2><p>{template.templateId === 'us-massachusetts-snap' ? 'Selected applicant, household, housing, accessibility and communication fields for an unsigned initial application draft. The remaining 23-page application still requires review.' : 'A future guided preparation workflow for the verified scope of this form.'}</p></section>
        <section><h2>Official source</h2><a className="external-link" href={template.source.url} target="_blank" rel="noreferrer">View the official PDF <span aria-hidden="true">↗</span></a></section>
        <StatusMessage>{template.templateId === 'in-bihar-pension' ? 'The older Bihar form has not been verified for current acceptance. Confirm its current status before use.' : 'The PDF inspection and field mapping are pending. No confirmed government field mappings are available yet.'}</StatusMessage>
      </article>
      <aside className="detail-aside">
        <h2>Application details</h2>
        <dl><div><dt>Document language</dt><dd>{languageName[template.documentLanguage]}</dd></div><div><dt>Template</dt><dd>{template.templateId}</dd></div><div><dt>Authority</dt><dd>{template.authority}</dd></div></dl>
        <button className="button button-primary" type="button" disabled>Start application unavailable</button>
        <small>Full field mapping is not implemented in Increment 0.</small>
      </aside>
    </div>
  )
}

const sampleQuestions = [
  { id: 'name', label: 'What is your full name?', hint: 'Use fictional information only.', type: 'text' },
  { id: 'location', label: 'Where do you live?', hint: 'For this demo, a city and state or country is sufficient.', type: 'text' },
  { id: 'age', label: 'What is your age?', hint: 'This is a fictional sample answer.', type: 'number' },
]

function SampleExperience() {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<string[]>(['', '', ''])
  const [draft, setDraft] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [status, setStatus] = useState('Ready')
  const [reviewed, setReviewed] = useState(false)
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null)

  const startListening = () => {
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Recognition) { setStatus('Speech recognition is unsupported. Text input remains available.'); return }
    const recognition = new Recognition()
    recognition.lang = 'en-US'
    recognition.interimResults = true
    recognition.continuous = false
    recognition.onresult = (event) => setDraft(Array.from(event.results).map((result) => result[0].transcript).join(' '))
    recognition.onerror = (event) => setStatus(event.error === 'not-allowed' ? 'Microphone permission denied. Text input remains available.' : `Recognition error: ${event.error}`)
    recognition.onend = () => setStatus((current) => current === 'Listening' ? 'Unconfirmed transcription ready' : current)
    recognitionRef.current = recognition
    setStatus('Listening')
    recognition.start()
  }

  const confirm = () => {
    if (!draft.trim()) return
    setAnswers((current) => current.map((answer, answerIndex) => answerIndex === index ? draft.trim() : answer))
    setConfirmed(true)
  }

  if (reviewed) {
    return (
      <div className="page-container experience-layout">
        <ProgressIndicator current={3} total={3} label="Review" />
        <section className="question-panel" aria-labelledby="review-heading">
          <p className="section-kicker">Fictional sample</p><h1 id="review-heading">Review your answers</h1>
          <dl className="answer-review">{sampleQuestions.map((question, questionIndex) => <div key={question.id}><dt>{question.label}</dt><dd>{answers[questionIndex] || 'Not answered'}</dd></div>)}</dl>
          <StatusMessage>These values are fictional and were not sent to a backend.</StatusMessage>
          <div className="question-actions"><button className="button button-secondary" type="button" onClick={() => { setReviewed(false); setIndex(2) }}>Back</button><Link className="button button-primary" to="/complete">Finish sample</Link></div>
        </section>
      </div>
    )
  }

  const question = sampleQuestions[index]
  return (
    <div className="page-container experience-layout">
      <aside className="experience-aside"><p>Fictional application</p><h2>Prepare with care</h2><p>Nothing is saved or submitted.</p></aside>
      <section className="question-panel" aria-labelledby="question-heading">
        <ProgressIndicator current={index + 1} total={3} label="Sample application" />
        <p className="section-kicker">Fictional data only</p>
        <h1 id="question-heading">{question.label}</h1>
        <p className="question-hint">{question.hint}</p>
        <div className="voice-row"><button className="voice-button" type="button" onClick={startListening} aria-label="Start voice answer"><span aria-hidden="true">●</span> Speak answer</button><button className="text-button" type="button" onClick={() => recognitionRef.current?.abort()}>Stop</button></div>
        <StatusMessage>{status}</StatusMessage>
        <label className="answer-label" htmlFor="answer">Editable answer</label>
        <textarea id="answer" value={draft} onChange={(event) => { setDraft(event.target.value); setConfirmed(false) }} />
        {confirmed ? <StatusMessage kind="success">Answer confirmed</StatusMessage> : <button className="button button-secondary" type="button" onClick={confirm} disabled={!draft.trim()}>Confirm answer</button>}
        <div className="question-actions">
          <button className="button button-quiet" type="button" disabled={index === 0} onClick={() => { const previous = index - 1; setIndex(previous); setDraft(answers[previous]); setConfirmed(Boolean(answers[previous])) }}>Previous</button>
          {index < 2 ? <button className="button button-primary" type="button" disabled={!confirmed} onClick={() => { const next = index + 1; setIndex(next); setDraft(answers[next]); setConfirmed(Boolean(answers[next])) }}>Next question</button> : <button className="button button-primary" type="button" disabled={!confirmed} onClick={() => setReviewed(true)}>Review answers</button>}
        </div>
      </section>
    </div>
  )
}

function ReviewPage() { return <div className="page-container simple-page"><h1>Answer review</h1><StatusMessage>Start the sample experience to create answers you can review.</StatusMessage><Link className="button button-primary" to="/apply/demo">Try sample experience</Link></div> }
function CompletePage() { return <div className="page-container simple-page"><p className="section-kicker">Sample complete</p><h1>Your answers were reviewed</h1><p>This prototype has not generated or submitted a government application.</p><Link className="button button-primary" to="/forms">Explore forms</Link></div> }
function HelpPage() { return <div className="page-container simple-page"><h1>Help</h1><p>Choose a form, use voice or text, and review every answer. Microphone access is optional.</p><StatusMessage>For real government assistance, use the official source linked from each form.</StatusMessage></div> }
function AboutPage() { return <div className="page-container simple-page"><h1>About SevaTatkal AI</h1><p>SevaTatkal AI is an independent Social Good prototype with a long-term direction: accessible public services through QR, voice and document intelligence. The current prototype supports voice and text guidance for a small form library; QR scanning and OCR-based document intelligence are not implemented.</p><p>It is not affiliated with any government authority and cannot approve or expedite applications.</p></div> }
function PrivacyPage() { return <div className="page-container simple-page"><h1>Privacy</h1><p>This prototype uses fictional information only. Applicant answers remain in transient browser memory. Browser speech recognition may process audio with an external provider.</p></div> }
function NotFound() { return <div className="page-container simple-page"><h1>Page unavailable</h1><p>This route is not part of the current prototype.</p><Link className="button button-primary" to="/">Return home</Link></div> }

function ReadinessPage() {
  return (
    <div className="page-container dev-page">
      <header className="page-heading"><p className="section-kicker">Developer diagnostics</p><h1>Increment 0 readiness</h1></header>
      <section className="diagnostic-card lab"><h2>Technical checks</h2><ul><li>React + TypeScript</li><li>PDF inspection utility</li><li>Synthetic PDF fixture</li><li>Amplify deployment pending approval</li></ul></section>
      <DiagnosticSession />
      <Suspense fallback={<p role="status">Loading mapping lab…</p>}><TelanganaMappingLab /></Suspense>
      <section className="diagnostic-card lab">
        <h2>Manual test instructions</h2>
        <ol>
          <li>Choose English, Telugu or Hindi. Select <strong>Listen to question</strong> if a matching voice is available; use Repeat and Stop to test playback.</li>
          <li>Tap <strong>Tap to speak</strong>, allow microphone permission, and speak fictional information. Alternatively type it into the transcription field. Stop recognition and review the unconfirmed text.</li>
          <li>Select <strong>Extract draft fields</strong>, review and correct the drafts, and confirm each value. To use fictional examples instead, select <strong>Load sample data</strong> explicitly and confirm each field.</li>
          <li>Select <strong>Generate filled PDF</strong>. Incomplete fields remain blank. Open and download the generated document.</li>
          <li>Visually check each downloaded PDF: name and location, Indic vowel signs and combined characters, positioning, age, income, original instructions, page size and blank signature. Generation alone does not verify rendering.</li>
          <li>Select <strong>Clear all</strong> to stop recognition and playback and clear the session.</li>
        </ol>
      </section>
    </div>
  )
}

export default function App() {
  return <BrowserRouter><AppLayout /></BrowserRouter>
}
