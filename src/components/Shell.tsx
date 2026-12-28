import { Link, NavLink } from 'react-router-dom'
import type { InterfaceLanguage } from '../i18n'
import { i18n } from '../i18n'

export function Brand() {
  return (
    <Link className="brand" to="/">
      <span className="brand-mark" aria-hidden="true"><span /></span>
      <span><strong>SevaTatkal</strong><small>AI</small></span>
    </Link>
  )
}

export function AppHeader({ language, onLanguageChange, supportedLanguages }: {
  language: InterfaceLanguage
  onLanguageChange: (language: InterfaceLanguage) => void
  supportedLanguages?: readonly InterfaceLanguage[]
}) {
  const copy = i18n[language]
  const languages = supportedLanguages ?? ['en-US', 'te-IN', 'hi-IN']
  const selectedLanguage = languages.includes(language) ? language : languages[0] ?? language
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <header className="app-header">
        <div className="header-inner">
          <Brand />
          <nav className="primary-nav" aria-label="Primary navigation">
            <NavLink to="/forms">{copy.find}</NavLink>
            <NavLink to="/service-posters">{copy.posters}</NavLink>
            <NavLink to="/#how-it-works">{copy.how}</NavLink>
            <NavLink to="/help">{copy.help}</NavLink>
          </nav>
          <div className="header-actions">
            <label className="language-selector">
              <span className="sr-only">Interface language</span>
              <select value={selectedLanguage} onChange={(event) => onLanguageChange(event.target.value as InterfaceLanguage)}>
                {languages.map((option) => (
                  <option key={option} value={option}>
                    {option === 'en-US' ? 'English' : option === 'te-IN' ? 'తెలుగు' : 'हिन्दी'}
                  </option>
                ))}
              </select>
            </label>
            <Link className="button button-primary header-start" to="/forms">{copy.start}</Link>
          </div>
        </div>
      </header>
    </>
  )
}

export function AppFooter() {
  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <Brand />
        <p>Independent prototype. Unsigned drafts only. Not affiliated with any government authority.</p>
        <nav aria-label="Footer navigation">
          <Link to="/about">About</Link>
          <Link to="/help">Help</Link>
          <Link to="/privacy">Privacy</Link>
        </nav>
      </div>
    </footer>
  )
}
