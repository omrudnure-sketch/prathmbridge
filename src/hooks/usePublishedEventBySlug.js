import { useCallback, useContext, useEffect, useState } from 'react'
import { EventsSsrContext } from '../context/EventsSsrContext.js'
import { mapDbEventToUi } from '../lib/eventMapper.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { fetchPublishedEventBySlug } from '../services/eventsService.js'

export function usePublishedEventBySlug(slug, initialEvent = null) {
  const ssrEvents = useContext(EventsSsrContext)
  const cleanSlug = String(slug || '').trim().toLowerCase()
  const ssrMatch = Array.isArray(ssrEvents)
    ? ssrEvents
        .map(mapDbEventToUi)
        .find((item) => item && item.slug === cleanSlug && item.status !== 'Draft') || null
    : null

  const matchedInitial =
    (initialEvent && initialEvent.slug === cleanSlug && initialEvent.status !== 'Draft'
      ? initialEvent
      : null) || ssrMatch

  const [event, setEvent] = useState(() => matchedInitial)
  const [loading, setLoading] = useState(() => !matchedInitial)
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    if (!cleanSlug) {
      setEvent(null)
      setLoading(false)
      setError('')
      return
    }

    if (!isSupabaseConfigured) {
      setEvent(null)
      setLoading(false)
      setError('Event details are unavailable until Supabase environment variables are configured.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await fetchPublishedEventBySlug(cleanSlug, { force: true })
      setEvent(data)
    } catch (err) {
      setError(err.message || 'Unable to load event details right now.')
    } finally {
      setLoading(false)
    }
  }, [cleanSlug])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let cancelled = false

    async function loadBySlug() {
      if (!cleanSlug) {
        await Promise.resolve()
        if (!cancelled) {
          setEvent(null)
          setLoading(false)
          setError('')
        }
        return
      }

      if (!isSupabaseConfigured) {
        await Promise.resolve()
        if (!cancelled) {
          setEvent(null)
          setLoading(false)
          setError(
            'Event details are unavailable until Supabase environment variables are configured.'
          )
        }
        return
      }

      try {
        const data = await fetchPublishedEventBySlug(cleanSlug)
        if (!cancelled) {
          setEvent(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load event details right now.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadBySlug()
    return () => {
      cancelled = true
    }
  }, [cleanSlug])

  return { event, loading, error, refetch }
}
