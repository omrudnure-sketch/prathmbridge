import { PAST_EVENT_STATUSES, UPCOMING_EVENT_STATUSES } from '../constants/events.js'
import { isSafeHttpUrl } from './eventValidation.js'
import { resolveEventImageUrl } from './supabaseClient.js'

export function slugifyEventTitle(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 160)
}

function normalizeStringArray(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') {
        return String(item.title || item.name || item.label || '').trim()
      }
      return ''
    })
    .filter(Boolean)
}

export function normalizeScheduleItems(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null
      const title = String(item.title || '').trim()
      if (!title) return null
      return {
        id: item.id || `sched-${index + 1}`,
        day: String(item.day || '').trim(),
        time: String(item.time || '').trim(),
        title,
        description: String(item.description || '').trim(),
      }
    })
    .filter(Boolean)
}

export function normalizeFaqItems(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null
      const question = String(item.question || '').trim()
      const answer = String(item.answer || '').trim()
      if (!question || !answer) return null
      return {
        id: item.id || `faq-${index + 1}`,
        question,
        answer,
      }
    })
    .filter(Boolean)
}

export function normalizeHighlightItems(raw) {
  return normalizeStringArray(raw)
}

export function normalizeResourceLinks(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .map((item, index) => {
      if (!item || typeof item !== 'object') return null
      const label = String(item.label || item.title || '').trim()
      const url = String(item.url || '').trim()
      if (!label || !isSafeHttpUrl(url)) return null
      return {
        id: item.id || `res-${index + 1}`,
        label,
        url,
      }
    })
    .filter(Boolean)
}

export function mapDbGalleryItemToUi(item, index = 0) {
  const rawImage = String(item?.image_url || '').trim()
  return {
    id: item?.id || `gallery-${index + 1}`,
    eventId: item?.event_id || null,
    rawImageUrl: rawImage,
    imageUrl: resolveEventImageUrl(rawImage),
    caption: String(item?.caption || '').trim(),
    displayOrder: Number.isFinite(Number(item?.display_order)) ? Number(item.display_order) : index + 1,
    isPublished: Boolean(item?.is_published),
    createdAt: item?.created_at || null,
  }
}

export function mapDbResultItemToUi(item, index = 0) {
  return {
    id: item?.id || `result-${index + 1}`,
    eventId: item?.event_id || null,
    winnerName: String(item?.winner_name || '').trim(),
    position: String(item?.position || '').trim(),
    description: String(item?.description || '').trim(),
    displayOrder: Number.isFinite(Number(item?.display_order)) ? Number(item.display_order) : index + 1,
    isPublished: Boolean(item?.is_published),
    createdAt: item?.created_at || null,
  }
}

