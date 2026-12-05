import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminAuthContext } from '../hooks/useAdminAuth'
import {
  createEphemeralSupabaseClient,
  getSupabaseClient,
  getSupabaseConfigErrorMessage,
  isSupabaseConfigured,
} from '../lib/supabaseClient'

const UNAUTHORIZED_MESSAGE =
  'Access denied: this account does not have authorised administrator permissions.'

function detectRecoveryFromWindowUrl() {
  if (typeof window === 'undefined') return false
  const params = new URLSearchParams(window.location.search)
  const hash = window.location.hash || ''
  return params.get('mode') === 'recovery' || hash.includes('type=recovery')
}

export function AdminAuthProvider({ children }) {
  const [status, setStatus] = useState(() => (isSupabaseConfigured ? 'loading' : 'unconfigured'))
  const [user, setUser] = useState(null)
  const [adminProfile, setAdminProfile] = useState(null)
  const [authError, setAuthError] = useState('')
  const [isRecoveryMode, setIsRecoveryMode] = useState(detectRecoveryFromWindowUrl)

  const verificationIdRef = useRef(0)
  const authenticatedUserIdRef = useRef(null)
  const isAuthenticatedRef = useRef(false)
  const isSigningInRef = useRef(false)
  const isRecoveryModeRef = useRef(isRecoveryMode)

  const updateRecoveryMode = useCallback((nextValue) => {
    isRecoveryModeRef.current = Boolean(nextValue)
    setIsRecoveryMode(Boolean(nextValue))
  }, [])

  const verifyUserSession = useCallback(
    async (sessionUser, { recoveryActive = false, background = false } = {}) => {
      const verificationId = ++verificationIdRef.current
      const supabase = getSupabaseClient()

      if (!supabase) {
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        setStatus('unconfigured')
        setUser(null)
        setAdminProfile(null)
        return { ok: false, reason: 'unconfigured' }
      }

      if (!sessionUser) {
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        setStatus('unauthenticated')
        setUser(null)
        setAdminProfile(null)
        return { ok: false, reason: 'unauthenticated' }
      }

      // During password recovery flow, hold dashboard redirect until the admin sets a new password
      if (recoveryActive) {
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        setUser(sessionUser)
        setAdminProfile(null)
        setStatus('recovery')
        return { ok: false, reason: 'recovery' }
      }

      const isSameActiveAdmin =
        isAuthenticatedRef.current && authenticatedUserIdRef.current === sessionUser.id

      if (!background || !isSameActiveAdmin) {
        setStatus('loading')
      }

      // Re-validate session server-side with Supabase Auth
      const { data: authData, error: getUserError } = await supabase.auth.getUser()
      if (verificationId !== verificationIdRef.current) return { ok: false, reason: 'stale' }

      const verifiedUser = authData?.user || null
      if (getUserError || !verifiedUser) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        setUser(null)
        setAdminProfile(null)
        setStatus('unauthenticated')
        return { ok: false, reason: 'invalid_session' }
      }

      // Verify membership strictly via public.admin_profiles (never user_metadata)
      const { data: profile, error: profileError } = await supabase
        .from('admin_profiles')
        .select('id, role, is_active, created_at')
        .eq('id', verifiedUser.id)
        .maybeSingle()

      if (verificationId !== verificationIdRef.current) return { ok: false, reason: 'stale' }

      if (profileError) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        setUser(null)
        setAdminProfile(null)
        setStatus('unauthenticated')
        const msg =
          'Unable to verify administrator profile. Ensure database migrations and admin_profiles RLS policies are applied.'
        setAuthError(msg)
        return { ok: false, reason: 'profile_error', message: msg }
      }

      if (
        !profile ||
        profile.is_active !== true ||
        !['admin', 'super_admin'].includes(profile.role)
      ) {
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        setUser(null)
        setAdminProfile(null)
        setStatus('unauthenticated')
        setAuthError(UNAUTHORIZED_MESSAGE)
        return { ok: false, reason: 'unauthorized', message: UNAUTHORIZED_MESSAGE }
      }

      authenticatedUserIdRef.current = verifiedUser.id
      isAuthenticatedRef.current = true
      setUser(verifiedUser)
      setAdminProfile(profile)
      setAuthError('')
      setStatus('authenticated')
      return { ok: true, user: verifiedUser, profile }
    },
    []
  )

  useEffect(() => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return undefined
    }

    let mounted = true
    const recoveryOnMount = detectRecoveryFromWindowUrl()
    isRecoveryModeRef.current = recoveryOnMount

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return
        const sessionUser = data?.session?.user || null
        verifyUserSession(sessionUser, {
          recoveryActive: isRecoveryModeRef.current && Boolean(sessionUser),
        })
      })
      .catch(() => {
        if (!mounted) return
        verifyUserSession(null)
      })

    const { data: subscriptionData } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return

      if (event === 'PASSWORD_RECOVERY') {
        updateRecoveryMode(true)
        setTimeout(() => {
          if (mounted) {
            verifyUserSession(session?.user || null, { recoveryActive: true })
          }
        }, 0)
        return
      }

      if (event === 'SIGNED_OUT') {
        authenticatedUserIdRef.current = null
        isAuthenticatedRef.current = false
        updateRecoveryMode(false)
        setUser(null)
        setAdminProfile(null)
        setStatus('unauthenticated')
        return
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        if (event === 'SIGNED_IN' && isSigningInRef.current) {
          return
        }
        const nextUser = session?.user || null
        const sameAdminAlreadySignedIn =
          isAuthenticatedRef.current &&
          Boolean(nextUser?.id) &&
          authenticatedUserIdRef.current === nextUser.id
        const shouldVerifyInBackground =
          event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED' || sameAdminAlreadySignedIn

        setTimeout(() => {
          if (mounted) {
            verifyUserSession(nextUser, {
              recoveryActive: isRecoveryModeRef.current && Boolean(nextUser),
              background: shouldVerifyInBackground,
            })
          }
        }, 0)
      }
    })

    return () => {
      mounted = false
      subscriptionData?.subscription?.unsubscribe()
    }
  }, [verifyUserSession, updateRecoveryMode])

  const signIn = useCallback(
    async ({ email, password }) => {
      const supabase = getSupabaseClient()
      if (!supabase) {
        const msg = getSupabaseConfigErrorMessage()
        setAuthError(msg)
        return { ok: false, message: msg }
      }

      setAuthError('')
      updateRecoveryMode(false)
      isSigningInRef.current = true

      try {
        const normalizedEmail = String(email || '').trim().toLowerCase()
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password: String(password || ''),
        })

        if (error) {
          const message =
            error.message === 'Invalid login credentials'
              ? 'Invalid administrator email or password.'
              : error.message || 'Sign in failed. Please check your credentials.'
          setAuthError(message)
          return { ok: false, message }
        }

        const result = await verifyUserSession(data?.user || null)
        if (!result.ok) {
          if (result.reason === 'stale' && isAuthenticatedRef.current) {
            return { ok: true, user: data?.user || null }
          }
          return { ok: false, message: result.message || UNAUTHORIZED_MESSAGE }
        }

        setAuthError('')
        return { ok: true, user: result.user, profile: result.profile }
      } finally {
        isSigningInRef.current = false
      }
    },
    [verifyUserSession, updateRecoveryMode]
  )

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient()
    authenticatedUserIdRef.current = null
    isAuthenticatedRef.current = false
    updateRecoveryMode(false)
    setAuthError('')
    if (supabase) {
      await supabase.auth.signOut().catch(() => {})
    }
    setUser(null)
    setAdminProfile(null)
    setStatus(isSupabaseConfigured ? 'unauthenticated' : 'unconfigured')
  }, [updateRecoveryMode])

  const requestPasswordReset = useCallback(async (email) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      return { ok: false, message: getSupabaseConfigErrorMessage() }
    }

    const normalizedEmail = String(email || '').trim().toLowerCase()
    if (!normalizedEmail) {
      return { ok: false, message: 'Please enter your registered administrator email address.' }
    }

    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/admin/login?mode=recovery`
        : undefined

    const { error } = await supabase.auth.resetPasswordForEmail(normalizedEmail, {
      redirectTo,
    })

    if (error) {
      return {
        ok: false,
        message: error.message || 'Unable to send password recovery email right now.',
      }
    }

    return {
      ok: true,
      message:
        'If an administrator account matches that email, a password recovery link has been sent.',
    }
  }, [])

  const updatePassword = useCallback(
    async (newPassword, { currentPassword, requireCurrentPassword = false } = {}) => {
      const supabase = getSupabaseClient()
      if (!supabase) {
        return { ok: false, message: getSupabaseConfigErrorMessage() }
      }

      let verifiedSession = null

      if (requireCurrentPassword || currentPassword !== undefined) {
        const cleanCurrent = String(currentPassword || '')
        if (!cleanCurrent) {
          return {
            ok: false,
            message: 'Please enter your current password to verify your identity.',
          }
        }

        let activeUser = user
        if (!activeUser?.email || !activeUser?.id) {
          const { data: userData } = await supabase.auth.getUser()
          activeUser = userData?.user || null
        }

        if (!activeUser?.email) {
          return {
            ok: false,
            message: 'Unable to verify your active administrator session. Please sign in again.',
          }
        }

        const verifyClient = createEphemeralSupabaseClient()
        if (!verifyClient) {
          return { ok: false, message: getSupabaseConfigErrorMessage() }
        }

        const { data: verifyData, error: verifyError } =
          await verifyClient.auth.signInWithPassword({
            email: activeUser.email,
            password: cleanCurrent,
          })

        // Never sign out on the ephemeral verification client: Supabase defaults signOut to
        // global scope, which revokes the active server session right before updateUser().
        if (
          verifyError ||
          !verifyData?.user?.id ||
          (activeUser.id && verifyData.user.id !== activeUser.id)
        ) {
          return {
            ok: false,
            message: 'Current password is incorrect. Please check and try again.',
          }
        }

        verifiedSession = verifyData.session || null
      }

      // Ensure the main client holds a live session before updating password
      const { data: sessionSnapshot } = await supabase.auth.getSession()
      if (!sessionSnapshot?.session) {
        const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: null }))
        if (
          !refreshed?.session &&
          verifiedSession?.access_token &&
          verifiedSession?.refresh_token
        ) {
          await supabase.auth.setSession({
            access_token: verifiedSession.access_token,
            refresh_token: verifiedSession.refresh_token,
          })
        }
      }

      let { data, error } = await supabase.auth.updateUser({ password: newPassword })

      // If the active server session expired between verification and updateUser, sync the freshly
      // password-verified session onto the main client and retry once cleanly.
      const isMissingSessionErr =
        error &&
        /auth session missing|session_not_found|session.*not found|jwt expired/i.test(
          error.message || ''
        )
      if (
        isMissingSessionErr &&
        verifiedSession?.access_token &&
        verifiedSession?.refresh_token
      ) {
        await supabase.auth.setSession({
          access_token: verifiedSession.access_token,
          refresh_token: verifiedSession.refresh_token,
        })
        const retryResult = await supabase.auth.updateUser({ password: newPassword })
        data = retryResult.data
        error = retryResult.error
      }

      if (error) {
        const friendlyMsg = /auth session missing|session_not_found/i.test(error.message || '')
          ? 'Your administrator session expired. Please sign in again and retry.'
          : error.message || 'Unable to update password. Please try again.'
        return {
          ok: false,
          message: friendlyMsg,
        }
      }

      updateRecoveryMode(false)
      if (data?.user) {
        const result = await verifyUserSession(data.user, { recoveryActive: false })
        if (!result.ok) {
          return { ok: false, message: result.message || UNAUTHORIZED_MESSAGE }
        }
      }

      return { ok: true, message: 'Your password has been updated successfully.' }
    },
    [user, verifyUserSession, updateRecoveryMode]
  )

  const revalidateSession = useCallback(async () => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false }
    const { data } = await supabase.auth.getSession()
    return verifyUserSession(data?.session?.user || null)
  }, [verifyUserSession])

  return (
    <AdminAuthContext.Provider
      value={{
        status,
        isAuthenticated: status === 'authenticated' && Boolean(user) && Boolean(adminProfile),
        isLoading: status === 'loading',
        isConfigured: isSupabaseConfigured,
        isRecoveryMode,
        user,
        adminProfile,
        authError,
        clearAuthError: () => setAuthError(''),
        signIn,
        signOut,
        cancelRecovery: () => updateRecoveryMode(false),
        requestPasswordReset,
        updatePassword,
        revalidateSession,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  )
}
