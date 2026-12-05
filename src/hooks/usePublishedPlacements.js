import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabaseClient.js'
import { fetchPublishedPlacements } from '../services/placementsService.js'

export function usePublishedPlacements() {
  const [placements, setPlacements] = useState([])
  const [loading, setLoading] = useState(() =>
    typeof window !== 'undefined' ? isSupabaseConfigured : false
  )
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setPlacements([])
      setLoading(false)
      setError('Placement records are unavailable until Supabase environment variables are configured.')
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await fetchPublishedPlacements({ force: true })
      setPlacements(data)
    } catch (err) {
      setError(err.message || 'Unable to load placement stories right now.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let cancelled = false

    async function loadPlacements() {
      if (!isSupabaseConfigured) {
        await Promise.resolve()
        if (!cancelled) {
          setPlacements([])
          setLoading(false)
          setError('')
        }
        return
      }

      try {
        const data = await fetchPublishedPlacements()
        if (!cancelled) {
          setPlacements(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load placement stories right now.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadPlacements()
    return () => {
      cancelled = true
    }
  }, [])

  return { placements, loading, error, refetch }
}
