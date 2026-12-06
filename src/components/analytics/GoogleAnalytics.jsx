import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/i

function isAnalyticsAllowed() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (navigator.doNotTrack === '1' || window.doNotTrack === '1') return false
  return true
}

/**
 * Privacy-safe, single-instance Google Analytics 4 tracker for React Router.
 * Loads zero external scripts unless a valid `VITE_GA4_MEASUREMENT_ID` is configured,
 * respects Do Not Track, and never fires on `/admin` routes.
 */
export function GoogleAnalytics() {
  const location = useLocation()
  const rawId = import.meta.env?.VITE_GA4_MEASUREMENT_ID
  const measurementId = typeof rawId === 'string' ? rawId.trim() : ''
  const isValidId = MEASUREMENT_ID_PATTERN.test(measurementId)

  useEffect(() => {
    if (!isValidId || !isAnalyticsAllowed()) return undefined

    if (!window.dataLayer) {
      window.dataLayer = []
    }
    if (!window.gtag) {
      window.gtag = function gtag() {
        window.dataLayer.push(arguments)
      }
      window.gtag('js', new Date())
      window.gtag('config', measurementId, {
        send_page_view: false,
        anonymize_ip: true,
      })
    }

    const existingScript = document.querySelector(
      `script[src^="https://www.googletagmanager.com/gtag/js?id="]`
    )
    if (!existingScript) {
      const script = document.createElement('script')
      script.async = true
      script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`
      document.head.appendChild(script)
    }
    return undefined
  }, [isValidId, measurementId])

  useEffect(() => {
    if (!isValidId || !isAnalyticsAllowed()) return
    const pathname = location.pathname || '/'
    if (pathname.startsWith('/admin')) return
    if (typeof window.gtag !== 'function') return

    // Send only clean pathname + title; never capture auth fragments or form query inputs
    window.gtag('event', 'page_view', {
      page_path: pathname,
      page_location: `${window.location.origin}${pathname}`,
      page_title: document.title,
    })
  }, [isValidId, location.pathname])

  return null
}
