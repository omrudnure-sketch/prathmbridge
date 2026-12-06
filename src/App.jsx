import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { MotionConfig } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { SeoProvider } from './context/SeoContext'
import { CoursesDataProvider } from './context/CoursesDataContext'
import { EventsSsrContext } from './context/EventsSsrContext'
import { AdminAuthProvider } from './context/AdminAuthContext'
import { MainLayout } from './components/layout/MainLayout'
import { AdminEntryRedirect } from './components/admin/AdminEntryRedirect'
import { AdminRouteGuard } from './components/admin/AdminRouteGuard'
import { routeLoaders } from './routes/routeLoaders'
import Home from './pages/Home'

const LazyAbout = lazy(routeLoaders.about)
const LazyCourses = lazy(routeLoaders.courses)
const LazyCourseDetail = lazy(routeLoaders.courseDetail)
const LazyEvents = lazy(routeLoaders.events)
const LazyEventDetail = lazy(routeLoaders.eventDetail)
const LazyPlacements = lazy(routeLoaders.placements)
const LazyApply = lazy(routeLoaders.apply)
const LazyContact = lazy(routeLoaders.contact)
const LazyPrivacyPolicy = lazy(routeLoaders.privacyPolicy)
const LazyPlacementAssistancePolicy = lazy(routeLoaders.placementAssistancePolicy)
const LazyTermsAndConditions = lazy(routeLoaders.termsAndConditions)
const LazyRefundPolicy = lazy(routeLoaders.refundPolicy)
const LazyCookiePolicy = lazy(routeLoaders.cookiePolicy)
const LazyLicenses = lazy(routeLoaders.licenses)
const LazyNotFound = lazy(routeLoaders.notFound)

const AdminLogin = lazy(routeLoaders.adminLogin)
const AdminDashboard = lazy(routeLoaders.adminDashboard)
const AdminEvents = lazy(routeLoaders.adminEvents)
const AdminPlacements = lazy(routeLoaders.adminPlacements)

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  return null
}

function PublicRouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-16">
      <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-5 py-3 shadow-xs">
        <Loader2 className="h-4 w-4 animate-spin text-[var(--pb-brand-text)]" aria-hidden="true" />
        <span className="text-sm font-medium text-[var(--pb-muted)]">Loading page...</span>
      </div>
    </div>
  )
}

function AdminRouteLoader() {
  return (
    <div className="admin-light-theme bg-hero-wash flex min-h-screen items-center justify-center bg-[var(--pb-canvas)] text-[var(--pb-ink)]">
      <div
        style={{ boxShadow: 'var(--pb-card-shadow)' }}
        className="flex items-center gap-2.5 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-5 py-3"
      >
        <Loader2 className="h-4 w-4 animate-spin text-[var(--pb-brand-text)]" aria-hidden="true" />
        <span className="text-sm font-medium text-[var(--pb-muted)]">Loading admin workspace...</span>
      </div>
    </div>
  )
}

