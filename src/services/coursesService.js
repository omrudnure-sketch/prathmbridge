import { UPCOMING_EVENT_STATUSES } from '../constants/events.js'
import {
  COURSE_IMAGES_BUCKET,
  getSupabaseClient,
  getSupabaseConfigErrorMessage,
} from '../lib/supabaseClient.js'
import { mapDbCourseToUi } from '../lib/courseMapper.js'
import { createTtlCache } from '../utils/ttlCache.js'

const publishedCoursesCache = createTtlCache({ ttlMs: 60_000 })

export function invalidateCoursesCache() {
  publishedCoursesCache.invalidate()
}

export const ALLOWED_COURSE_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_COURSE_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB

const COURSE_LIST_COLUMNS =
  'id, title, slug, short_description, full_description, category, duration, eligibility, skill_level, course_image, technologies, learning_outcomes, featured, status, display_order, created_at, updated_at'

function requireClient() {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error(getSupabaseConfigErrorMessage())
  }
  return client
}

export function isStorageObjectPath(imagePath) {
  if (!imagePath || typeof imagePath !== 'string') return false
  const trimmed = imagePath.trim()
  return (
    Boolean(trimmed) &&
    !trimmed.startsWith('/') &&
    !trimmed.startsWith('http://') &&
    !trimmed.startsWith('https://')
  )
}

export function validateCourseImageFile(file) {
  if (!file) return 'No image file selected.'
  if (!ALLOWED_COURSE_IMAGE_TYPES.includes(file.type)) {
    return 'Unsupported image format. Please upload a PNG, JPG, or WebP image.'
  }
  if (file.size > MAX_COURSE_IMAGE_BYTES) {
    return 'Image exceeds the 5 MB limit. Please compress or choose a smaller file.'
  }
  return ''
}

function getFileExtension(file) {
  if (file.type === 'image/png') return 'png'
  if (file.type === 'image/webp') return 'webp'
  return 'jpg'
}

export async function uploadCourseImage(file) {
  const validationError = validateCourseImageFile(file)
  if (validationError) {
    throw new Error(validationError)
  }

  const supabase = requireClient()
  const uniqueId =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const objectPath = `courses/${uniqueId}.${getFileExtension(file)}`

  const { error } = await supabase.storage.from(COURSE_IMAGES_BUCKET).upload(objectPath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })

  if (error) {
    throw new Error(error.message || 'Failed to upload course image to Supabase Storage.')
  }

  return objectPath
}

export async function removeCourseImageIfStorage(imagePath) {
  if (!isStorageObjectPath(imagePath)) return
  const supabase = getSupabaseClient()
  if (!supabase) return
  await supabase.storage.from(COURSE_IMAGES_BUCKET).remove([imagePath.trim()]).catch(() => {})
}

/**
 * Public: Fetch all published courses ordered for the website catalogue.
 */
export async function fetchPublishedCourses({ force = false } = {}) {
  return publishedCoursesCache.getOrFetch(
    'list',
    async () => {
      const supabase = requireClient()
      const { data, error } = await supabase
        .from('courses')
        .select(COURSE_LIST_COLUMNS)
        .eq('status', 'published')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true })

      if (error) {
        throw new Error(error.message || 'Failed to load courses from Supabase.')
      }

      return (data || []).map((row) => mapDbCourseToUi(row))
    },
    { force }
  )
}

/**
 * Public: Fetch a single published course and its ordered modules by slug.
 */
export async function fetchPublishedCourseBySlug(slug, { force = false } = {}) {
  const cleanSlug = String(slug || '').trim().toLowerCase()
  if (!cleanSlug) return null

  return publishedCoursesCache.getOrFetch(
    `slug:${cleanSlug}`,
    async () => {
      const supabase = requireClient()
      const { data, error } = await supabase
        .from('courses')
        .select(`${COURSE_LIST_COLUMNS}, course_modules(*)`)
        .eq('slug', cleanSlug)
        .eq('status', 'published')
        .maybeSingle()

      if (error) {
        throw new Error(error.message || 'Failed to load course details from Supabase.')
      }

      if (!data) return null
      return mapDbCourseToUi(data)
    },
    { force }
  )
}

/**
 * Admin: Fetch all courses (draft & published) with nested modules.
 */
