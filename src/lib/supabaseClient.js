import { createClient } from '@supabase/supabase-js'

export const COURSE_IMAGES_BUCKET = 'course-images'
export const EVENT_IMAGES_BUCKET = 'event-images'
export const PLACEMENT_IMAGES_BUCKET = 'placement-images'

const rawUrl = import.meta.env?.VITE_SUPABASE_URL?.trim() || ''
const rawPublishableKey = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || ''

export const isSupabaseConfigured = Boolean(rawUrl && rawPublishableKey)

let browserClient = null

/**
 * Returns the singleton browser Supabase client when environment variables are configured.
 * Returns null safely during Node SSR prerendering or when configuration is incomplete.
 */
export function getSupabaseClient() {
  if (typeof window === 'undefined' || !isSupabaseConfigured) {
    return null
  }

  if (!browserClient) {
    browserClient = createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }

  return browserClient
}

/**
 * Returns an isolated non-persisted Supabase Auth client for verifying a user's
 * current password without altering the active browser session or triggering auth listeners.
 */
export function createEphemeralSupabaseClient() {
  if (typeof window === 'undefined' || !isSupabaseConfigured) {
    return null
  }

  const memoryStore = new Map()
  return createClient(rawUrl, rawPublishableKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: 'pb-reauth-ephemeral',
      storage: {
        getItem: (key) => memoryStore.get(key) ?? null,
        setItem: (key, value) => memoryStore.set(key, value),
        removeItem: (key) => memoryStore.delete(key),
      },
    },
  })
}

/**
 * Resolves a stored bucket image value (public static path, external URL, or Storage object path)
 * into a displayable URL.
 */
export function resolveStorageImageUrl(bucketName, imageValue) {
  if (!imageValue || typeof imageValue !== 'string') {
    return ''
  }

  const trimmed = imageValue.trim()
  if (!trimmed) return ''

  if (
    (trimmed.startsWith('/') && !trimmed.startsWith('//')) ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://')
  ) {
    return trimmed
  }

  const client = getSupabaseClient()
  if (client) {
    const { data } = client.storage.from(bucketName).getPublicUrl(trimmed)
    if (data?.publicUrl) {
      return data.publicUrl
    }
  }

  if (rawUrl) {
    const normalizedBase = rawUrl.replace(/\/+$/, '')
    const normalizedPath = trimmed.replace(/^\/+/, '')
    return `${normalizedBase}/storage/v1/object/public/${bucketName}/${normalizedPath}`
  }

  return ''
}

export function resolveCourseImageUrl(courseImage) {
  return resolveStorageImageUrl(COURSE_IMAGES_BUCKET, courseImage)
}

export function resolveEventImageUrl(eventImage) {
  return resolveStorageImageUrl(EVENT_IMAGES_BUCKET, eventImage)
}

export function resolvePlacementImageUrl(placementImage) {
  return resolveStorageImageUrl(PLACEMENT_IMAGES_BUCKET, placementImage)
}

export function getSupabaseConfigErrorMessage() {
  return 'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to your .env file.'
}
