import { getSupabaseClient, getSupabaseConfigErrorMessage } from '../lib/supabaseClient.js'

function requireClient() {
  const client = getSupabaseClient()
  if (!client) {
    throw new Error(getSupabaseConfigErrorMessage())
  }
  return client
}

/**
 * Strips characters that could manipulate PostgREST `.or()` filter syntax or wildcard matching.
 */
export function sanitizePostgrestSearch(raw) {
  return String(raw || '')
    .trim()
    .replace(/[,()*%\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)
}

export function applyEnquiryFilters(query, { search, status, courseFilter, dateFrom, dateTo }) {
  let q = query

  if (status && status !== 'All') {
    q = q.eq('status', status)
  }

  if (courseFilter && courseFilter !== 'All') {
    if (courseFilter === 'GENERAL_COUNSELLING') {
      q = q.is('course_id', null)
    } else if (/^[0-9a-f-]{36}$/i.test(courseFilter)) {
      q = q.eq('course_id', courseFilter)
    } else {
      q = q.eq('course_name', courseFilter)
    }
  }

  if (dateFrom) {
    const parsedFrom = new Date(`${dateFrom}T00:00:00.000Z`)
    if (!Number.isNaN(parsedFrom.getTime())) {
      q = q.gte('created_at', parsedFrom.toISOString())
    }
  }

  if (dateTo) {
    const parsedTo = new Date(`${dateTo}T23:59:59.999Z`)
    if (!Number.isNaN(parsedTo.getTime())) {
      q = q.lte('created_at', parsedTo.toISOString())
    }
  }

  const cleanSearch = sanitizePostgrestSearch(search)
  if (cleanSearch) {
    q = q.or(
      `full_name.ilike.%${cleanSearch}%,email.ilike.%${cleanSearch}%,phone.ilike.%${cleanSearch}%`
    )
  }

  return q
}

export async function fetchAdminEnquiries({
  search = '',
  status = 'All',
  courseFilter = 'All',
  dateFrom = '',
  dateTo = '',
  page = 1,
  pageSize = 15,
} = {}) {
  const supabase = requireClient()
  const safePage = Math.max(1, Number(page) || 1)
  const from = (safePage - 1) * pageSize
  const to = from + pageSize - 1

  let query = supabase
    .from('enquiries')
    .select(
      'id, full_name, email, phone, college, course_id, course_name, message, consent_accepted, status, admin_notes, source_page, notification_status, notification_sent_at, notification_error, created_at, updated_at',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to)

  query = applyEnquiryFilters(query, { search, status, courseFilter, dateFrom, dateTo })

  const { data, error, count } = await query
  if (error) {
    throw new Error(error.message || 'Failed to fetch student enquiries.')
  }

  return {
    items: data || [],
    totalCount: count ?? 0,
    page: safePage,
    pageSize,
  }
}

export async function fetchEnquiryCourseOptions() {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('enquiries')
    .select('course_id, course_name')
    .order('course_name', { ascending: true })

  if (error) {
    throw new Error(error.message || 'Failed to fetch enquiry course filters.')
  }

  const seen = new Map()
  for (const row of data || []) {
    const label = String(row.course_name || '').trim()
    if (!label) continue
    const key = row.course_id || `NAME:${label}`
    if (!seen.has(key)) {
      seen.set(key, {
        value: row.course_id || label,
        label,
      })
    }
  }
  return [...seen.values()]
}

export async function fetchAllEnquiriesForCsv(filters = {}) {
  const supabase = requireClient()
  let query = supabase
    .from('enquiries')
    .select(
      'id, full_name, email, phone, college, course_name, status, message, admin_notes, source_page, notification_status, notification_sent_at, created_at, updated_at'
    )
    .order('created_at', { ascending: false })
    .limit(5000)

  query = applyEnquiryFilters(query, filters)

  const { data, error } = await query
  if (error) {
    throw new Error(error.message || 'Failed to export enquiries.')
  }

  return data || []
}

export async function updateAdminEnquiry(id, { status, adminNotes }) {
  const supabase = requireClient()
  const { data, error } = await supabase
    .from('enquiries')
    .update({
      status,
      admin_notes: String(adminNotes ?? '').slice(0, 4000),
    })
    .eq('id', id)
    .select(
      'id, full_name, email, phone, college, course_id, course_name, message, consent_accepted, status, admin_notes, source_page, notification_status, notification_sent_at, notification_error, created_at, updated_at'
    )
    .single()

  if (error) {
    throw new Error(error.message || 'Failed to update enquiry record.')
  }

  return data
}

export async function deleteAdminEnquiry(id) {
  const supabase = requireClient()
  const { error } = await supabase.from('enquiries').delete().eq('id', id)
  if (error) {
    throw new Error(error.message || 'Failed to delete enquiry.')
  }
}

/**
 * Prevents spreadsheet CSV formula injection (=, +, -, @, tab, CR) and quotes RFC-4180 cells.
 */
export function escapeCsvCell(value) {
  let str = String(value ?? '')
  if (/^[=+\-@]/.test(str.trimStart()) || /^[\t\r\n]/.test(str)) {
    str = `'${str}`
  }
  const escaped = str.replace(/"/g, '""')
  return `"${escaped}"`
}

export function buildEnquiriesCsvString(rows) {
  const headers = [
    'ID',
    'Full Name',
    'Email',
    'Phone',
    'College',
    'Interested Course',
    'Status',
    'Message',
    'Admin Notes',
    'Source Page',
    'Submitted At',
    'Updated At',
  ]

  const lines = [headers.map(escapeCsvCell).join(',')]
  for (const row of rows || []) {
    lines.push(
      [
        row.id,
        row.full_name,
        row.email,
        row.phone,
        row.college,
        row.course_name,
        row.status,
        row.message,
        row.admin_notes,
        row.source_page,
        row.created_at,
        row.updated_at,
      ]
        .map(escapeCsvCell)
        .join(',')
    )
  }

  return lines.join('\r\n')
}
