import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Route, Routes, useLocation, useParams } from 'react-router-dom'
import './App.css'
import { AppFooter, AppHeader } from './components/Shell'
import { ConversationalApplication } from './components/ConversationalApplication'
import { FormCard, StatusMessage } from './components/ExperienceComponents'
import { i18n, type InterfaceLanguage } from './i18n'
import { formTemplateRegistry } from './templates/registry'
import { DiagnosticSession } from './diagnostics/DiagnosticSession'
import { sessionCopy } from './engine/session-copy'
import './diagnostics/readiness.css'
import { ServicePostersPage, StartServiceEntry } from './qr/ServicePosters'
import { navigationCopy, telanganaPreviewPath, telanganaTemplateId } from './navigation-copy'
import { initialQrLanguage } from './qr/qr-service-registry'

const TelanganaMappingLab = lazy(() => import('./diagnostics/TelanganaMappingLab'))
const DocumentIntelligenceLab = lazy(() => import('./diagnostics/DocumentIntelligenceLab').then((module) => ({ default: module.DocumentIntelligenceLab })))
const TelanganaPreparationJourney = lazy(() => import('./components/TelanganaPreparationJourney').then((module) => ({ default: module.TelanganaPreparationJourney })))
const TelanganaIncomeCertificateDemo = lazy(() => import('./components/TelanganaIncomeCertificateDemo').then((module) => ({ default: module.TelanganaIncomeCertificateDemo })))
const diagnosticsEnabled = import.meta.env.DEV
const telanganaDemoPaths = ['/dev/telangana-demo', '/dev/telangana-income-certificate-demo', '/telangana-income-certificate-demo']

const languageName: Record<string, string> = { 'te-IN': 'Telugu', 'hi-IN': 'Hindi', 'en-US': 'English' }

