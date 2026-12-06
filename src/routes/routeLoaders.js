export const routeLoaders = {
  about: () => import('../pages/About'),
  courses: () => import('../pages/Courses'),
  courseDetail: () => import('../pages/CourseDetail'),
  events: () => import('../pages/Events'),
  eventDetail: () => import('../pages/EventDetail'),
  placements: () => import('../pages/Placements'),
  apply: () => import('../pages/Apply'),
  contact: () => import('../pages/Contact'),
  privacyPolicy: () => import('../pages/PrivacyPolicy'),
  placementAssistancePolicy: () => import('../pages/PlacementAssistancePolicy'),
  termsAndConditions: () => import('../pages/TermsAndConditions'),
  refundPolicy: () => import('../pages/RefundPolicy'),
  cookiePolicy: () => import('../pages/CookiePolicy'),
  licenses: () => import('../pages/Licenses'),
  notFound: () => import('../pages/NotFound'),
  adminLogin: () => import('../pages/admin/AdminLogin'),
  adminDashboard: () => import('../pages/admin/AdminDashboard'),
  adminEvents: () => import('../pages/admin/AdminEvents'),
  adminPlacements: () => import('../pages/admin/AdminPlacements'),
}

export function normalizePathname(rawPathname) {
  const cleaned = String(rawPathname || '/').replace(/\/+$/, '')
  return cleaned || '/'
}

export async function preloadRouteForPath(rawPathname) {
  const pathname = normalizePathname(rawPathname)
  if (pathname === '/') return
  if (pathname === '/about') {
    await routeLoaders.about()
  } else if (pathname === '/courses') {
    await routeLoaders.courses()
  } else if (pathname.startsWith('/courses/')) {
    await routeLoaders.courseDetail()
  } else if (pathname === '/events') {
    await routeLoaders.events()
  } else if (pathname.startsWith('/events/')) {
    await routeLoaders.eventDetail()
  } else if (pathname === '/placements') {
    await routeLoaders.placements()
  } else if (pathname === '/apply') {
    await routeLoaders.apply()
  } else if (pathname === '/contact') {
    await routeLoaders.contact()
  } else if (pathname === '/privacy-policy') {
    await routeLoaders.privacyPolicy()
  } else if (pathname === '/placement-assistance-policy') {
    await routeLoaders.placementAssistancePolicy()
  } else if (pathname === '/terms-and-conditions') {
    await routeLoaders.termsAndConditions()
  } else if (pathname === '/refund-and-cancellation-policy') {
    await routeLoaders.refundPolicy()
  } else if (pathname === '/cookie-policy') {
    await routeLoaders.cookiePolicy()
  } else if (pathname === '/licenses') {
    await routeLoaders.licenses()
  } else if (pathname === '/admin/login' || pathname === '/admin/reset-password') {
    await routeLoaders.adminLogin()
  } else if (
    pathname === '/admin/dashboard' ||
    pathname === '/admin/courses' ||
    pathname === '/admin/enquiries' ||
    pathname === '/admin/settings'
  ) {
    await routeLoaders.adminDashboard()
  } else if (pathname === '/admin/events') {
    await routeLoaders.adminEvents()
  } else if (pathname === '/admin/placements') {
    await routeLoaders.adminPlacements()
  } else if (!pathname.startsWith('/admin')) {
    await routeLoaders.notFound()
  }
}