export async function fetchAdminCourses() {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('courses')
    .select(`${COURSE_LIST_COLUMNS}, course_modules(*)`)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    throw new Error(error.message || 'Failed to load courses.')
  }

  return (data || []).map((row) => mapDbCourseToUi(row))
}

/**
 * Admin: Fetch live Overview dashboard statistics and recent activity directly from Supabase.
 */
export async function fetchDashboardOverviewStats() {
  const supabase = requireClient()

  const [coursesResult, enquiriesResult, eventsResult] = await Promise.all([
    supabase
      .from('courses')
      .select('id, title, slug, category, status, course_image, display_order, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('enquiries')
      .select('id, full_name, email, course_name, status, created_at')
      .order('created_at', { ascending: false }),
    supabase
      .from('events')
      .select('id, title, slug, category, status, start_date, end_date, banner_url, is_featured, created_at')
      .order('created_at', { ascending: false }),
  ])

  if (coursesResult.error) {
    throw new Error(coursesResult.error.message || 'Failed to load course statistics.')
  }
  if (enquiriesResult.error) {
    throw new Error(enquiriesResult.error.message || 'Failed to load enquiry statistics.')
  }
  if (eventsResult.error) {
    throw new Error(eventsResult.error.message || 'Failed to load event statistics.')
  }

  const allCourses = coursesResult.data || []
  const allEnquiries = enquiriesResult.data || []
  const allEvents = eventsResult.data || []

  return {
    courseStats: {
      total: allCourses.length,
      published: allCourses.filter((c) => c.status === 'published').length,
      draft: allCourses.filter((c) => c.status === 'draft').length,
    },
    enquiryStats: {
      total: allEnquiries.length,
      newCount: allEnquiries.filter((e) => e.status === 'New').length,
      contacted: allEnquiries.filter((e) => e.status === 'Contacted').length,
      converted: allEnquiries.filter((e) => e.status === 'Converted').length,
      rejected: allEnquiries.filter((e) => e.status === 'Rejected').length,
    },
    eventStats: {
      total: allEvents.length,
      upcoming: allEvents.filter((e) => UPCOMING_EVENT_STATUSES.includes(e.status)).length,
      completed: allEvents.filter((e) => e.status === 'Completed').length,
      draft: allEvents.filter((e) => e.status === 'Draft').length,
    },
    recentCourses: allCourses.slice(0, 5),
    recentEnquiries: allEnquiries.slice(0, 5),
    recentEvents: allEvents.slice(0, 5),
  }
}

/**
 * Admin: Save (create or update) a course, sync its modules, and manage its Storage image safely.
 */
export async function saveCourseWithModules({
  courseId = null,
  previousImagePath = '',
  formValues,
  modules = [],
  pendingImageFile = null,
  removeExistingImage = false,
}) {
  const supabase = requireClient()

  let uploadedImagePath = null
  let nextImagePath = removeExistingImage ? null : previousImagePath?.trim() || null

  if (pendingImageFile) {
    uploadedImagePath = await uploadCourseImage(pendingImageFile)
    nextImagePath = uploadedImagePath
  }

  const coursePayload = {
    title: String(formValues.title || '').trim(),
    slug: String(formValues.slug || '').trim().toLowerCase(),
    short_description: String(formValues.shortDescription || '').trim(),
    full_description: String(formValues.fullDescription || '').trim(),
    category: String(formValues.category || '').trim(),
    duration: formValues.duration?.trim() ? formValues.duration.trim() : null,
    eligibility: String(formValues.eligibility || '').trim(),
    skill_level: String(formValues.skillLevel || 'Beginner to Intermediate').trim(),
    course_image: nextImagePath,
    technologies: (formValues.technologies || []).map((t) => String(t).trim()).filter(Boolean),
    learning_outcomes: {
      objectives: (formValues.learningObjectives || [])
        .map((item) => String(item).trim())
        .filter(Boolean),
      skills: (formValues.skillsGained || []).map((item) => String(item).trim()).filter(Boolean),
    },
    featured: Boolean(formValues.featured),
    status: formValues.status === 'published' ? 'published' : 'draft',
    display_order: Math.max(0, Number.parseInt(formValues.displayOrder ?? 0, 10) || 0),
  }

  try {
    let savedCourse
    if (courseId) {
      const { data, error } = await supabase
        .from('courses')
        .update(coursePayload)
        .eq('id', courseId)
        .select(COURSE_LIST_COLUMNS)
        .single()

      if (error) throw new Error(mapCourseWriteError(error))
      savedCourse = data
    } else {
      const { data, error } = await supabase
        .from('courses')
        .insert(coursePayload)
        .select(COURSE_LIST_COLUMNS)
        .single()

      if (error) throw new Error(mapCourseWriteError(error))
      savedCourse = data
    }

    // Sync course_modules cleanly
    const { data: existingModules, error: existingModErr } = await supabase
      .from('course_modules')
      .select('id')
      .eq('course_id', savedCourse.id)

    if (existingModErr) {
      throw new Error(existingModErr.message || 'Failed to load existing modules.')
    }

    const existingIds = new Set((existingModules || []).map((m) => m.id))
    const retainedIds = new Set(modules.filter((m) => m.id && existingIds.has(m.id)).map((m) => m.id))
    const idsToDelete = [...existingIds].filter((id) => !retainedIds.has(id))

    if (idsToDelete.length > 0) {
      const { error: deleteErr } = await supabase
        .from('course_modules')
        .delete()
        .in('id', idsToDelete)
      if (deleteErr) throw new Error(deleteErr.message || 'Failed to delete removed modules.')
    }

    for (let index = 0; index < modules.length; index += 1) {
      const mod = modules[index]
      const modulePayload = {
        course_id: savedCourse.id,
        module_title: String(mod.title || '').trim(),
        module_description: String(mod.description || '').trim(),
        lecture_topics: (mod.topics || []).map((t) => String(t).trim()).filter(Boolean),
        projects: {
          assignment: String(mod.assignment || '').trim(),
          items: (mod.projects || []).map((p) => String(p).trim()).filter(Boolean),
        },
        display_order: index + 1,
      }

      if (mod.id && existingIds.has(mod.id)) {
        const { error: updateErr } = await supabase
          .from('course_modules')
          .update(modulePayload)
          .eq('id', mod.id)
        if (updateErr) throw new Error(updateErr.message || 'Failed to update course module.')
      } else {
        const { error: insertErr } = await supabase.from('course_modules').insert(modulePayload)
        if (insertErr) throw new Error(insertErr.message || 'Failed to insert course module.')
      }
    }

    // Remove replaced/cleared Storage image only after DB mutations succeed
    if ((uploadedImagePath || removeExistingImage) && previousImagePath && previousImagePath !== nextImagePath) {
      await removeCourseImageIfStorage(previousImagePath)
    }

    const { data: refreshed, error: refreshErr } = await supabase
      .from('courses')
      .select(`${COURSE_LIST_COLUMNS}, course_modules(*)`)
      .eq('id', savedCourse.id)
      .single()

    invalidateCoursesCache()

    if (refreshErr) {
      return mapDbCourseToUi(savedCourse)
    }
    return mapDbCourseToUi(refreshed)
  } catch (err) {
    if (uploadedImagePath) {
      await removeCourseImageIfStorage(uploadedImagePath)
    }
    throw err
  }
}

function mapCourseWriteError(error) {
  if (error?.code === '23505') {
    return 'A course with this URL slug already exists. Please choose a unique slug.'
  }
  return error?.message || 'Unable to save course changes.'
}

export async function updateCourseStatus(courseId, status) {
  const supabase = requireClient()
  const nextStatus = status === 'published' ? 'published' : 'draft'
  const { data, error } = await supabase
    .from('courses')
    .update({ status: nextStatus })
    .eq('id', courseId)
    .select(`${COURSE_LIST_COLUMNS}, course_modules(*)`)
    .single()

  if (error) {
    throw new Error(error.message || 'Failed to update course status.')
  }

  invalidateCoursesCache()
  return mapDbCourseToUi(data)
}

export async function deleteCourseById(course) {
  const supabase = requireClient()
  const { error } = await supabase.from('courses').delete().eq('id', course.id)

  if (error) {
    throw new Error(error.message || 'Failed to delete course.')
  }

  invalidateCoursesCache()

  if (course.courseImage) {
    await removeCourseImageIfStorage(course.courseImage)
  }
}
