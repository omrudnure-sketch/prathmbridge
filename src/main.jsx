import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

function readPreloadedCourses() {
  if (typeof document === 'undefined') return null
  const el = document.getElementById('__PB_PRELOADED_COURSES__')
  if (!el || !el.textContent) return null
  try {
    const parsed = JSON.parse(el.textContent)
    return Array.isArray(parsed) ? parsed : null
  } catch {
    return null
  }
}

const rootElement = document.getElementById('root')
const initialCourses = readPreloadedCourses()

const appTree = (
  <StrictMode>
    <App initialCourses={initialCourses} />
  </StrictMode>
)

if (rootElement.hasChildNodes()) {
  hydrateRoot(rootElement, appTree)
} else {
  createRoot(rootElement).render(appTree)
}
