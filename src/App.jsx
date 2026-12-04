import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { SeoProvider } from './context/SeoContext'
import { CoursesDataProvider } from './context/CoursesDataContext'
import { EventsSsrContext } from './context/EventsSsrContext'
import { AdminAuthProvider } from './context/AdminAuthContext'
import { MainLayout } from './components/layout/MainLayout'
import { AdminEntryRedirect } from './components/admin/AdminEntryRedirect'
import { AdminRouteGuard } from './components/admin/AdminRouteGuard'
import Home from './pages/Home'
import About from './pages/About'
import Courses from './pages/Courses'
import CourseDetail from './pages/CourseDetail'
import Events from './pages/Events'
import EventDetail from './pages/EventDetail'
import Placements from './pages/Placements'
import Contact from './pages/Contact'
import PrivacyPolicy from './pages/PrivacyPolicy'
import Licenses from './pages/Licenses'
import NotFound from './pages/NotFound'

const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminEvents = lazy(() => import('./pages/admin/AdminEvents'))

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  return null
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

function PublicAnimatedRoutes() {
  const location = useLocation()

  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/courses" element={<Courses />} />
        <Route path="/courses/:slug" element={<CourseDetail />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:slug" element={<EventDetail />} />
        <Route path="/placements" element={<Placements />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/licenses" element={<Licenses />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </AnimatePresence>
  )
}

function AppRoutesShell() {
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
              path="/admin/dashboard"
              element={
                <AdminRouteGuard>
                  <AdminDashboard />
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
            <Route path="/admin/*" element={<AdminEntryRedirect />} />
          </Routes>
        </Suspense>
      </AdminAuthProvider>
    )
  }

  return (
    <MainLayout>
      <PublicAnimatedRoutes />
    </MainLayout>
  )
}

export function AppContent({
  onResolveSeo = null,
  siteUrl,
  initialCourses = null,
  initialEvents = null,
}) {
  return (
    <MotionConfig reducedMotion="user">
      <SeoProvider onResolveSeo={onResolveSeo} siteUrl={siteUrl}>
        <EventsSsrContext.Provider value={initialEvents}>
          <CoursesDataProvider initialCourses={initialCourses}>
            <ScrollToTop />
            <AppRoutesShell />
          </CoursesDataProvider>
        </EventsSsrContext.Provider>
      </SeoProvider>
    </MotionConfig>
  )
}

export default function App({ initialCourses = null }) {
  return (
    <BrowserRouter>
      <AppContent initialCourses={initialCourses} />
    </BrowserRouter>
  )
}
