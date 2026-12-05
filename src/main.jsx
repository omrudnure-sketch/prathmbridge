import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { normalizePathname, preloadRouteForPath } from './routes/routeLoaders'

function readSsrState() {
  if (typeof document === 'undefined') {
    return { ssrPath: null, initialCourses: null, initialEvents: null }
  }

  const stateEl = document.getElementById('__PB_SSR_STATE__')
  if (stateEl?.textContent) {
    try {
      const parsed = JSON.parse(stateEl.textContent)
      return {
        ssrPath: typeof parsed?.ssrPath === 'string' ? parsed.ssrPath : null,
        initialCourses: Array.isArray(parsed?.courses) ? parsed.courses : null,
        initialEvents: Array.isArray(parsed?.events) ? parsed.events : null,
      }
    } catch {
      return { ssrPath: null, initialCourses: null, initialEvents: null }
    }
  }

  const legacyEl = document.getElementById('__PB_PRELOADED_COURSES__')
  if (legacyEl?.textContent) {
    try {
      const parsed = JSON.parse(legacyEl.textContent)
      return {
        ssrPath: null,
        initialCourses: Array.isArray(parsed) ? parsed : null,
        initialEvents: null,
      }
    } catch {
      return { ssrPath: null, initialCourses: null, initialEvents: null }
    }
  }

  return { ssrPath: null, initialCourses: null, initialEvents: null }
}

async function mountApp() {
  const rootElement = document.getElementById('root')
  const { ssrPath, initialCourses, initialEvents } = readSsrState()
  const currentPath = normalizePathname(window.location.pathname)

  await preloadRouteForPath(currentPath)

  const appTree = (
    <StrictMode>
      <App initialCourses={initialCourses} initialEvents={initialEvents} />
    </StrictMode>
  )

  const matchesSsrRoute = ssrPath !== null && normalizePathname(ssrPath) === currentPath
  if (rootElement.hasChildNodes() && matchesSsrRoute) {
    hydrateRoot(rootElement, appTree)
  } else {
    rootElement.innerHTML = ''
    createRoot(rootElement).render(appTree)
  }
}

mountApp()
