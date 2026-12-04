import {
  EVENT_IMAGES_BUCKET,
  getSupabaseClient,
  getSupabaseConfigErrorMessage,
} from '../lib/supabaseClient.js'
import {
  mapDbEventToUi,
  normalizeFaqItems,
  normalizeHighlightItems,
  normalizeResourceLinks,
  normalizeScheduleItems,
  slugifyEventTitle,
} from '../lib/eventMapper.js'
import { isSafeHttpUrl, validateEventImageFile } from '../lib/eventValidation.js'
import { isStorageObjectPath } from './coursesService.js'
import { createTtlCache } from '../utils/ttlCache.js'

const publishedEventsCache = createTtlCache({ ttlMs: 60_000 })

export function seedPublishedEventsCache(events) {
  if (Array.isArray(events) && events.length > 0) {
    publishedEventsCache.seed('list', events)
  }
}

export function seedPublishedEventBySlugCache(slug, eventObj) {
  const cleanSlug = String(slug || '').trim().toLowerCase()
  if (cleanSlug && eventObj) {
    publishedEventsCache.seed(`slug:${cleanSlug}`, eventObj)
  }
}

export function invalidateEventsCache() {
  publishedEventsCache.invalidate()
}

const EVENT_COLUMNS =
  'id, title, slug, short_description, description, category, banner_url, start_date, end_date, start_time, end_time, registration_deadline, venue, online_details, event_mode, eligibility, team_size, technologies, registration_url, organiser, contact_information, rules, schedule, faqs, is_featured, status, created_by, updated_by, created_at, updated_at'

const GALLERY_COLUMNS =
  'id, event_id, image_url, caption, display_order, is_published, created_at'

const RESULT_COLUMNS =
  'id, event_id, winner_name, position, description, display_order, is_published, created_at'

const OUTCOME_COLUMNS =
  'event_id, highlights, results_summary, resource_links, is_published, updated_at'

const EVENT_FULL_SELECT = `${EVENT_COLUMNS}, event_gallery(${GALLERY_COLUMNS}), event_results(${RESULT_COLUMNS}), event_outcomes(${OUTCOME_COLUMNS})`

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

function mapEventWriteError(error) {
  if (error?.code === '23505') {
    return 'An event with this URL slug already exists. Please choose a unique slug.'
  }
  return error?.message || 'Unable to save event changes.'
}

function sanitizeEventForPublicDisplay(mappedEvent) {
  if (!mappedEvent || mappedEvent.status === 'Draft') return null
  return {
    ...mappedEvent,
    gallery: (mappedEvent.gallery || []).filter((item) => item.isPublished),
    results: (mappedEvent.results || []).filter((item) => item.isPublished),
    outcomes: mappedEvent.outcomes?.isPublished
      ? mappedEvent.outcomes
      : {
          isPublished: false,
          highlights: [],
          resultsSummary: '',
          resourceLinks: [],
        },
  }
}

export async function uploadEventImage(file, folder = 'banners') {
  const validation = validateEventImageFile(file)
  if (!validation.valid) {
    throw new Error(validation.error)
  }

  const supabase = requireClient()
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const safeFolder = String(folder || 'banners').replace(/[^a-z0-9_-]/gi, '') || 'banners'
  const objectPath = `${safeFolder}/${uniqueId}.${getFileExtension(file)}`

  const { error } = await supabase.storage.from(EVENT_IMAGES_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })

  if (error) {
    throw new Error(error.message || 'Failed to upload event image to Supabase Storage.')
  }

  return objectPath
}

export async function removeEventImagesIfStorage(imagePaths = []) {
  const paths = [...new Set(imagePaths.filter(isStorageObjectPath).map((p) => p.trim()))]
  if (paths.length === 0) return
  const supabase = getSupabaseClient()
  if (!supabase) return
  await supabase.storage.from(EVENT_IMAGES_BUCKET).remove(paths).catch(() => {})
}

export async function fetchPublishedEvents({ force = false } = {}) {
  return publishedEventsCache.getOrFetch(
    'list',
    async () => {
      const supabase = requireClient()
      const { data, error } = await supabase
        .from('events')
        .select(EVENT_FULL_SELECT)
        .neq('status', 'Draft')
        .order('start_date', { ascending: true })
        .order('created_at', { ascending: false })

      if (error) {
        throw new Error(error.message || 'Failed to load events from Supabase.')
      }

      return (data || []).map(mapDbEventToUi).map(sanitizeEventForPublicDisplay).filter(Boolean)
    },
    { force }
  )
}

