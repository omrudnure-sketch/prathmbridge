import {
  ALLOWED_EVENT_IMAGE_TYPES,
  EVENT_MODES,
  EVENT_STATUSES,
  MAX_EVENT_IMAGE_BYTES,
} from '../constants/events.js'

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/
const HHMM_REGEX = /^\d{2}:\d{2}$/

export function isSafeHttpUrl(value) {
  const trimmed = String(value || '').trim()
  if (!trimmed || !/^https?:\/\//i.test(trimmed)) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export function validateEventImageFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select an image file.' }
  }
  if (!ALLOWED_EVENT_IMAGE_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only PNG, JPG, and WebP images are allowed.' }
  }
  if (file.size > MAX_EVENT_IMAGE_BYTES) {
    return { valid: false, error: 'Image size must be 5 MB or smaller.' }
  }
  return { valid: true, error: '' }
}

function isValidCalendarDate(dateText) {
  if (!ISO_DATE_REGEX.test(dateText)) return false
  const [y, m, d] = dateText.split('-').map(Number)
  const parsed = new Date(Date.UTC(y, m - 1, d))
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  )
}

export function validateEventResultItem(item) {
  const winnerName = String(item?.winner_name ?? item?.winnerName ?? '').trim()
  const position = String(item?.position ?? '').trim()
  const description = String(item?.description ?? '').trim()

  if (!winnerName || winnerName.length > 180) {
    return 'Winner or team name is required (max 180 characters).'
  }
  if (!position || position.length > 100) {
    return 'Winning position or award title is required (max 100 characters).'
  }
  if (description.length > 1000) {
    return 'Winner project description must be 1000 characters or less.'
  }
  return ''
}

export function validateResourceLinkItem(item) {
  const label = String(item?.label || '').trim()
  const url = String(item?.url || '').trim()
  if (!label || label.length > 120) {
    return 'Resource link label is required (max 120 characters).'
  }
  if (!isSafeHttpUrl(url)) {
    return 'Resource links must be valid http:// or https:// URLs.'
  }
  return ''
}

