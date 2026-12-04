import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'

const ALERT_VARIANTS = {
  success: {
    box: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  error: {
    box: 'border-rose-200 bg-rose-50 text-rose-900',
    icon: AlertCircle,
    iconColor: 'text-rose-600',
  },
  info: {
    box: 'border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] text-[var(--pb-ink)]',
    icon: Info,
    iconColor: 'text-[var(--pb-brand-text)]',
  },
}

/**
 * Elevated surface panel matching public website cards (`rounded-[24px]`, `--pb-card-shadow`).
 */
export function AdminPanel({ children, className, subtle = false }) {
  return (
    <div
      style={subtle ? undefined : { boxShadow: 'var(--pb-card-shadow)' }}
      className={cn(
        'rounded-[24px] border border-[var(--pb-border)]',
        subtle ? 'bg-[var(--pb-card-subtle)]' : 'bg-[var(--pb-card)]',
        className
      )}
    >
      {children}
    </div>
  )
}

/**
 * Standardized inline feedback banner with optional dismiss or action button.
 */
export function AdminNotice({ type = 'info', message, onDismiss, action }) {
  if (!message || type === 'idle') return null
  const cfg = ALERT_VARIANTS[type] || ALERT_VARIANTS.info
  const Icon = cfg.icon

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm',
        cfg.box
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', cfg.iconColor)} aria-hidden="true" />
        <div className="min-w-0 leading-relaxed">{message}</div>
      </div>
      {(action || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs font-semibold underline-offset-2 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Unified loading state matching public route and data states.
 */
export function AdminLoadingState({ label = 'Loading...' }) {
  return (
    <AdminPanel className="flex items-center justify-center p-14">
      <Loader2 className="h-5 w-5 animate-spin text-[var(--pb-brand-text)]" aria-hidden="true" />
      <span className="ml-2.5 text-sm font-medium text-[var(--pb-muted)]">{label}</span>
    </AdminPanel>
  )
}

/**
 * Unified error state with retry action.
 */
export function AdminErrorState({ title = 'Unable to load data', message, onRetry }) {
  return (
    <AdminPanel className="p-8 text-center">
      <AlertCircle className="mx-auto h-7 w-7 text-[#DC2626]" aria-hidden="true" />
      <h2 className="mt-3 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
        {title}
      </h2>
      {message && <p className="mt-1.5 text-sm text-[var(--pb-muted)]">{message}</p>}
      {onRetry && (
        <div className="mt-5">
          <Button type="button" onClick={onRetry} variant="primary" size="sm">
            Try Again
          </Button>
        </div>
      )}
    </AdminPanel>
  )
}

/**
 * Unified empty state matching public website clarity.
 */
export function AdminEmptyState({ icon: Icon, title, description, action }) {
  return (
    <AdminPanel className="px-6 py-12 text-center sm:py-14">
      {Icon && (
        <Icon
          className="mx-auto h-7 w-7 text-[var(--pb-muted-soft)]"
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
      <h3 className="mt-3 font-display text-base font-semibold tracking-[-0.015em] text-[var(--pb-ink)]">
        {title}
      </h3>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-[var(--pb-muted)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </AdminPanel>
  )
}
