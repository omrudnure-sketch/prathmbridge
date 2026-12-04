import { useCallback, useContext, useEffect, useState } from 'react'
import { EventsSsrContext } from '../context/EventsSsrContext.js'
import { mapDbEventToUi } from '../lib/eventMapper.js'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { fetchPublishedEvents } from '../services/eventsService.js'

export function usePublishedEvents() {
  const ssrEvents = useContext(EventsSsrContext)
  const preloaded = Array.isArray(ssrEvents)
    ? ssrEvents.map(mapDbEventToUi).filter((e) => e && e.status !== 'Draft')
    : null

  const [events, setEvents] = useState(() => preloaded || [])
  const [loading, setLoading] = useState(() => !preloaded)
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setEvents([])
      setLoading(false)
      setError('Events are unavailable until Supabase environment variables are configured.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await fetchPublishedEvents({ force: true })
      setEvents(data)
    } catch (err) {
      setError(err.message || 'Unable to load events right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let cancelled = false

    async function loadEvents() {
      if (!isSupabaseConfigured) {
        await Promise.resolve()
        if (!cancelled) {
          setEvents([])
          setLoading(false)
          setError('Events are unavailable until Supabase environment variables are configured.')
        }
        return
      }

      try {
        const data = await fetchPublishedEvents()
        if (!cancelled) {
          setEvents(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load events right now.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadEvents()
    return () => {
      cancelled = true
    }
  }, [])

  return { events, loading, error, refetch }
}
