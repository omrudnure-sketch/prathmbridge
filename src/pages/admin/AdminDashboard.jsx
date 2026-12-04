import { useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { AdminLayout } from '../../components/admin/AdminLayout'
import { OverviewSection } from '../../components/admin/OverviewSection'
import { CourseManagementSection } from '../../components/admin/CourseManagementSection'
import { EnquiryManagementSection } from '../../components/admin/EnquiryManagementSection'
import { AccountSettingsSection } from '../../components/admin/AccountSettingsSection'

const VALID_TABS = ['overview', 'courses', 'enquiries', 'settings']

export default function AdminDashboard() {
  useDocumentMeta({
    exactTitle: 'Admin Dashboard | PrathmBridge',
    description: 'PrathmBridge course management and student enquiry administration dashboard.',
    path: '/admin/dashboard',
    noindex: true,
    schemas: [],
  })

  const navigate = useNavigate()
  const { user, adminProfile, signOut } = useAdminAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = searchParams.get('tab')
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'overview'
  const createCourseMode = searchParams.get('action') === 'new'
  const requestedEnquiryStatus = searchParams.get('status') || 'All'

  const handleSelectTab = useCallback(
    (tabId) => {
      if (tabId === 'events') {
        navigate('/admin/events')
        return
      }
      if (tabId === 'overview') {
        setSearchParams({}, { replace: true })
      } else {
        setSearchParams({ tab: tabId }, { replace: true })
      }
    },
    [navigate, setSearchParams]
  )

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <AdminLayout
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      adminEmail={user?.email || ''}
      adminRole={adminProfile?.role || 'admin'}
      onLogout={handleLogout}
    >
      {activeTab === 'overview' && (
        <OverviewSection
          onNavigateCourses={() => handleSelectTab('courses')}
          onNavigateAddCourse={() => setSearchParams({ tab: 'courses', action: 'new' }, { replace: true })}
          onNavigateEvents={() => navigate('/admin/events')}
          onNavigateAddEvent={() => navigate('/admin/events?mode=create')}
          onNavigateEnquiries={(status = 'All') =>
            setSearchParams(
              status && status !== 'All' ? { tab: 'enquiries', status } : { tab: 'enquiries' },
              { replace: true }
            )
          }
        />
      )}

      {activeTab === 'courses' && (
        <CourseManagementSection
          startInCreateMode={createCourseMode}
          onExitCreateMode={() => {
            if (createCourseMode) {
              setSearchParams({ tab: 'courses' }, { replace: true })
            }
          }}
        />
      )}

      {activeTab === 'enquiries' && (
        <EnquiryManagementSection
          key={`enquiries-${requestedEnquiryStatus}`}
          initialStatusFilter={requestedEnquiryStatus}
        />
      )}

      {activeTab === 'settings' && <AccountSettingsSection />}
    </AdminLayout>
  )
}
