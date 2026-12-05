import { useCallback, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { PlacementManagementSection } from '../../components/admin/PlacementManagementSection'

export default function AdminPlacements() {
  const navigate = useNavigate()
  const { adminUser, signOut } = useAdminAuth()
  const [resetKey, setResetKey] = useState(0)

  useDocumentMeta({
    title: 'Admin Placement Management',
    description: 'Manage student placement stories and published records.',
    path: '/admin/placements',
    noIndex: true,
  })

  const handleSelectTab = useCallback(
    (tabId) => {
      if (tabId === 'placements') {
        setResetKey((k) => k + 1)
        return
      }
      if (tabId === 'events') {
        navigate('/admin/events')
        return
      }
      if (tabId === 'overview') {
        navigate('/admin/dashboard')
        return
      }
      navigate(`/admin/dashboard?tab=${encodeURIComponent(tabId)}`)
    },
    [navigate]
  )

  const handleLogout = useCallback(async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }, [navigate, signOut])

  return (
    <AdminLayout
      activeTab="placements"
      onSelectTab={handleSelectTab}
      onLogout={handleLogout}
      adminUser={adminUser}
    >
      <PlacementManagementSection key={resetKey} />
    </AdminLayout>
  )
}
