import { useCallback, useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import {
  clearActiveEventWorkspace,
  readActiveEventWorkspace,
  writeActiveEventWorkspace,
} from '../../lib/eventDraftStorage'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { EventManagementSection } from '../../components/admin/EventManagementSection'

export default function AdminEvents() {
  useDocumentMeta({
    exactTitle: 'Manage Events & Hackathons | Admin Portal | PrathmBridge',
    description: 'Create, publish, and manage hackathons, workshops, event winners, and galleries.',
    path: '/admin/events',
    noindex: true,
    schemas: [],
  })

  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, adminProfile, signOut } = useAdminAuth()

  const adminUserId = user?.id || null
  const rawMode = searchParams.get('mode')
  const requestedMode = rawMode === 'create' || rawMode === 'edit' ? rawMode : null
  const requestedEventId = searchParams.get('id') || null

  const restoredOnceRef = useRef(false)

  // Restore last active Create/Edit event workspace when returning from another admin tab
  useEffect(() => {
    if (!adminUserId || restoredOnceRef.current) return
    restoredOnceRef.current = true
    if (requestedMode) return

    const savedWorkspace = readActiveEventWorkspace(adminUserId)
    if (savedWorkspace?.mode === 'create') {
      setSearchParams({ mode: 'create' }, { replace: true })
    } else if (savedWorkspace?.mode === 'edit' && savedWorkspace.eventId) {
      setSearchParams({ mode: 'edit', id: savedWorkspace.eventId }, { replace: true })
    }
  }, [adminUserId, requestedMode, setSearchParams])

  // Keep active workspace marker synchronized when entering Create/Edit mode
  useEffect(() => {
    if (!adminUserId) return
    if (requestedMode === 'create') {
      writeActiveEventWorkspace(adminUserId, { mode: 'create' })
    } else if (requestedMode === 'edit' && requestedEventId) {
      writeActiveEventWorkspace(adminUserId, { mode: 'edit', eventId: requestedEventId })
    }
  }, [adminUserId, requestedMode, requestedEventId])

  const handleSetEditorRoute = useCallback(
    (mode, eventId = null, { replace = false } = {}) => {
      if (mode === 'create') {
        if (adminUserId) writeActiveEventWorkspace(adminUserId, { mode: 'create' })
        setSearchParams({ mode: 'create' }, { replace })
        return
      }
      if (mode === 'edit' && eventId) {
        if (adminUserId) writeActiveEventWorkspace(adminUserId, { mode: 'edit', eventId })
        setSearchParams({ mode: 'edit', id: eventId }, { replace })
        return
      }
      if (adminUserId) clearActiveEventWorkspace(adminUserId)
      setSearchParams({}, { replace })
    },
    [adminUserId, setSearchParams]
  )

  const handleSelectTab = useCallback(
    (tabId) => {
      if (tabId === 'events') {
        if (requestedMode) {
          handleSetEditorRoute(null)
        }
        return
      }
      if (tabId === 'overview') {
        navigate('/admin/dashboard')
        return
      }
      navigate(`/admin/dashboard?tab=${encodeURIComponent(tabId)}`)
    },
    [navigate, requestedMode, handleSetEditorRoute]
  )

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <AdminLayout
      activeTab="events"
      onSelectTab={handleSelectTab}
      adminEmail={user?.email || ''}
      adminRole={adminProfile?.role || 'admin'}
      onLogout={handleLogout}
    >
      <EventManagementSection
        adminUserId={adminUserId}
        requestedMode={requestedMode}
        requestedEventId={requestedEventId}
        onChangeEditorRoute={handleSetEditorRoute}
      />
    </AdminLayout>
  )
}