export function validateEventForm(payload = {}, { isDraft = false } = {}) {
  const errors = {}

  const title = String(payload.title || '').trim()
  if (!isDraft && (title.length < 2 || title.length > 180)) {
    errors.title = 'Event title must be between 2 and 180 characters.'
  } else if (isDraft && title.length > 180) {
    errors.title = 'Event title must be 180 characters or fewer.'
  }

  const slug = String(payload.slug || '').trim().toLowerCase()
  if (!isDraft && (!slug || !SLUG_REGEX.test(slug) || slug.length < 2 || slug.length > 180)) {
    errors.slug = 'Use lowercase letters, numbers, and hyphens only (2-180 chars).'
  } else if (isDraft && slug && (!SLUG_REGEX.test(slug) || slug.length > 180)) {
    errors.slug = 'Slug may only contain lowercase letters, numbers, and hyphens (max 180 chars).'
  }

  const shortDescription = String(payload.short_description || '').trim()
  if (!isDraft && (shortDescription.length < 5 || shortDescription.length > 500)) {
    errors.short_description = 'Short description must be between 5 and 500 characters.'
  } else if (isDraft && shortDescription.length > 500) {
    errors.short_description = 'Short description must be 500 characters or fewer.'
  }

  const description = String(payload.description || '').trim()
  if (!isDraft && (description.length < 10 || description.length > 12000)) {
    errors.description = 'Full description must be between 10 and 12,000 characters.'
  } else if (isDraft && description.length > 12000) {
    errors.description = 'Full description must be 12,000 characters or fewer.'
  }

  const category = String(payload.category || '').trim()
  if (!isDraft && (category.length < 2 || category.length > 100)) {
    errors.category = 'Please choose or enter an event category (2-100 chars).'
  } else if (isDraft && category.length > 100) {
    errors.category = 'Event category must be 100 characters or fewer.'
  }

  const eventMode = String(payload.event_mode || 'Online').trim()
  if (!EVENT_MODES.includes(eventMode)) {
    errors.event_mode = 'Event mode must be Online, Offline, or Hybrid.'
  }

  const status = String(payload.status || 'Draft').trim()
  if (!EVENT_STATUSES.includes(status)) {
    errors.status = 'Invalid event status selected.'
  }

  const startDate = String(payload.start_date || '').trim()
  const endDate = String(payload.end_date || '').trim()
  if (!isDraft && (!startDate || !isValidCalendarDate(startDate))) {
    errors.start_date = 'Please provide a valid start date.'
  } else if (startDate && !isValidCalendarDate(startDate)) {
    errors.start_date = 'Please provide a valid start date.'
  }

  if (endDate) {
    if (!isValidCalendarDate(endDate)) {
      errors.end_date = 'Please provide a valid end date.'
    } else if (startDate && isValidCalendarDate(startDate) && endDate < startDate) {
      errors.end_date = 'End date must be on or after the start date.'
    }
  }

  const startTime = String(payload.start_time || '').trim()
  const endTime = String(payload.end_time || '').trim()
  if (startTime.length > 40) {
    errors.start_time = 'Start time must be 40 characters or fewer.'
  }
  if (endTime.length > 40) {
    errors.end_time = 'End time must be 40 characters or fewer.'
  }
  if (
    !errors.end_time &&
    (!endDate || endDate === startDate) &&
    HHMM_REGEX.test(startTime) &&
    HHMM_REGEX.test(endTime) &&
    endTime < startTime
  ) {
    errors.end_time = 'End time must be after start time on single-day events.'
  }

  const deadline = String(payload.registration_deadline || '').trim()
  if (deadline && Number.isNaN(Date.parse(deadline))) {
    errors.registration_deadline = 'Please provide a valid registration deadline date and time.'
  }

  const registrationUrl = String(payload.registration_url || '').trim()
  if (registrationUrl && !isSafeHttpUrl(registrationUrl)) {
    errors.registration_url = 'Registration URL must start with http:// or https://.'
  }

  if (String(payload.venue || '').length > 400) {
    errors.venue = 'Venue must be 400 characters or fewer.'
  }
  if (String(payload.online_details || '').length > 600) {
    errors.online_details = 'Online details must be 600 characters or fewer.'
  }
  if (String(payload.organiser || '').length > 200) {
    errors.organiser = 'Organiser name must be 200 characters or fewer.'
  }
  if (String(payload.contact_information || '').length > 400) {
    errors.contact_information = 'Contact information must be 400 characters or fewer.'
  }
  if (String(payload.eligibility || '').length > 400) {
    errors.eligibility = 'Eligibility must be 400 characters or fewer.'
  }
  if (String(payload.team_size || '').length > 120) {
    errors.team_size = 'Team size must be 120 characters or fewer.'
  }
  if (String(payload.rules || '').length > 8000) {
    errors.rules = 'Rules and guidelines must be 8,000 characters or fewer.'
  }

  if (!isDraft && Array.isArray(payload.schedule)) {
    const hasInvalidSchedule = payload.schedule.some((item) => {
      const hasAny = String(item?.day || item?.time || item?.description || '').trim()
      return hasAny && !String(item?.title || '').trim()
    })
    if (hasInvalidSchedule) {
      errors.schedule = 'Each schedule entry must include a session title.'
    }
  }

  if (!isDraft && Array.isArray(payload.faqs)) {
    const hasInvalidFaq = payload.faqs.some((item) => {
      const q = String(item?.question || '').trim()
      const a = String(item?.answer || '').trim()
      return (q && !a) || (!q && a)
    })
    if (hasInvalidFaq) {
      errors.faqs = 'Each FAQ must include both a question and an answer.'
    }
  }

  if (!isDraft && Array.isArray(payload.results)) {
    for (const item of payload.results) {
      const err = validateEventResultItem(item)
      if (err) {
        errors.results = err
        break
      }
    }
  }

  if (Array.isArray(payload.resource_links)) {
    for (const item of payload.resource_links) {
      if (isDraft && !String(item?.label || '').trim() && !String(item?.url || '').trim()) {
        continue
      }
      const err = validateResourceLinkItem(item)
      if (err) {
        errors.resource_links = err
        break
      }
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}
