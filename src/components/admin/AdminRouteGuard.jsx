import { Navigate, useLocation } from 'react-router-dom'
import { Loader2, ShieldAlert } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { Button } from '../ui/Button'

export function AdminRouteGuard({ children }) {
  const { status, isAuthenticated, isLoading } = useAdminAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="admin-light-theme bg-hero-wash flex min-h-screen items-center justify-center bg-[var(--pb-canvas)] px-4 text-[var(--pb-ink)]">
        <div
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="flex flex-col items-center gap-3 rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] px-8 py-7 text-center"
        >
          <Loader2 className="h-6 w-6 animate-spin text-[var(--pb-brand-text)]" aria-hidden="true" />
          <p className="font-display text-sm font-semibold text-[var(--pb-ink)]">
            Verifying administrator session...
          </p>
          <p className="text-xs text-[var(--pb-muted)]">
            Checking credentials and role permissions with Supabase.
          </p>
        </div>
      </div>
    )
  }

  if (status === 'unconfigured') {
    return (
      <div className="admin-light-theme bg-hero-wash flex min-h-screen items-center justify-center bg-[var(--pb-canvas)] px-4 text-[var(--pb-ink)]">
        <div
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="max-w-md rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-7 text-center"
        >
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl border border-amber-200 bg-amber-50 text-amber-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
            Supabase Configuration Required
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[var(--pb-muted)]">
            Set{' '}
            <code className="rounded bg-[var(--pb-card-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--pb-ink)]">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="rounded bg-[var(--pb-card-subtle)] px-1.5 py-0.5 font-mono text-xs text-[var(--pb-ink)]">
              VITE_SUPABASE_PUBLISHABLE_KEY
            </code>{' '}
            in your environment to enable administrator login.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button to="/admin/login" variant="primary" size="sm" className="rounded-full">
              Go to Admin Login
            </Button>
            <Button to="/" variant="secondary" size="sm" className="rounded-full">
              Public Site
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  }

  return children
}