function AppLayout() {
  const location = useLocation()
  const [language, setLanguage] = useState<InterfaceLanguage>(() => initialQrLanguage(window.location.pathname, window.location.search))
  const sessionLanguageUpdater = useRef<((language: InterfaceLanguage) => void) | null>(null)
  const onLanguageChange = useCallback((next: InterfaceLanguage) => {
    setLanguage(next)
    sessionLanguageUpdater.current?.(next)
  }, [])
  const registerLanguageUpdater = useCallback((updater: ((language: InterfaceLanguage) => void) | null) => {
    sessionLanguageUpdater.current = updater
  }, [])
  const supportedLanguages: readonly InterfaceLanguage[] | undefined = telanganaDemoPaths.includes(location.pathname)
    ? ['en-US', 'te-IN']
    : undefined
  const effectiveLanguage = supportedLanguages?.includes(language) ? language : supportedLanguages?.[0] ?? language
  useEffect(() => {
    document.documentElement.lang = effectiveLanguage
  }, [effectiveLanguage])
  return (
    <>
      <AppHeader language={effectiveLanguage} onLanguageChange={onLanguageChange} supportedLanguages={supportedLanguages} />
      <main id="main-content">
        <Routes>
          <Route path="/" element={<Home language={language} />} />
          <Route path="/forms" element={<FormLibrary language={language} />} />
          <Route path="/forms/:id" element={<FormDetail language={language} />} />
          <Route path="/service-posters" element={<ServicePostersPage language={language} />} />
          <Route path="/start/:id" element={<StartServiceEntry language={language} />} />
          <Route path="/apply/:id" element={<ApplicationRoute conversationLanguage={language} registerLanguageUpdater={registerLanguageUpdater} />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/complete" element={<CompletePage />} />
          <Route path="/help" element={<HelpPage language={language} />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/dev/readiness" element={diagnosticsEnabled ? <ReadinessPage /> : <NotFound />} />
          <Route path="/dev/telangana-demo" element={diagnosticsEnabled ? <Suspense fallback={<p role="status">{effectiveLanguage === 'te-IN' ? 'తెలంగాణ అభివృద్ధి ప్రయోగాన్ని లోడ్ చేస్తోంది…' : 'Loading the Telangana development workflow…'}</p>}><TelanganaPreparationJourney conversationLanguage={effectiveLanguage} registerLanguageUpdater={registerLanguageUpdater} /></Suspense> : <NotFound />} />
          <Route path="/dev/telangana-income-certificate-demo" element={diagnosticsEnabled ? <Suspense fallback={<p role="status">{effectiveLanguage === 'te-IN' ? 'తెలంగాణ ఆదాయ ధ్రువపత్రం నమూనాను లోడ్ చేస్తోంది…' : 'Loading the Telangana Income Certificate demonstration…'}</p>}><TelanganaIncomeCertificateDemo conversationLanguage={effectiveLanguage} registerLanguageUpdater={registerLanguageUpdater} onLanguageChange={onLanguageChange} /></Suspense> : <NotFound />} />
          <Route path="/telangana-income-certificate-demo" element={<Suspense fallback={<p role="status">{effectiveLanguage === 'te-IN' ? 'తెలంగాణ ఆదాయ ధ్రువపత్రం నమూనాను లోడ్ చేస్తోంది…' : 'Loading the Telangana Income Certificate preview…'}</p>}><TelanganaIncomeCertificateDemo conversationLanguage={effectiveLanguage} registerLanguageUpdater={registerLanguageUpdater} onLanguageChange={onLanguageChange} publicPreview /></Suspense>} />
          <Route path="/dev/document-intelligence" element={diagnosticsEnabled ? <Suspense fallback={<p role="status">Loading document intelligence diagnostics…</p>}><DocumentIntelligenceLab /></Suspense> : <NotFound />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <AppFooter />
    </>
  )
}

function Home({ language }: { language: InterfaceLanguage }) {
  const copy = i18n[language]
  const guide = navigationCopy[language]
  const location = useLocation()
  useEffect(() => {
    if (location.hash === '#how-it-works') document.getElementById('how-it-works')?.scrollIntoView()
  }, [location.hash, location.key])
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
            <span>✓ Voice or text</span><span>✓ English, Telugu & Hindi</span><span>✓ No saved session</span>
          </div>
        </div>
        <figure className="hero-photo">
          <img src="/images/elderly-technology.jpg" alt="An elderly woman using a smartphone outdoors" />
          <figcaption>Photo by Heng Chiu / Unsplash</figcaption>
        </figure>
      </section>

      <section className="how-section" id="how-it-works" aria-labelledby="how-heading">
        <p className="section-kicker">{copy.how}</p>
        <h2 id="how-heading">{guide.howTitle}</h2>
        <div className="steps">
          {guide.steps.map(([title, description], index) => <article key={title}><span aria-hidden="true">{index + 1}</span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
        <div className="guide-actions">
          <Link className="button button-primary" to={telanganaPreviewPath}>{guide.start}</Link>
          <Link className="button button-secondary" to="/service-posters">{guide.qr}</Link>
          <Link className="button button-secondary" to="/help">{copy.help}</Link>
        </div>
      </section>

      <section className="product-strip">
        <div><h2>Built for clear, independent use</h2><p>Large controls, plain language, keyboard navigation and alternatives for spoken interaction.</p></div>
        <div className="strip-languages"><span>English</span><span>తెలుగు</span><span>हिन्दी</span></div>
      </section>

      <section className="privacy-section" aria-labelledby="privacy-heading">
        <div><p className="section-kicker">Privacy approach</p><h2 id="privacy-heading">Your session is not saved</h2></div>
        <p>SevaTatkal AI does not require an account or save applicant details in this prototype. Browser speech recognition may use an external provider. Text input is always available.</p>
      </section>
    </>
  )
}

function FormLibrary({ language }: { language: InterfaceLanguage }) {
  const copy = navigationCopy[language]
  return (
    <div className="page-container">
      <header className="page-heading"><h1>{copy.libraryTitle}</h1><p>{copy.libraryIntro}</p></header>
      <div className="form-grid">
        {formTemplateRegistry.map((template) => {
          const available = template.templateId === telanganaTemplateId
          return <FormCard key={template.templateId} title={available ? copy.telanganaName : template.display?.applicationName ?? template.source.name} region={template.display?.region ?? template.country} language={available ? 'తెలుగు / English' : languageName[template.documentLanguage]} description={available ? copy.telanganaDescription : template.display?.description ?? ''} availability={available ? 'preview' : 'pending'} availableLabel={copy.available} pendingLabel={copy.pending} viewLabel={copy.view} to={`/forms/${template.templateId}`} />
        })}
      </div>
    </div>
  )
}

function FormDetail({ language }: { language: InterfaceLanguage }) {
  const { id } = useParams()
  const template = formTemplateRegistry.find((item) => item.templateId === id)
  if (!template) return <NotFound />
  const copy = navigationCopy[language]
  const available = template.templateId === telanganaTemplateId
  const title = available ? copy.telanganaName : template.display?.applicationName
  return (
    <div className="page-container detail-layout">
      <nav className="breadcrumbs" aria-label="Breadcrumb"><Link to="/forms">{copy.libraryTitle}</Link><span aria-hidden="true">/</span><span>{title}</span></nav>
      <article className="detail-main">
        <p className="section-kicker">{template.display?.region}</p>
        <h1>{title}</h1>
        <p className="detail-lead">{available ? copy.telanganaDescription : template.display?.description}</p>
        <section><h2>{copy.coverage}</h2><p>{available ? copy.telanganaCoverage : copy.pendingCoverage}</p></section>
        <section><h2>{copy.official}</h2><a className="external-link" href={template.source.url} target="_blank" rel="noreferrer">{copy.viewPdf} <span aria-hidden="true">↗</span></a></section>
        <StatusMessage>{available ? copy.previewNotice : copy.pendingNotice}</StatusMessage>
      </article>
      <aside className="detail-aside">
        <h2>{copy.details}</h2>
        <dl><div><dt>{copy.documentLanguage}</dt><dd>{languageName[template.documentLanguage]}</dd></div><div><dt>{copy.authority}</dt><dd>{template.authority}</dd></div></dl>
        {available ? <>
          <Link className="button button-primary" to={telanganaPreviewPath}>{copy.start}</Link>
          <Link className="button button-secondary" to="/service-posters">{copy.qr}</Link>
        </> : <button className="button button-primary" type="button" disabled>{copy.pending}</button>}
        {!available && <small>{copy.pendingCoverage}</small>}
      </aside>
    </div>
  )
}

function ApplicationRoute({ conversationLanguage, registerLanguageUpdater }: {
  conversationLanguage: InterfaceLanguage
  registerLanguageUpdater: (updater: ((language: InterfaceLanguage) => void) | null) => void
}) {
  const { id } = useParams()
  if (id === 'demo') return <ConversationalApplication conversationLanguage={conversationLanguage} registerLanguageUpdater={registerLanguageUpdater} />
  const template = formTemplateRegistry.find((item) => item.templateId === id)
  if (!template) return <div className="page-container simple-page"><h1>{sessionCopy[conversationLanguage].unknownApplication}</h1><Link className="button button-primary" to="/forms">{i18n[conversationLanguage].find}</Link></div>
  return (
    <div className="page-container simple-page">
      <p className="section-kicker">{template.display?.applicationName}</p>
      <h1>{i18n[conversationLanguage].start}</h1>
      <StatusMessage>{sessionCopy[conversationLanguage].unavailable}</StatusMessage>
      <Link className="button button-secondary" to={`/forms/${template.templateId}`}>{i18n[conversationLanguage].find}</Link>
    </div>
  )
}

function ReviewPage() { return <div className="page-container simple-page"><h1>Answer review</h1><StatusMessage>Start the sample experience to create answers you can review.</StatusMessage><Link className="button button-primary" to="/apply/demo">Try sample experience</Link></div> }
function CompletePage() { return <div className="page-container simple-page"><p className="section-kicker">Sample complete</p><h1>Your answers were reviewed</h1><p>This prototype has not generated or submitted a government application.</p><Link className="button button-primary" to="/forms">Explore forms</Link></div> }
function HelpPage({ language }: { language: InterfaceLanguage }) {
  const copy = navigationCopy[language]
  return <div className="page-container simple-page help-page">
    <h1>{i18n[language].help}</h1>
    <p>{copy.helpIntro}</p>
    <div className="guide-actions">
      <Link className="button button-primary" to={telanganaPreviewPath}>{copy.start}</Link>
      <Link className="button button-secondary" to="/service-posters">{copy.qr}</Link>
      <Link className="button button-secondary" to="/apply/demo">{i18n[language].sample}</Link>
    </div>
    <div className="help-questions">
      {copy.faq.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}
    </div>
    <StatusMessage>{copy.previewNotice}</StatusMessage>
  </div>
}
function AboutPage() { return <div className="page-container simple-page"><h1>About SevaTatkal AI</h1><p>SevaTatkal AI is an independent Social Good prototype with a long-term direction: accessible public services through QR, voice and document intelligence. The fictional public demo supports optional browser-local OCR, voice and text guidance. Service entry links and printable QR posters are available; QR scanning is performed by the user's device, not this site.</p><p>It is not affiliated with any government authority and cannot approve or expedite applications.</p></div> }
function PrivacyPage() { return <div className="page-container simple-page"><h1>Privacy</h1><p>This prototype uses fictional information only. Applicant answers, images and OCR text remain in transient browser memory. OCR runs in the browser and does not send images or extracted text to an OCR service. At PDF generation, the Telangana preview requests the official source without sending answers; the source server receives a network request. If retrieval fails, it checks the PDF you select locally; that file is not uploaded or bundled. No government application is submitted. Do not use real identity documents. Browser speech recognition has separate privacy considerations and may process audio with an external provider.</p></div> }
function NotFound() { return <div className="page-container simple-page"><h1>Page unavailable</h1><p>This route is not part of the current prototype.</p><Link className="button button-primary" to="/">Return home</Link></div> }

function ReadinessPage() {
  return (
    <div className="page-container dev-page">
      <header className="page-heading"><p className="section-kicker">Developer diagnostics</p><h1>Increment 0 readiness</h1></header>
      <Link className="button button-secondary" to="/dev/document-intelligence">Open Document Intelligence Lab</Link>
      <Link className="button button-secondary" to="/dev/telangana-demo">Open Telangana fictional development walk-through</Link>
      <Link className="button button-secondary" to="/dev/telangana-income-certificate-demo">Open Telangana Income Certificate demonstration</Link>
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
