import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { Link, useLocation, useParams } from 'react-router-dom'
import { StatusMessage } from '../components/ExperienceComponents'
import type { InterfaceLanguage } from '../i18n'
import { qrCopy } from './qr-copy'
import { navigationCopy } from '../navigation-copy'
import {
  buildServiceStartUrl,
  getTrustedPosterOrigin,
  qrServiceRegistry,
  resolveQrEntry,
} from './qr-service-registry'

const languageNames: Record<InterfaceLanguage, string> = {
  'en-US': 'English',
  'te-IN': 'తెలుగు',
  'hi-IN': 'हिन्दी',
}

interface GeneratedQr {
  key: string
  destination: string | null
  image: string | null
  error: string | null
}

function isLoopbackHostname(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '[::1]'].includes(hostname)
}

export function ServicePostersPage({ language }: { language: InterfaceLanguage }) {
  const [serviceId, setServiceId] = useState('telangana-income-certificate-demo')
  const [posterLanguage, setPosterLanguage] = useState<InterfaceLanguage>(language === 'te-IN' ? language : 'en-US')
  const [generatedQr, setGeneratedQr] = useState<GeneratedQr | null>(null)
  const [actionStatus, setActionStatus] = useState('')
  const copy = qrCopy[language].posters
  const posterCopy = qrCopy[posterLanguage].posters
  const service = qrServiceRegistry.find((item) => item.id === serviceId) ?? qrServiceRegistry[0]
  const generationKey = `${service.id}:${posterLanguage}`
  const currentQr = generatedQr?.key === generationKey ? generatedQr : null
  const destination = currentQr?.destination ?? null
  const qrImage = currentQr?.image ?? null
  const generationError = currentQr?.error ?? null
  const isLocalDestination = destination ? isLoopbackHostname(new URL(destination).hostname) : false

  useEffect(() => {
    let active = true
    void Promise.resolve().then(async () => {
      const origin = getTrustedPosterOrigin(window.location.origin, import.meta.env.VITE_POSTER_PUBLIC_ORIGIN)
      const url = buildServiceStartUrl(service.id, posterLanguage, origin)
      const image = await QRCode.toDataURL(url, {
        errorCorrectionLevel: 'Q',
        margin: 4,
        width: 512,
        color: { dark: '#000000', light: '#ffffff' },
      })
      if (active) setGeneratedQr({ key: generationKey, destination: url, image, error: null })
    }).catch((error: unknown) => {
      if (active) setGeneratedQr({
        key: generationKey,
        destination: null,
        image: null,
        error: error instanceof Error ? error.message : copy.qrError,
      })
    })
    return () => { active = false }
  }, [copy.qrError, generationKey, posterLanguage, service.id])

  async function copyDestination() {
    if (!destination) return
    try {
      await navigator.clipboard.writeText(destination)
      setActionStatus(copy.copied)
    } catch {
      setActionStatus(copy.copyError)
    }
  }

  return (
    <div className="page-container poster-page">
      <header className="page-heading">
        <p className="section-kicker">{copy.kicker}</p>
        <h1>{copy.title}</h1>
        <p>{copy.intro}</p>
      </header>
      <div className="poster-layout">
        <section className="poster-controls" aria-label={copy.preview}>
          <label>
            <span>{copy.service}</span>
            <select value={serviceId} onChange={(event) => {
              const nextServiceId = event.target.value
              setServiceId(nextServiceId)
              setActionStatus('')
              const nextService = qrServiceRegistry.find((item) => item.id === nextServiceId)
              if (nextService && !nextService.supportedLanguages.includes(posterLanguage)) {
                setPosterLanguage(nextService.supportedLanguages[0] ?? 'en-US')
              }
            }}>
              {qrServiceRegistry.filter((item) => item.id !== 'demo' && item.id !== 'in-telangana-income-certificate').map((item) => (
                <option key={item.id} value={item.id} disabled={item.availability !== 'available'}>
                  {item.name[language]}{item.availability !== 'available' && (language === 'te-IN' ? ' — త్వరలో' : language === 'hi-IN' ? ' — जल्द उपलब्ध' : ' — Coming soon')}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{copy.language}</span>
            <select value={posterLanguage} onChange={(event) => {
              setPosterLanguage(event.target.value as InterfaceLanguage)
              setActionStatus('')
            }}>
              {service.supportedLanguages.map((supportedLanguage) => (
                <option key={supportedLanguage} value={supportedLanguage}>{languageNames[supportedLanguage]}</option>
              ))}
            </select>
          </label>
          {service.availability === 'information-only' && <StatusMessage>{copy.pending}</StatusMessage>}
          {generationError && <StatusMessage kind="error">{`${copy.qrError} ${generationError}`}</StatusMessage>}
          {isLocalDestination && <StatusMessage kind="error">{copy.localWarning}</StatusMessage>}
          <div className="poster-action-list">
            {service.availability === 'available' && <a className="button button-primary" href={`${service.destinationRoute}?lang=${posterLanguage}`}>{navigationCopy[language].start}</a>}
            <button type="button" className="button button-secondary" disabled={!destination} onClick={() => void copyDestination()}>{copy.copy}</button>
            <a className="button button-secondary" href={qrImage ?? undefined} download={`sevatatkal-${service.id}-${posterLanguage}.png`} aria-disabled={!qrImage} onClick={(event) => { if (!qrImage) event.preventDefault() }}>{copy.download}</a>
            <button type="button" className="button button-primary" onClick={() => window.print()}>{copy.print}</button>
          </div>
          <p role="status" aria-live="polite">{actionStatus || (!qrImage && !generationError ? copy.generationStatus : '')}</p>
        </section>

        <article className="poster-sheet" aria-label={`${posterCopy.preview}: ${service.name[posterLanguage]}`}>
          <div className="poster-brand"><span className="poster-mark" aria-hidden="true">S</span><strong>SevaTatkal AI</strong></div>
          <p className="poster-tagline">Scan. Speak. Prepare.</p>
          <p className="poster-mission">Simplifying paperwork. Empowering every citizen.</p>
          <div className="poster-service">
            <p>{service.jurisdiction}</p>
            <h2>{service.name[posterLanguage]}</h2>
            <p>{service.description[posterLanguage]}</p>
          </div>
          {service.availability === 'information-only' && <p className="poster-pending">{posterCopy.pending}</p>}
          <div className="poster-qr-frame">
            {qrImage
              ?               <img src={qrImage} alt={`${posterCopy.qrAlt}: ${service.name[posterLanguage]}`} />
              : <span role="status">{posterCopy.generationStatus}</span>}
          </div>
          <h3>{posterCopy.instructionsHeading}</h3>
          <ol>{(service.posterInstructions?.[posterLanguage] ?? posterCopy.instructions).map((instruction) => <li key={instruction}>{instruction}</li>)}</ol>
          <p className="poster-languages"><strong>{posterCopy.supportedLanguages}:</strong> {service.supportedLanguages.map((item) => languageNames[item]).join(', ')}</p>
          {destination && <p className="poster-destination"><strong>{posterCopy.destination}:</strong> <a href={destination}>{destination}</a></p>}
          <p className="poster-disclaimer">{posterCopy.independentDisclaimer}</p>
        </article>
      </div>
    </div>
  )
}

export function StartServiceEntry({ language }: { language: InterfaceLanguage }) {
  const { id } = useParams()
  const location = useLocation()
  const result = resolveQrEntry(id, location.search)
  const copy = qrCopy[language].entry
  if (!result.service) {
    return (
      <div className="page-container simple-page">
        <p className="section-kicker">{copy.kicker}</p>
        <h1>{copy.unavailable}</h1>
        <Link className="button button-primary" to="/forms">{copy.browse}</Link>
      </div>
    )
  }
  if (result.error === 'unsupported-language') {
    return <div className="page-container simple-page"><p className="section-kicker">{copy.kicker}</p><h1>{copy.invalidLanguage}</h1><p>{result.service.name[language]}</p><Link className="button button-primary" to="/forms">{copy.browse}</Link></div>
  }
  if (result.error === 'unsupported-parameters') {
    return <div className="page-container simple-page"><p className="section-kicker">{copy.kicker}</p><h1>{copy.invalidParameters}</h1><Link className="button button-primary" to="/forms">{copy.browse}</Link></div>
  }

  return (
    <div className="page-container start-service-page">
      <header className="page-heading">
        <p className="section-kicker">{copy.kicker} · {result.service.jurisdiction}</p>
        <h1>{result.service.name[language]}</h1>
        <p>{result.service.description[language]}</p>
      </header>
      {result.service.availability === 'information-only' ? (
        <>
          <StatusMessage>{copy.pending}</StatusMessage>
          <Link className="button button-primary" to={result.service.destinationRoute}>{copy.serviceInfo}</Link>
        </>
      ) : (
        <>
          <StatusMessage>{copy.demoScope}</StatusMessage>
          <p className="start-service-no-permissions">{copy.noPermissions}</p>
          <Link className="button button-primary" to={result.service.destinationRoute}>{copy.continue}</Link>
        </>
      )}
      <p><Link to="/forms">{copy.browse}</Link></p>
    </div>
  )
}
