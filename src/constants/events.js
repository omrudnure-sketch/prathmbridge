export const EVENT_CATEGORIES = [
  'Hackathon',
  'Workshop',
  'Webinar',
  'Tech Talk',
  'Competition',
  'Bootcamp',
]

export const EVENT_MODES = ['Online', 'Offline', 'Hybrid']

export const EVENT_STATUSES = [
  'Draft',
  'Upcoming',
  'Registration Open',
  'Registration Closed',
  'Ongoing',
  'Completed',
  'Cancelled',
]

export const PUBLIC_EVENT_STATUSES = [
  'Upcoming',
  'Registration Open',
  'Registration Closed',
  'Ongoing',
  'Completed',
  'Cancelled',
]

export const UPCOMING_EVENT_STATUSES = [
  'Upcoming',
  'Registration Open',
  'Registration Closed',
  'Ongoing',
]

export const PAST_EVENT_STATUSES = ['Completed']

export const EVENT_STATUS_TONES = {
  Draft: 'neutral',
  Upcoming: 'blue',
  'Registration Open': 'emerald',
  'Registration Closed': 'amber',
  Ongoing: 'indigo',
  Completed: 'slate',
  Cancelled: 'rose',
}

export const ALLOWED_EVENT_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp']
export const MAX_EVENT_IMAGE_BYTES = 5 * 1024 * 1024
