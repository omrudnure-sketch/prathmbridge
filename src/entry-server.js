import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import { AppContent } from './App.jsx'
import { getAllIndexableRoutes } from './data/seo.js'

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
      createElement(AppContent, { onResolveSeo, siteUrl, initialCourses, initialEvents })
    )
  )

  return {
    html,
    seo: capturedSeo,
  }
}
