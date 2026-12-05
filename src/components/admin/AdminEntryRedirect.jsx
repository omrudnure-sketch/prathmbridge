import { Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'

export function AdminEntryRedirect() {
  useDocumentMeta({
    exactTitle: 'Admin Portal Redirect | PrathmBridge',
    description: 'PrathmBridge administrator workspace.',
    path: '/admin',
    noindex: true,
    schemas: [],
  })

  const { isAuthenticated, isLoading } = useAdminAuth()

  if (isLoading) {
    return (
      <div className="admin-light-theme bg-hero-wash flex min-h-screen items-center justify-center bg-[var(--pb-canvas)] text-[var(--pb-ink)]">
        <div
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="flex items-center gap-2.5 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-5 py-3"
        >
          <Loader2 className="h-4 w-4 animate-spin text-[var(--pb-brand-text)]" aria-hidden="true" />
          <span className="text-sm font-medium text-[var(--pb-muted)]">Checking admin session...</span>
        </div>
      </div>
    )
  }

  return <Navigate to={isAuthenticated ? '/admin/dashboard' : '/admin/login'} replace />
}
