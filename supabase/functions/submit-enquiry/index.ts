import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'application/json',
    },
  })
}

function extractClientIp(request) {
  const cfIp = request.headers.get('cf-connecting-ip')
  if (cfIp) return cfIp.trim()
  const forwarded = request.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0].trim()
  const realIp = request.headers.get('x-real-ip')
  return realIp ? realIp.trim() : ''
}

// Enquiry notification emails are handled asynchronously via the AFTER INSERT
// database webhook invoking the dedicated `notify-enquiry` Edge Function so
// enquiries never trigger duplicate emails regardless of submission path.

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, code: 'METHOD_NOT_ALLOWED', message: 'Method not allowed.' }, 405)
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, code: 'SERVER_CONFIG_ERROR', message: 'Server configuration is incomplete.' },
      500
    )
  }

  let body
  try {
    body = await request.json()
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_JSON', message: 'Invalid JSON request payload.' }, 400)
  }

  const clientIp = extractClientIp(request)
  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data, error } = await supabaseAdmin.rpc('submit_enquiry', {
    p_full_name: body?.fullName ?? '',
    p_email: body?.email ?? '',
    p_phone: body?.phone ?? '',
    p_college: body?.college ?? '',
    p_course_id: body?.courseId ?? null,
    p_course_name: body?.course ?? '',
    p_message: body?.message ?? '',
    p_consent: Boolean(body?.consent),
    p_botcheck: body?.botcheck ?? '',
    p_source_page: body?.sourcePage ?? '/',
    p_client_ip: clientIp || null,
  })

  if (error) {
    console.error('[submit-enquiry] RPC error:', error.message)
    return jsonResponse(
      { ok: false, code: 'SUBMIT_ERROR', message: 'Unable to record your enquiry right now.' },
      500
    )
  }

  if (!data?.ok) {
    const statusMap = {
      SPAM_BLOCKED: 400,
      VALIDATION_ERROR: 400,
      INVALID_COURSE: 400,
      RATE_LIMITED: 429,
      DUPLICATE_SUBMISSION: 429,
    }
    return jsonResponse(data, statusMap[data?.code] || 400)
  }

  return jsonResponse(data, 200)
})
