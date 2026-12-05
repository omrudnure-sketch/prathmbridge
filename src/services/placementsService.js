import {
  PLACEMENT_IMAGES_BUCKET,
  getSupabaseClient,
  getSupabaseConfigErrorMessage,
} from '../lib/supabaseClient.js'
import { mapDbPlacementToUi, validatePlacementImageFile } from '../lib/placementMapper.js'
import { isStorageObjectPath } from './coursesService.js'
import { createTtlCache } from '../utils/ttlCache.js'

const publishedPlacementsCache = createTtlCache({ ttlMs: 60_000 })

const PLACEMENT_COLUMNS = 'id, name, description, photo_url, status, created_at, updated_at'

export function invalidatePlacementsCache() {
  publishedPlacementsCache.invalidate()
}

function requireClient() {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error(getSupabaseConfigErrorMessage())
  }
  return client
}

function getFileExtension(file) {
  if (file?.type === 'image/png') return 'png'
  if (file?.type === 'image/webp') return 'webp'
  return 'jpg'
}

function buildSafePhotoKey(file) {
  const ext = getFileExtension(file)
  const baseName = String(file?.name || 'student-photo')
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  const suffix = Math.random().toString(36).slice(2, 8)
  return `students/${Date.now()}-${baseName || 'student'}-${suffix}.${ext}`
}

/**
 * Public: Fetch all published placements (newest first).
 */
export async function fetchPublishedPlacements({ force = false } = {}) {
  return publishedPlacementsCache.getOrFetch(
    'list',
    async () => {
      const supabase = requireClient()
      const { data, error } = await supabase
        .from('placements')
        .select(PLACEMENT_COLUMNS)
        .eq('status', 'published')
        .order('created_at', { ascending: false })

      if (error) {
        throw new Error(error.message || 'Failed to load placement stories from Supabase.')
      }

      return (data || []).map((row) => mapDbPlacementToUi(row)).filter(Boolean)
    },
    { force }
  )
}

/**
 * Admin: Fetch all placements (drafts & published) from Supabase.
 */
export async function fetchAdminPlacements() {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('placements')
    .select(PLACEMENT_COLUMNS)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message || 'Failed to load placement records.')
  }

  return (data || []).map((row) => mapDbPlacementToUi(row)).filter(Boolean)
}

/**
 * Admin: Upload a student photo to the `placement-images` Storage bucket.
 * @returns {Promise<string>} Relative storage object path.
 */
export async function uploadPlacementImage(file) {
  const validation = validatePlacementImageFile(file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const supabase = requireClient()
  const objectPath = buildSafePhotoKey(file)
  const { error } = await supabase.storage
    .from(PLACEMENT_IMAGES_BUCKET)
    .upload(objectPath, file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: file.type,
    })

  if (error) {
    throw new Error(error.message || 'Student photo upload failed. Please verify admin permissions.')
  }

  return objectPath
}

/**
 * Admin: Remove a Storage object from `placement-images` when safe to do so.
 */
export async function removePlacementImageIfStorage(photoPath) {
  if (!isStorageObjectPath(photoPath)) return
  const supabase = requireClient()
  const { error } = await supabase.storage
    .from(PLACEMENT_IMAGES_BUCKET)
    .remove([photoPath.trim()])

  if (error) {
    console.warn('[placementsService] Unable to clean up placement photo:', error.message)
  }
}

/**
 * Admin: Create or update a placement record with automatic storage cleanup.
 */
export async function savePlacement({
  placementId = null,
  name,
  description,
  existingPhotoPath = '',
  removeExistingPhoto = false,
  imageFile = null,
  targetStatus = 'draft',
}) {
  const supabase = requireClient()
  const previousPhotoPath = String(existingPhotoPath || '').trim()
  let uploadedPhotoPath = null

  try {
    if (imageFile) {
      uploadedPhotoPath = await uploadPlacementImage(imageFile)
    }

    const nextPhotoPath = uploadedPhotoPath
      ? uploadedPhotoPath
      : removeExistingPhoto
        ? ''
        : previousPhotoPath

    const payload = {
      name: String(name || '').trim(),
      description: String(description || '').trim(),
      photo_url: nextPhotoPath || null,
      status: targetStatus === 'published' ? 'published' : 'draft',
    }

    let savedRow = null

    if (placementId) {
      const { data, error } = await supabase
        .from('placements')
        .update(payload)
        .eq('id', placementId)
        .select(PLACEMENT_COLUMNS)
        .single()

      if (error) {
        throw new Error(error.message || 'Failed to update placement record.')
      }
      savedRow = data
    } else {
      const { data, error } = await supabase
        .from('placements')
        .insert(payload)
        .select(PLACEMENT_COLUMNS)
        .single()

      if (error) {
        throw new Error(error.message || 'Failed to create placement record.')
      }
      savedRow = data
    }

    if (
      (uploadedPhotoPath || removeExistingPhoto) &&
      previousPhotoPath &&
      previousPhotoPath !== nextPhotoPath
    ) {
      await removePlacementImageIfStorage(previousPhotoPath)
    }

    invalidatePlacementsCache()
    return mapDbPlacementToUi(savedRow)
  } catch (err) {
    if (uploadedPhotoPath) {
      await removePlacementImageIfStorage(uploadedPhotoPath)
    }
    throw err
  }
}

/**
 * Admin: Toggle placement status between `draft` and `published`.
 */
export async function updatePlacementStatus(placementId, status) {
  const supabase = requireClient()
  const nextStatus = status === 'published' ? 'published' : 'draft'
  const { data, error } = await supabase
    .from('placements')
    .update({ status: nextStatus })
    .eq('id', placementId)
    .select(PLACEMENT_COLUMNS)
    .single()

  if (error) {
    throw new Error(error.message || 'Failed to update placement status.')
  }

  invalidatePlacementsCache()
  return mapDbPlacementToUi(data)
}

/**
 * Admin: Permanently delete a placement record and its stored photo.
 */
export async function deletePlacementById(placement) {
  const supabase = requireClient()
  const { error } = await supabase.from('placements').delete().eq('id', placement.id)

  if (error) {
    throw new Error(error.message || 'Failed to delete placement record.')
  }

  invalidatePlacementsCache()

  const photoRef = placement.photoPath || placement.photoUrl
  if (photoRef) {
    await removePlacementImageIfStorage(photoRef)
  }
}
