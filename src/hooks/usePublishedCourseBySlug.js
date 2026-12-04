import { useCallback, useEffect, useState } from 'react'
import { isSupabaseConfigured } from '../lib/supabaseClient'
import { fetchPublishedCourseBySlug } from '../services/coursesService'
import { usePublishedCourses } from './usePublishedCourses'

export function usePublishedCourseBySlug(slug) {
  const { courses } = usePublishedCourses()
  const cleanSlug = String(slug || '').trim().toLowerCase()

  const preloadedMatch = courses.find(
    (c) => c.slug === cleanSlug && Array.isArray(c.curriculum) && c.curriculum.length > 0
  )

  const [course, setCourse] = useState(() => preloadedMatch || null)
  const [loading, setLoading] = useState(() => !preloadedMatch)
  const [error, setError] = useState('')

  const refetch = useCallback(async () => {
    if (!cleanSlug) {
      setCourse(null)
      setLoading(false)
      setError('')
      return
    }

    if (!isSupabaseConfigured) {
      setCourse(null)
      setLoading(false)
      setError(
        'Course details are unavailable until Supabase environment variables are configured.'
      )
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await fetchPublishedCourseBySlug(cleanSlug, { force: true })
      setCourse(data)
    } catch (err) {
      setError(err.message || 'Unable to load course details right now.')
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
          setCourse(null)
          setLoading(false)
          setError('')
        }
        return
      }
      if (!isSupabaseConfigured) {
        await Promise.resolve()
        if (!cancelled) {
          setCourse(null)
          setLoading(false)
          setError(
            'Course details are unavailable until Supabase environment variables are configured.'
          )
        }
        return
      }
      try {
        const data = await fetchPublishedCourseBySlug(cleanSlug)
        if (!cancelled) {
          setCourse(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load course details right now.')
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

  return {
    course,
    loading,
    error,
    refetch,
  }
}
