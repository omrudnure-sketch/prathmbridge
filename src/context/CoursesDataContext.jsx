import { useCallback, useEffect, useMemo, useState } from 'react'
import { CoursesDataContext } from '../hooks/usePublishedCourses'
import { mapDbCourseToUi } from '../lib/courseMapper'
import { isSupabaseConfigured } from '../lib/supabaseClient'
import { fetchPublishedCourses } from '../services/coursesService'

function normalizeInitialCourses(initialCourses) {
  if (!Array.isArray(initialCourses)) return null
  return initialCourses.map((c) => (c?.shortDescription !== undefined ? c : mapDbCourseToUi(c)))
}

export function CoursesDataProvider({ initialCourses = null, children }) {
  const preloaded = normalizeInitialCourses(initialCourses)
  const [courses, setCourses] = useState(() => preloaded || [])
  const [loading, setLoading] = useState(() => !preloaded)
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      setError(
        'Course catalogue is not connected yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.'
      )
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await fetchPublishedCourses({ force: true })
      setCourses(data)
    } catch (err) {
      setError(err.message || 'Unable to load courses right now. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let cancelled = false

    async function loadInitial() {
      if (!isSupabaseConfigured) {
        await Promise.resolve()
        if (!cancelled) {
          setLoading(false)
          setError(
            'Course catalogue is not connected yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.'
          )
        }
        return
      }
      try {
        const data = await fetchPublishedCourses()
        if (!cancelled) {
          setCourses(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load courses right now. Please try again.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadInitial()
    return () => {
      cancelled = true
    }
  }, [])

  const contextValue = useMemo(
    () => ({
      courses,
      loading,
      error,
      refetch,
    }),
    [courses, loading, error, refetch]
  )

  return (
    <CoursesDataContext.Provider value={contextValue}>
      {children}
    </CoursesDataContext.Provider>
  )
}