function PublicRoutes({ serverPages = null }) {
  const AboutComp = serverPages?.About || LazyAbout
  const CoursesComp = serverPages?.Courses || LazyCourses
  const CourseDetailComp = serverPages?.CourseDetail || LazyCourseDetail
  const EventsComp = serverPages?.Events || LazyEvents
  const EventDetailComp = serverPages?.EventDetail || LazyEventDetail
  const PlacementsComp = serverPages?.Placements || LazyPlacements
  const ApplyComp = serverPages?.Apply || LazyApply
  const ContactComp = serverPages?.Contact || LazyContact
  const PrivacyPolicyComp = serverPages?.PrivacyPolicy || LazyPrivacyPolicy
  const PlacementAssistancePolicyComp =
    serverPages?.PlacementAssistancePolicy || LazyPlacementAssistancePolicy
  const TermsAndConditionsComp = serverPages?.TermsAndConditions || LazyTermsAndConditions
  const RefundPolicyComp = serverPages?.RefundPolicy || LazyRefundPolicy
  const CookiePolicyComp = serverPages?.CookiePolicy || LazyCookiePolicy
  const LicensesComp = serverPages?.Licenses || LazyLicenses
  const NotFoundComp = serverPages?.NotFound || LazyNotFound

  return (
    <Suspense fallback={<PublicRouteLoader />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<AboutComp />} />
        <Route path="/courses" element={<CoursesComp />} />
        <Route path="/courses/:slug" element={<CourseDetailComp />} />
        <Route path="/events" element={<EventsComp />} />
        <Route path="/events/:slug" element={<EventDetailComp />} />
        <Route path="/placements" element={<PlacementsComp />} />
        <Route path="/apply" element={<ApplyComp />} />
        <Route path="/contact" element={<ContactComp />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyComp />} />
        <Route
          path="/placement-assistance-policy"
          element={<PlacementAssistancePolicyComp />}
        />
        <Route path="/terms-and-conditions" element={<TermsAndConditionsComp />} />
        <Route path="/refund-and-cancellation-policy" element={<RefundPolicyComp />} />
        <Route path="/cookie-policy" element={<CookiePolicyComp />} />
        <Route path="/licenses" element={<LicensesComp />} />
        <Route path="*" element={<NotFoundComp />} />
      </Routes>
    </Suspense>
  )
}

function AppRoutesShell({ serverPages = null }) {
  const { pathname } = useLocation()
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')

  if (isAdminRoute) {
    return (
      <AdminAuthProvider>
        <Suspense fallback={<AdminRouteLoader />}>
          <Routes>
            <Route path="/admin" element={<AdminEntryRedirect />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin/reset-password"
              element={<AdminLogin initialView="forgot" />}
            />
            <Route
              path="/admin/dashboard"
              element={
                <AdminRouteGuard>
                  <AdminDashboard />
                </AdminRouteGuard>
              }
            />
            <Route
              path="/admin/courses"
              element={
                <AdminRouteGuard>
                  <AdminDashboard forcedTab="courses" />
                </AdminRouteGuard>
              }
            />
            <Route
              path="/admin/enquiries"
              element={
                <AdminRouteGuard>
                  <AdminDashboard forcedTab="enquiries" />
                </AdminRouteGuard>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <AdminRouteGuard>
                  <AdminDashboard forcedTab="settings" />
                </AdminRouteGuard>
              }
            />
            <Route
              path="/admin/events"
              element={
                <AdminRouteGuard>
                  <AdminEvents />
                </AdminRouteGuard>
              }
            />
            <Route
              path="/admin/placements"
              element={
                <AdminRouteGuard>
                  <AdminPlacements />
                </AdminRouteGuard>
              }
            />
            <Route path="/admin/*" element={<AdminEntryRedirect />} />
          </Routes>
        </Suspense>
      </AdminAuthProvider>
    )
  }

  return (
    <MainLayout>
      <PublicRoutes serverPages={serverPages} />
    </MainLayout>
  )
}

export function AppContent({
  onResolveSeo = null,
  siteUrl,
  initialCourses = null,
  initialEvents = null,
  serverPages = null,
}) {
  return (
    <MotionConfig reducedMotion="user">
      <SeoProvider onResolveSeo={onResolveSeo} siteUrl={siteUrl}>
        <EventsSsrContext.Provider value={initialEvents}>
          <CoursesDataProvider initialCourses={initialCourses}>
            <ScrollToTop />
            <AppRoutesShell serverPages={serverPages} />
          </CoursesDataProvider>
        </EventsSsrContext.Provider>
      </SeoProvider>
    </MotionConfig>
  )
}

export default function App({ initialCourses = null, initialEvents = null }) {
  return (
    <BrowserRouter>
      <AppContent initialCourses={initialCourses} initialEvents={initialEvents} />
    </BrowserRouter>
  )
}
