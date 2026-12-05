import { resolvePlacementImageUrl } from './supabaseClient.js'

export const ALLOWED_PLACEMENT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_PLACEMENT_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

/**
 * Validate a selected image file before uploading to `placement-images`.
 * @param {File|null|undefined} file
 * @returns {{ valid: boolean, error: string }}
 */
export function validatePlacementImageFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' }
  }
  if (!ALLOWED_PLACEMENT_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, error: 'Student photo must be a JPG, PNG, or WebP image.' }
  }
  if (file.size > MAX_PLACEMENT_IMAGE_BYTES) {
    return { valid: false, error: 'Student photo must be 5 MB or smaller.' }
  }
  return { valid: true, error: '' }
}

/**
 * Validate Add / Edit Placement form inputs.
 * Photo is optional for drafts and required when publishing.
 */
export function validatePlacementForm(
  { name, description, hasPhoto },
  { targetStatus = 'draft' } = {}
) {
  const errors = {}
  const trimmedName = String(name || '').trim()
  const trimmedDesc = String(description || '').trim()

  if (trimmedName.length < 2 || trimmedName.length > 140) {
    errors.name = 'Student name must be between 2 and 140 characters.'
  }

  if (trimmedDesc.length < 5 || trimmedDesc.length > 1500) {
    errors.description = 'Description must be between 5 and 1500 characters.'
  }

  if (targetStatus === 'published' && !hasPhoto) {
    errors.photo = 'Please upload a student photo before publishing.'
  }

  return errors
}

/**
 * Transform a raw Supabase `placements` row into a clean UI object.
 */
export function mapDbPlacementToUi(row) {
  if (!row || typeof row !== 'object') return null

  const rawPhotoPath = String(row.photo_url || '').trim()
  return {
    id: row.id,
    name: String(row.name || '').trim(),
    description: String(row.description || '').trim(),
    photoPath: rawPhotoPath,
    photoUrl: rawPhotoPath ? resolvePlacementImageUrl(rawPhotoPath) : '',
    status: row.status === 'published' ? 'published' : 'draft',
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}
