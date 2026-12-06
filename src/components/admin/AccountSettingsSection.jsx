import { useState } from 'react'
import { KeyRound, Loader2, User } from 'lucide-react'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { Button } from '../ui/Button'
import { AdminNotice, AdminPanel } from './AdminPrimitives'
import {
  ADMIN_EYEBROW_CLASS,
  ADMIN_LABEL_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  adminFieldClass,
} from './adminStyles'

export function AccountSettingsSection() {
  const { user, adminProfile, updatePassword } = useAdminAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState({ type: 'idle', message: '' })

  const handlePasswordChange = async (event) => {
    event.preventDefault()
    setStatus({ type: 'idle', message: '' })

    if (!currentPassword) {
      setStatus({
        type: 'error',
        message: 'Please enter your current password to verify your identity.',
      })
      return
    }
    if (newPassword.length < 8) {
      setStatus({ type: 'error', message: 'New password must be at least 8 characters long.' })
      return
    }
    if (newPassword === currentPassword) {
      setStatus({
        type: 'error',
        message: 'New password must be different from your current password.',
      })
      return
    }
    if (newPassword !== confirmPassword) {
      setStatus({ type: 'error', message: 'New password and confirmation do not match.' })
      return
    }

    setSaving(true)
    try {
      const result = await updatePassword(newPassword, {
        currentPassword,
        requireCurrentPassword: true,
      })
      if (result.ok) {
        setStatus({ type: 'success', message: result.message })
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
      } else {
        setStatus({ type: 'error', message: result.message })
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Administrator Profile Details */}
      <AdminPanel className="p-6 lg:col-span-5">
        <div className="border-b border-[var(--pb-border)] pb-4">
          <p className={ADMIN_EYEBROW_CLASS}>Account Identity</p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
            <User className="h-4 w-4 text-[var(--pb-brand-text)]" strokeWidth={1.75} aria-hidden="true" />
            <span>Administrator Profile</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--pb-muted)]">
            Verified via Supabase Auth &amp; admin_profiles
          </p>
        </div>

        <dl className="divide-y divide-[var(--pb-border)] text-sm">
          <div className="py-3.5">
            <dt className="text-xs font-medium text-[var(--pb-muted-soft)]">Login Email</dt>
            <dd className="mt-1 break-all text-sm font-medium text-[var(--pb-ink)]">
              {user?.email || '—'}
            </dd>
          </div>
          <div className="py-3.5">
            <dt className="text-xs font-medium text-[var(--pb-muted-soft)]">User UUID</dt>
            <dd className="mt-1 break-all font-mono text-xs text-[var(--pb-muted)]">
              {adminProfile?.id || user?.id || '—'}
            </dd>
          </div>
          <div className="pt-3.5">
            <dt className="text-xs font-medium text-[var(--pb-muted-soft)]">Provisioned At</dt>
            <dd className="mt-1 text-xs tabular-nums text-[var(--pb-muted)]">
              {adminProfile?.created_at
                ? new Date(adminProfile.created_at).toLocaleString()
                : '—'}
            </dd>
          </div>
        </dl>
      </AdminPanel>

      {/* Update Password */}
      <AdminPanel className="p-6 lg:col-span-7">
        <div className="border-b border-[var(--pb-border)] pb-4">
          <p className={ADMIN_EYEBROW_CLASS}>Security</p>
          <h2 className="mt-1 flex items-center gap-2 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
            <KeyRound className="h-4 w-4 text-[var(--pb-brand-text)]" strokeWidth={1.75} aria-hidden="true" />
            <span className={ADMIN_SECTION_TITLE_CLASS}>Change Password</span>
          </h2>
          <p className="mt-0.5 text-xs text-[var(--pb-muted)]">
            Verify your current password before setting a new password.
          </p>
        </div>

        {status.type !== 'idle' && (
          <div className="mt-5">
            <AdminNotice
              type={status.type}
              message={status.message}
              onDismiss={() => setStatus({ type: 'idle', message: '' })}
            />
          </div>
        )}

        <form onSubmit={handlePasswordChange} noValidate className="mt-6 space-y-4">
          <div>
            <label htmlFor="settings-current-password" className={ADMIN_LABEL_CLASS}>
              Current Password
            </label>
            <input
              id="settings-current-password"
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter your current password"
              className={adminFieldClass(false)}
            />
          </div>

          <div>
            <label htmlFor="settings-new-password" className={ADMIN_LABEL_CLASS}>
              New Password
            </label>
            <input
              id="settings-new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className={adminFieldClass(false)}
            />
          </div>

          <div>
            <label htmlFor="settings-confirm-password" className={ADMIN_LABEL_CLASS}>
              Confirm New Password
            </label>
            <input
              id="settings-confirm-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className={adminFieldClass(false)}
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              disabled={saving}
              variant="primary"
              size="md"
              className="rounded-full"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Update Password</span>
            </Button>
          </div>
        </form>
      </AdminPanel>
    </div>
  )
}