export function mapDbEventToUi(row) {
  if (!row) return null

  const rawGallery = Array.isArray(row.event_gallery) ? row.event_gallery : []
  const gallery = [...rawGallery]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map(mapDbGalleryItemToUi)
    .filter((item) => Boolean(item.imageUrl))

  const rawResults = Array.isArray(row.event_results) ? row.event_results : []
  const results = [...rawResults]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map(mapDbResultItemToUi)
    .filter((item) => Boolean(item.winnerName && item.position))

  const rawOutcome = Array.isArray(row.event_outcomes)
    ? row.event_outcomes[0] || null
    : row.event_outcomes || null

  const outcomesPublished = Boolean(rawOutcome?.is_published)
  const highlights = normalizeHighlightItems(rawOutcome?.highlights)
  const resultsSummary = String(rawOutcome?.results_summary || '').trim()
  const resourceLinks = normalizeResourceLinks(rawOutcome?.resource_links)

  const rawBanner = row.banner_url ? String(row.banner_url).trim() : ''
  const resolvedBanner = rawBanner ? resolveEventImageUrl(rawBanner) : ''

  return {
    id: row.id,
    title: String(row.title || '').trim(),
    slug: String(row.slug || '').trim(),
    shortDescription: String(row.short_description || '').trim(),
    description: String(row.description || '').trim(),
    category: String(row.category || 'Hackathon').trim(),
    rawBannerUrl: rawBanner,
    bannerUrl: resolvedBanner,
    startDate: row.start_date || '',
    endDate: row.end_date || '',
    startTime: row.start_time ? String(row.start_time).trim() : '',
    endTime: row.end_time ? String(row.end_time).trim() : '',
    registrationDeadline: row.registration_deadline || '',
    venue: String(row.venue || '').trim(),
    onlineDetails: String(row.online_details || '').trim(),
    eventMode: String(row.event_mode || 'Online').trim(),
    eligibility: String(row.eligibility || '').trim(),
    teamSize: String(row.team_size || '').trim(),
    technologies: normalizeStringArray(row.technologies),
    registrationUrl: isSafeHttpUrl(row.registration_url) ? String(row.registration_url).trim() : '',
    rawRegistrationUrl: row.registration_url ? String(row.registration_url).trim() : '',
    organiser: String(row.organiser || '').trim(),
    contactInformation: String(row.contact_information || '').trim(),
    rules: String(row.rules || '').trim(),
    schedule: normalizeScheduleItems(row.schedule),
    faqs: normalizeFaqItems(row.faqs),
    isFeatured: Boolean(row.is_featured),
    status: String(row.status || 'Draft'),
    gallery,
    results,
    outcomes: {
      isPublished: outcomesPublished,
      highlights,
      resultsSummary,
      resourceLinks,
    },
    createdBy: row.created_by || null,
    updatedBy: row.updated_by || null,
    createdAt: row.created_at || null,
    updatedAt: row.updated_at || null,
  }
}