export async function fetchPublishedEventBySlug(slug, { force = false } = {}) {
  const cleanSlug = String(slug || '').trim().toLowerCase()
  if (!cleanSlug) return null

  return publishedEventsCache.getOrFetch(
    `slug:${cleanSlug}`,
    async () => {
      const supabase = requireClient()
      const { data, error } = await supabase
        .from('events')
        .select(EVENT_FULL_SELECT)
        .eq('slug', cleanSlug)
        .neq('status', 'Draft')
        .maybeSingle()

      if (error) {
        throw new Error(error.message || 'Failed to load event details from Supabase.')
      }

      if (!data) return null
      return sanitizeEventForPublicDisplay(mapDbEventToUi(data))
    },
    { force }
  )
}

export async function fetchAdminEvents() {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_FULL_SELECT)
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message || 'Failed to load admin events.')
  }

  return (data || []).map(mapDbEventToUi).filter(Boolean)
}

export async function fetchAdminEventById(eventId) {
  if (!eventId) return null
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('events')
    .select(EVENT_FULL_SELECT)
    .eq('id', eventId)
    .maybeSingle()

  if (error) {
    throw new Error(error.message || 'Failed to load event details.')
  }

  return data ? mapDbEventToUi(data) : null
}

export async function saveEventWithDetails({
  eventId = null,
  adminUserId = null,
  expectedUpdatedAt = null,
  payload,
  galleryItems = [],
  resultItems = [],
  outcomes = {},
  bannerFile = null,
  removeExistingBanner = false,
  previousBannerPath = '',
  removedGalleryPaths = [],
}) {
  const supabase = requireClient()
  const uploadedStoragePaths = []

  if (eventId && expectedUpdatedAt) {
    const { data: latestRow, error: checkErr } = await supabase
      .from('events')
      .select('id, updated_at')
      .eq('id', eventId)
      .maybeSingle()

    if (!checkErr && latestRow?.updated_at) {
      const serverMs = Date.parse(latestRow.updated_at)
      const expectedMs = Date.parse(expectedUpdatedAt)
      if (!Number.isNaN(serverMs) && !Number.isNaN(expectedMs) && serverMs > expectedMs) {
        throw new Error(
          'A newer saved version of this draft exists on the server. Refresh to load the latest version before overwriting.'
        )
      }
    }
  }

  let nextBannerPath = removeExistingBanner
    ? null
    : payload.banner_url
      ? String(payload.banner_url).trim()
      : null

  try {
    if (bannerFile) {
      const uploadedBanner = await uploadEventImage(bannerFile, 'banners')
      uploadedStoragePaths.push(uploadedBanner)
      nextBannerPath = uploadedBanner
    }

    const preparedGallery = []
    for (let index = 0; index < galleryItems.length; index += 1) {
      const item = galleryItems[index]
      let imagePath = String(item.rawImageUrl || item.image_url || '').trim()

      if (item.file) {
        const uploadedGalleryPath = await uploadEventImage(item.file, 'gallery')
        uploadedStoragePaths.push(uploadedGalleryPath)
        imagePath = uploadedGalleryPath
      }

      if (!imagePath) continue

      preparedGallery.push({
        id: item.id || null,
        image_url: imagePath,
        caption: String(item.caption || '').trim(),
        display_order: index + 1,
        is_published: Boolean(item.isPublished ?? item.is_published ?? false),
      })
    }

    const deadlineRaw = String(payload.registration_deadline || '').trim()
    const deadlineIso = deadlineRaw ? new Date(deadlineRaw).toISOString() : null
    const regUrlRaw = String(payload.registration_url || '').trim()
    const statusValue = String(payload.status || 'Draft').trim()
    const isDraft = statusValue === 'Draft'

    const trimmedTitle = String(payload.title || '').trim()
    const resolvedTitle = trimmedTitle || (isDraft ? 'Untitled Event Draft' : '')
    const baseSlug = slugifyEventTitle(payload.slug || resolvedTitle)
    const fallbackDraftSlug = `event-draft-${Date.now().toString(36)}`
    const resolvedSlug = baseSlug.length >= 2 ? baseSlug : isDraft ? fallbackDraftSlug : baseSlug

    const filteredValidResults = (Array.isArray(resultItems) ? resultItems : []).filter(
      (item) =>
        String(item.winnerName ?? item.winner_name ?? '').trim() &&
        String(item.position || '').trim()
    )

    const eventRowPayload = {
      title: resolvedTitle,
      slug: resolvedSlug,
      short_description: String(payload.short_description || '').trim(),
      description: String(payload.description || '').trim(),
      category: String(payload.category || '').trim() || (isDraft ? 'Hackathon' : ''),
      banner_url: nextBannerPath,
      start_date: String(payload.start_date || '').trim() || null,
      end_date: String(payload.end_date || '').trim() || null,
      start_time: String(payload.start_time || '').trim() || null,
      end_time: String(payload.end_time || '').trim() || null,
      registration_deadline: deadlineIso,
      venue: String(payload.venue || '').trim(),
      online_details: String(payload.online_details || '').trim(),
      event_mode: String(payload.event_mode || 'Online').trim(),
      eligibility: String(payload.eligibility || '').trim(),
      team_size: String(payload.team_size || '').trim(),
      technologies: Array.isArray(payload.technologies)
        ? payload.technologies.map((t) => String(t).trim()).filter(Boolean)
        : [],
      registration_url: isSafeHttpUrl(regUrlRaw) ? regUrlRaw : null,
      organiser: String(payload.organiser || '').trim(),
      contact_information: String(payload.contact_information || '').trim(),
      rules: String(payload.rules || '').trim(),
      schedule: normalizeScheduleItems(payload.schedule),
      faqs: normalizeFaqItems(payload.faqs),
      is_featured: Boolean(payload.is_featured),
      status: statusValue,
      ...(adminUserId && !eventId ? { created_by: adminUserId } : {}),
      ...(adminUserId ? { updated_by: adminUserId } : {}),
    }

    let savedEventRow
    if (eventId) {
      const { data, error } = await supabase
        .from('events')
        .update(eventRowPayload)
        .eq('id', eventId)
        .select(EVENT_COLUMNS)
        .single()
      if (error) throw new Error(mapEventWriteError(error))
      savedEventRow = data
    } else {
      const { data, error } = await supabase
        .from('events')
        .insert(eventRowPayload)
        .select(EVENT_COLUMNS)
        .single()
      if (error) throw new Error(mapEventWriteError(error))
      savedEventRow = data
    }

    const savedId = savedEventRow.id

    // Sync event_gallery
    const { data: existingGalleryRows, error: existingGalErr } = await supabase
      .from('event_gallery')
      .select('id, image_url')
      .eq('event_id', savedId)

    if (existingGalErr) {
      throw new Error(existingGalErr.message || 'Failed to sync existing gallery records.')
    }

    const existingGalleryIds = new Set((existingGalleryRows || []).map((g) => g.id))
    const retainedGalleryIds = new Set(
      preparedGallery.filter((g) => g.id && existingGalleryIds.has(g.id)).map((g) => g.id)
    )
    const deletedGalleryRows = (existingGalleryRows || []).filter(
      (g) => !retainedGalleryIds.has(g.id)
    )

    if (deletedGalleryRows.length > 0) {
      const { error: deleteGalErr } = await supabase
        .from('event_gallery')
        .delete()
        .in(
          'id',
          deletedGalleryRows.map((g) => g.id)
        )
      if (deleteGalErr) {
        throw new Error(deleteGalErr.message || 'Failed to delete removed gallery images.')
      }
    }

    for (const gal of preparedGallery) {
      const galPayload = {
        event_id: savedId,
        image_url: gal.image_url,
        caption: gal.caption,
        display_order: gal.display_order,
        is_published: gal.is_published,
      }
      if (gal.id && existingGalleryIds.has(gal.id)) {
        const { error: updErr } = await supabase
          .from('event_gallery')
          .update(galPayload)
          .eq('id', gal.id)
        if (updErr) throw new Error(updErr.message || 'Failed to update gallery image.')
      } else {
        const { error: insErr } = await supabase.from('event_gallery').insert(galPayload)
        if (insErr) throw new Error(insErr.message || 'Failed to add gallery image.')
      }
    }

    // Sync event_results
    const { data: existingResultRows, error: existingResErr } = await supabase
      .from('event_results')
      .select('id')
      .eq('event_id', savedId)

    if (existingResErr) {
      throw new Error(existingResErr.message || 'Failed to load existing event results.')
    }

    const existingResultIds = new Set((existingResultRows || []).map((r) => r.id))
    const retainedResultIds = new Set(
      filteredValidResults
        .filter((r) => r.id && existingResultIds.has(r.id))
        .map((r) => r.id)
    )
    const deletedResultIds = [...existingResultIds].filter((id) => !retainedResultIds.has(id))

    if (deletedResultIds.length > 0) {
      const { error: deleteResErr } = await supabase
        .from('event_results')
        .delete()
        .in('id', deletedResultIds)
      if (deleteResErr) throw new Error(deleteResErr.message || 'Failed to remove old winners.')
    }

    for (let index = 0; index < filteredValidResults.length; index += 1) {
      const item = filteredValidResults[index]
      const resPayload = {
        event_id: savedId,
        winner_name: String(item.winnerName ?? item.winner_name ?? '').trim(),
        position: String(item.position || '').trim(),
        description: String(item.description || '').trim(),
        display_order: index + 1,
        is_published: Boolean(item.isPublished ?? item.is_published ?? false),
      }
      if (item.id && existingResultIds.has(item.id)) {
        const { error: updResErr } = await supabase
          .from('event_results')
          .update(resPayload)
          .eq('id', item.id)
        if (updResErr) throw new Error(updResErr.message || 'Failed to update winner result.')
      } else {
        const { error: insResErr } = await supabase.from('event_results').insert(resPayload)
        if (insResErr) throw new Error(insResErr.message || 'Failed to save winner result.')
      }
    }

    // Sync event_outcomes
    const outcomePayload = {
      event_id: savedId,
      highlights: normalizeHighlightItems(outcomes.highlights),
      results_summary: String(outcomes.resultsSummary ?? outcomes.results_summary ?? '').trim(),
      resource_links: normalizeResourceLinks(outcomes.resourceLinks ?? outcomes.resource_links),
      is_published: Boolean(outcomes.isPublished ?? outcomes.is_published ?? false),
    }

    const { error: outcomeErr } = await supabase
      .from('event_outcomes')
      .upsert(outcomePayload, { onConflict: 'event_id' })

    if (outcomeErr) {
      throw new Error(outcomeErr.message || 'Failed to save event highlights and resources.')
    }

    // Cleanup replaced or deleted Storage assets after database updates succeed
    const cleanupPaths = [...removedGalleryPaths, ...deletedGalleryRows.map((g) => g.image_url)]
    if ((bannerFile || removeExistingBanner) && previousBannerPath && previousBannerPath !== nextBannerPath) {
      cleanupPaths.push(previousBannerPath)
    }
    await removeEventImagesIfStorage(cleanupPaths)

    const { data: refreshed, error: refreshErr } = await supabase
      .from('events')
      .select(EVENT_FULL_SELECT)
      .eq('id', savedId)
      .single()

    invalidateEventsCache()

    if (refreshErr) {
      return mapDbEventToUi(savedEventRow)
    }
    return mapDbEventToUi(refreshed)
  } catch (err) {
    await removeEventImagesIfStorage(uploadedStoragePaths)
    throw err
  }
}

export async function updateEventStatus(eventId, status) {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('events')
    .update({ status })
    .eq('id', eventId)
    .select(EVENT_FULL_SELECT)
    .single()

  if (error) {
    throw new Error(error.message || 'Failed to update event status.')
  }

  invalidateEventsCache()
  return mapDbEventToUi(data)
}

export async function deleteEventById(eventObj) {
  const supabase = requireClient()
  const pathsToRemove = []

  if (eventObj?.rawBannerUrl) {
    pathsToRemove.push(eventObj.rawBannerUrl)
  }
  if (Array.isArray(eventObj?.gallery)) {
    for (const item of eventObj.gallery) {
      if (item?.rawImageUrl) {
        pathsToRemove.push(item.rawImageUrl)
      }
    }
  }

  const { error } = await supabase.from('events').delete().eq('id', eventObj.id)
  if (error) {
    throw new Error(error.message || 'Failed to delete event.')
  }

  invalidateEventsCache()

  await removeEventImagesIfStorage(pathsToRemove)
}
