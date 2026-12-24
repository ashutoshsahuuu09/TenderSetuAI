import type { ReactNode } from 'react'
import { AlertCircle, LoaderCircle, Search } from 'lucide-react'

export function PageHeader({ eyebrow, title, description, action }: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-header-action">{action}</div>}
    </header>
  )
}

export function LoadingState({ label = 'Loading your workspace…' }: { label?: string }) {
  return <div className="state-card"><LoaderCircle className="spin" size={22} /><span>{label}</span></div>
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="state-card state-error">
      <AlertCircle size={21} />
      <span>{message}</span>
      {onRetry && <button className="text-button" onClick={onRetry}>Try again</button>}
    </div>
  )
}

export function EmptyState({ title, message, action }: { title: string; message: string; action?: ReactNode }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Search size={22} /></div>
      <h3>{title}</h3>
      <p>{message}</p>
      {action}
    </div>
  )
}

export function StatusPill({ value }: { value?: string | null }) {
  const status = (value || 'open').toLowerCase()
  return <span className={`status-pill status-${status.replace(/[^a-z0-9]+/g, '-')}`}>{value || 'Open'}</span>
}

export function ErrorBanner({ message }: { message: string }) {
  return <div className="form-error"><AlertCircle size={17} />{message}</div>
}
