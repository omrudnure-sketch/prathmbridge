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

export default function AdminDashboard({ forcedTab = null }) {
  const navigate = useNavigate()
  const { signOut } = useAdminAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const rawTab = forcedTab || searchParams.get('tab')
  const activeTab = VALID_TABS.includes(rawTab) ? rawTab : 'overview'
  const createCourseMode = searchParams.get('action') === 'new'
  const requestedEnquiryStatus = searchParams.get('status') || 'All'

  useDocumentMeta({
    exactTitle: 'Admin Dashboard | PrathmBridge',
    description: 'PrathmBridge course management and student enquiry administration dashboard.',
    path: forcedTab === 'courses' ? '/admin/courses' : '/admin/dashboard',
    noindex: true,
    schemas: [],
  })

  const handleSelectTab = useCallback(
    (tabId) => {
      if (tabId === 'events') {
        navigate('/admin/events')
        return
      }
      if (tabId === 'placements') {
        navigate('/admin/placements')
        return
      }
      if (tabId === 'courses') {
        if (forcedTab === 'courses') {
          if (createCourseMode) setSearchParams({}, { replace: true })
          return
        }
        navigate('/admin/courses')
        return
      }
      if (forcedTab) {
        if (tabId === 'overview') {
          navigate('/admin/dashboard')
        } else {
          navigate(`/admin/dashboard?tab=${encodeURIComponent(tabId)}`)
        }
        return
      }
      if (tabId === 'overview') {
        setSearchParams({}, { replace: true })
      } else {
        setSearchParams({ tab: tabId }, { replace: true })
      }
    },
    [navigate, setSearchParams, forcedTab, createCourseMode]
  )

  const handleLogout = async () => {
    await signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <AdminLayout
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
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
              setSearchParams(
                forcedTab === 'courses' ? {} : { tab: 'courses' },
                { replace: true }
              )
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
