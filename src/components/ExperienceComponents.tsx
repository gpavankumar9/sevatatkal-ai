import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function ProgressIndicator({ current, total, label }: { current: number; total: number; label: string }) {
  return (
    <div className="progress-block">
      <div className="progress-copy"><span>{label}</span><strong>{current} of {total}</strong></div>
      <div className="progress-track" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current}>
        <span style={{ width: `${(current / total) * 100}%` }} />
      </div>
    </div>
  )
}

export function StatusMessage({ kind = 'info', children }: { kind?: 'info' | 'success' | 'error'; children: ReactNode }) {
  return <div className={`status-message status-${kind}`} role={kind === 'error' ? 'alert' : 'status'}>{children}</div>
}

export function FormCard({ title, region, language, description, availability, to, availableLabel, pendingLabel, viewLabel }: {
  title: string
  region: string
  language: string
  description: string
  availability: 'preview' | 'pending'
  to: string
  availableLabel: string
  pendingLabel: string
  viewLabel: string
}) {
  return (
    <article className="form-card">
      <div className="form-card-icon" aria-hidden="true">Aa</div>
      <div className="form-card-copy">
        <p className="card-country">{region}</p>
        <h2>{title}</h2>
        <p>{description}</p>
        <div className="form-meta"><span>{language}</span><span>{availability === 'preview' ? availableLabel : pendingLabel}</span></div>
        <Link className="card-link" to={to}>{viewLabel} <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  )
}
