import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { AppContent } from './App.jsx'
import { getAllIndexableRoutes } from './data/seo.js'
import About from './pages/About.jsx'
import Courses from './pages/Courses.jsx'
import CourseDetail from './pages/CourseDetail.jsx'
import Events from './pages/Events.jsx'
import EventDetail from './pages/EventDetail.jsx'
import Placements from './pages/Placements.jsx'
import Apply from './pages/Apply.jsx'
import Contact from './pages/Contact.jsx'
import PrivacyPolicy from './pages/PrivacyPolicy.jsx'
import PlacementAssistancePolicy from './pages/PlacementAssistancePolicy.jsx'
import TermsAndConditions from './pages/TermsAndConditions.jsx'
import RefundPolicy from './pages/RefundPolicy.jsx'
import CookiePolicy from './pages/CookiePolicy.jsx'
import Licenses from './pages/Licenses.jsx'
import NotFound from './pages/NotFound.jsx'

const SERVER_PAGES = {
  About,
  Courses,
  CourseDetail,
  Events,
  EventDetail,
  Placements,
  Apply,
  Contact,
  PrivacyPolicy,
  PlacementAssistancePolicy,
  TermsAndConditions,
  RefundPolicy,
  CookiePolicy,
  Licenses,
  NotFound,
}

export { getAllIndexableRoutes }

export function getPrerenderRoutes(courses = [], events = []) {
  return [...getAllIndexableRoutes(courses, events).map((r) => r.path), '/404']
}

export function renderRoute(
  url,
  { siteUrl = '', initialCourses = null, initialEvents = null } = {}
) {
  let capturedSeo = null
  const onResolveSeo = (seo) => {
    capturedSeo = seo
  }

  const html = renderToString(
    createElement(
      StaticRouter,
      { location: url },
      createElement(AppContent, {
        onResolveSeo,
        siteUrl,
        initialCourses,
        initialEvents,
        serverPages: SERVER_PAGES,
      })
    )
  )

  return {
    html,
    seo: capturedSeo,
  }
}