function parseDateBoundary(dateText, endOfDay = false) {
  if (!dateText || !/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return null
  const iso = `${dateText}T${endOfDay ? '23:59:59.999' : '00:00:00.000'}`
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? null : ms
}

export function getSuggestedStatusFromDates(eventLike, referenceNow = new Date()) {
  if (!eventLike) return null
  const status = String(eventLike.status || 'Draft')
  if (status === 'Draft' || status === 'Cancelled') {
    return null
  }

  const nowMs = referenceNow instanceof Date ? referenceNow.getTime() : Date.parse(referenceNow)
  if (Number.isNaN(nowMs)) return null

  const startDate = eventLike.startDate ?? eventLike.start_date
  const endDate = (eventLike.endDate ?? eventLike.end_date) || startDate
  const deadlineRaw = eventLike.registrationDeadline ?? eventLike.registration_deadline

  const startMs = parseDateBoundary(startDate, false)
  const endMs = parseDateBoundary(endDate, true)

  if (endMs !== null && nowMs > endMs && status !== 'Completed') {
    return {
      suggestedStatus: 'Completed',
      reason: 'Scheduled end date has passed.',
    }
  }

  if (
    startMs !== null &&
    endMs !== null &&
    nowMs >= startMs &&
    nowMs <= endMs &&
    status !== 'Ongoing' &&
    status !== 'Completed'
  ) {
    return {
      suggestedStatus: 'Ongoing',
      reason: 'Current date falls inside the scheduled event dates.',
    }
  }

  if (deadlineRaw) {
    const deadlineMs = Date.parse(deadlineRaw)
    if (!Number.isNaN(deadlineMs) && nowMs > deadlineMs && status === 'Registration Open') {
      return {
        suggestedStatus: 'Registration Closed',
        reason: 'Registration deadline has passed.',
      }
    }
  }

  return null
}

export function getRegistrationAvailability(eventObj, referenceNow = new Date()) {
  if (!eventObj) {
    return { isOpen: false, label: 'Unavailable', reason: 'Event data missing.' }
  }

  const status = eventObj.status
  const safeUrl = isSafeHttpUrl(eventObj.registrationUrl ?? eventObj.registration_url)

  if (status === 'Cancelled') {
    return { isOpen: false, label: 'Event Cancelled', reason: 'This event was cancelled.' }
  }
  if (status === 'Completed') {
    return { isOpen: false, label: 'Event Completed', reason: 'This event has already concluded.' }
  }
  if (status === 'Registration Closed') {
    return { isOpen: false, label: 'Registration Closed', reason: 'Registrations are closed.' }
  }
  if (status === 'Draft') {
    return { isOpen: false, label: 'Draft Preview', reason: 'Unpublished preview event.' }
  }

  const deadlineRaw = eventObj.registrationDeadline ?? eventObj.registration_deadline
  const nowMs = referenceNow instanceof Date ? referenceNow.getTime() : Date.parse(referenceNow)
  const deadlineMs = deadlineRaw ? Date.parse(deadlineRaw) : Number.NaN
  const deadlinePassed = !Number.isNaN(deadlineMs) && !Number.isNaN(nowMs) && nowMs > deadlineMs

  // Respect explicit admin override when status is manually set to 'Registration Open'.
  if (deadlinePassed && status !== 'Registration Open') {
    return {
      isOpen: false,
      label: 'Registration Closed',
      reason: 'Registration deadline has passed.',
    }
  }

  if (!safeUrl) {
    return {
      isOpen: false,
      label: status === 'Upcoming' ? 'Registration Opening Soon' : 'Registration Link Unavailable',
      reason: 'Registration URL has not been supplied yet.',
    }
  }

  return {
    isOpen: true,
    label: 'Register Now',
    reason: '',
  }
}

export function splitEventsForPublicView(events = []) {
  const published = events.filter((item) => item && item.status !== 'Draft')

  const featuredEvents = published
    .filter((item) => item.isFeatured)
    .sort((a, b) => {
      const aPast = PAST_EVENT_STATUSES.includes(a.status) || a.status === 'Cancelled'
      const bPast = PAST_EVENT_STATUSES.includes(b.status) || b.status === 'Cancelled'
      if (aPast !== bPast) return aPast ? 1 : -1
      return String(a.startDate).localeCompare(String(b.startDate))
    })

  const upcomingEvents = published
    .filter((item) => UPCOMING_EVENT_STATUSES.includes(item.status))
    .sort((a, b) => String(a.startDate).localeCompare(String(b.startDate)))

  const pastEvents = published
    .filter((item) => PAST_EVENT_STATUSES.includes(item.status))
    .sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))

  return {
    published,
    featuredEvents,
    upcomingEvents,
    pastEvents,
  }
}

const DATE_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const DATETIME_FORMATTER = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

function parseDateOnlyLocal(dateText) {
  if (!dateText || !/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return null
  const [y, m, d] = dateText.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function formatEventDateRange(startDate, endDate) {
  const startObj = parseDateOnlyLocal(startDate)
  if (!startObj) return 'Date TBA'
  const startLabel = DATE_FORMATTER.format(startObj)
  if (!endDate || endDate === startDate) return startLabel
  const endObj = parseDateOnlyLocal(endDate)
  if (!endObj) return startLabel
  return `${startLabel} – ${DATE_FORMATTER.format(endObj)}`
}

export function formatTimeDisplay(timeStr) {
  const raw = String(timeStr || '').trim()
  if (!raw) return ''
  const match = /^(\d{1,2}):(\d{2})$/.exec(raw)
  if (!match) return raw
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59) return raw
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const displayHour = hours % 12 || 12
  return `${displayHour}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export function formatEventTimeRange(startTime, endTime) {
  const s = formatTimeDisplay(startTime)
  const e = formatTimeDisplay(endTime)
  if (s && e) return `${s} – ${e}`
  return s || e || ''
}

export function formatEventDeadline(deadlineIso) {
  if (!deadlineIso) return ''
  const parsed = new Date(deadlineIso)
  if (Number.isNaN(parsed.getTime())) return ''
  return DATETIME_FORMATTER.format(parsed)
}

export function toDatetimeLocalInputValue(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}
