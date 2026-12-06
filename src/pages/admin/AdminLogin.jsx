import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { BrandLogo } from '../../components/layout/BrandLogo'
import { Button } from '../../components/ui/Button'
import { ADMIN_LABEL_CLASS, adminFieldClass } from '../../components/admin/adminStyles'

export default function AdminLogin({ initialView = 'login' }) {
  useDocumentMeta({
    exactTitle:
      initialView === 'forgot'
        ? 'Reset Admin Password | PrathmBridge'
        : 'Admin Sign In | PrathmBridge',
    description: 'Authorised PrathmBridge administrator portal sign in.',
    path: initialView === 'forgot' ? '/admin/reset-password' : '/admin/login',
    noindex: true,
    schemas: [],
  })

  const navigate = useNavigate()
  const location = useLocation()
  const prefersReducedMotion = useReducedMotion()
  const {
    isAuthenticated,
    isLoading,
    isConfigured,
    isRecoveryMode,
    authError,
    clearAuthError,
    signIn,
    cancelRecovery,
    requestPasswordReset,
    updatePassword,
  } = useAdminAuth()

  const rawFrom = location.state?.from
  const redirectTarget =
    typeof rawFrom === 'string' && rawFrom.startsWith('/admin/') ? rawFrom : '/admin/dashboard'

  const [view, setView] = useState(() => (initialView === 'forgot' ? 'forgot' : 'login')) // 'login' | 'forgot' | 'recovery'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState({ type: 'idle', message: '' })

  const activeView = isRecoveryMode ? 'recovery' : view

  useEffect(() => {
    if (!isLoading && isAuthenticated && !isRecoveryMode) {
      navigate(redirectTarget, { replace: true })
    }
  }, [isLoading, isAuthenticated, isRecoveryMode, navigate, redirectTarget])

  const activeError = feedback.type === 'error' ? feedback.message : authError

  const handleLoginSubmit = async (event) => {
    event.preventDefault()
    clearAuthError()
    setFeedback({ type: 'idle', message: '' })

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setFeedback({ type: 'error', message: 'Please enter a valid administrator email address.' })
      return
    }
    if (!password) {
      setFeedback({ type: 'error', message: 'Please enter your password.' })
      return
    }

    setSubmitting(true)
    try {
      const result = await signIn({ email: trimmedEmail, password })
      if (result.ok) {
        clearAuthError()
        setFeedback({ type: 'idle', message: '' })
        navigate(redirectTarget, { replace: true })
      } else {
        setFeedback({ type: 'error', message: result.message || 'Sign in failed.' })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleForgotSubmit = async (event) => {
    event.preventDefault()
    clearAuthError()
    setFeedback({ type: 'idle', message: '' })

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      setFeedback({ type: 'error', message: 'Please enter your registered administrator email.' })
      return
    }

    setSubmitting(true)
    try {
      const result = await requestPasswordReset(trimmedEmail)
      setFeedback({
        type: result.ok ? 'success' : 'error',
        message: result.message,
      })
    } finally {
      setSubmitting(false)
    }
  }

  const handleRecoveryUpdate = async (event) => {
    event.preventDefault()
    clearAuthError()
    setFeedback({ type: 'idle', message: '' })

    if (newPassword.length < 8) {
      setFeedback({ type: 'error', message: 'New password must be at least 8 characters long.' })
      return
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', message: 'Passwords do not match.' })
      return
    }

    setSubmitting(true)
    try {
      const result = await updatePassword(newPassword)
      if (result.ok) {
        setFeedback({ type: 'success', message: result.message })
        setNewPassword('')
        setConfirmPassword('')
        setView('login')
      } else {
        setFeedback({ type: 'error', message: result.message })
      }
    } finally {
      setSubmitting(false)
    }
  }

  const inputClass = adminFieldClass(false, 'pl-10')

  return (
    <div className="admin-light-theme bg-hero-wash relative flex min-h-screen flex-col justify-between bg-[var(--pb-canvas)] px-4 py-8 text-[var(--pb-ink)] sm:px-6">
      <div
        aria-hidden="true"
        className="bg-dotted-canvas pointer-events-none fixed inset-0 z-0 opacity-75"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-md items-center justify-between gap-3">
        <Link
          to="/"
          className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--pb-brand-text)]"
        >
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--pb-muted)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-ink)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back</span>
          </Link>
        </div>
      </header>

      <motion.main
        initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={
          prefersReducedMotion ? { duration: 0 } : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative z-10 mx-auto my-8 w-full max-w-md"
      >
        <div
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-7 sm:p-8"
        >
          <div className="border-b border-[var(--pb-border)] pb-5">
            <p className="inline-flex items-center gap-1.5 font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--pb-muted-soft)]">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--pb-brand-text)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Restricted Portal
            </p>
            <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--pb-ink)]">
              {activeView === 'login' && 'Administrator Sign In'}
              {activeView === 'forgot' && 'Reset Admin Password'}
              {activeView === 'recovery' && 'Set New Password'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--pb-muted)]">
              {activeView === 'login' &&
                'Sign in with your authorised PrathmBridge administrator credentials to manage courses, events, and student enquiries.'}
              {activeView === 'forgot' &&
                'Enter your registered administrator email address to receive a password recovery link.'}
              {activeView === 'recovery' &&
                'Choose a strong new password (minimum 8 characters) for your administrator account.'}
            </p>
          </div>

          {!isConfigured && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span className="min-w-0">
                Supabase connection is not configured yet. Add{' '}
                <code className="font-mono font-semibold">VITE_SUPABASE_URL</code> and{' '}
                <code className="break-all font-mono font-semibold">VITE_SUPABASE_PUBLISHABLE_KEY</code> to{' '}
                <code className="font-mono font-semibold">.env</code> to sign in.
              </span>
            </div>
          )}

          {activeError && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs leading-relaxed text-rose-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]"
                aria-hidden="true"
              />
              <span>{activeError}</span>
            </div>
          )}

          {feedback.type === 'success' && (
            <div
              role="status"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs leading-relaxed text-emerald-900"
            >
              <CheckCircle2
                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>{feedback.message}</span>
            </div>
          )}

          {activeView === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-email" className={ADMIN_LABEL_CLASS}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 mt-0.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="admin-password" className={ADMIN_LABEL_CLASS}>
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthError()
                      setFeedback({ type: 'idle', message: '' })
                      setView('forgot')
                    }}
                    className="text-xs font-medium text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 mt-0.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className={`${inputClass} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-1.5 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--pb-muted-soft)] hover:text-[var(--pb-ink)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting || !isConfigured}
                className="mt-2 w-full rounded-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Verifying Credentials...
                  </>
                ) : (
                  'Sign In to Dashboard'
                )}
              </Button>
            </form>
          )}

          {activeView === 'forgot' && (
            <form onSubmit={handleForgotSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="reset-email" className={ADMIN_LABEL_CLASS}>
                  Registered Admin Email
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-3.5 mt-0.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@yourdomain.com"
                    className={inputClass}
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting || !isConfigured}
                className="w-full rounded-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending Reset Link...
                  </>
                ) : (
                  'Send Password Reset Email'
                )}
              </Button>

              <button
                type="button"
                onClick={() => {
                  clearAuthError()
                  setFeedback({ type: 'idle', message: '' })
                  setView('login')
                }}
                className="w-full text-center text-xs font-medium text-[var(--pb-muted)] hover:text-[var(--pb-ink)] cursor-pointer"
              >
                Return to Sign In
              </button>
            </form>
          )}

          {activeView === 'recovery' && (
            <form onSubmit={handleRecoveryUpdate} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="new-password" className={ADMIN_LABEL_CLASS}>
                  New Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 mt-0.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="confirm-password" className={ADMIN_LABEL_CLASS}>
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-3.5 mt-0.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className={inputClass}
                  />
                </div>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting}
                className="w-full rounded-full"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Updating Password...
                  </>
                ) : (
                  'Save New Password'
                )}
              </Button>

              <button
                type="button"
                onClick={() => {
                  cancelRecovery()
                  setFeedback({ type: 'idle', message: '' })
                  setView('login')
                }}
                className="block w-full text-center text-xs font-medium text-[var(--pb-muted)] hover:text-[var(--pb-ink)] cursor-pointer"
              >
                Back to Sign In
              </button>
            </form>
          )}

          <div className="mt-6 border-t border-[var(--pb-border)] pt-4 text-center text-xs text-[var(--pb-muted-soft)]">
            Administrator access is provisioned solely by the project owner. Public registration is
            disabled.
          </div>
        </div>
      </motion.main>

      <footer className="relative z-10 text-center text-xs text-[var(--pb-muted-soft)]">
        PrathmBridge Internal Administration Portal
      </footer>
    </div>
  )
}
