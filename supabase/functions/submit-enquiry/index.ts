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

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

async function sendOptionalEmailAlert(payload, courseName, enquiryId) {
  const resendApiKey = Deno.env.get('RESEND_API_KEY')?.trim()
  const alertTo = Deno.env.get('ADMIN_ALERT_EMAIL')?.trim()
  const alertFrom = Deno.env.get('RESEND_FROM_EMAIL')?.trim() || 'PrathmBridge <onboarding@resend.dev>'

  if (!resendApiKey || !alertTo) {
    return
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 6000)

  try {
    const safeCourse = String(courseName || '').replace(/[\r\n]+/g, ' ').trim()
    const safeName = String(payload.fullName || '').replace(/[\r\n]+/g, ' ').trim()

    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        from: alertFrom,
        to: [alertTo],
        subject: `New Student Enquiry: ${safeCourse} — ${safeName}`,
        html: `
          <h2>New PrathmBridge Student Enquiry</h2>
          <p><strong>Enquiry ID:</strong> ${escapeHtml(enquiryId)}</p>
          <p><strong>Name:</strong> ${escapeHtml(payload.fullName)}</p>
          <p><strong>Email:</strong> ${escapeHtml(payload.email)}</p>
          <p><strong>Phone:</strong> ${escapeHtml(payload.phone)}</p>
          <p><strong>College:</strong> ${escapeHtml(payload.college)}</p>
          <p><strong>Program:</strong> ${escapeHtml(courseName)}</p>
          <p><strong>Message:</strong></p>
          <p>${escapeHtml(payload.message).replace(/\n/g, '<br />')}</p>
        `,
      }),
    })
  } catch (err) {
    console.error('[submit-enquiry] Non-fatal email alert failure:', err)
  } finally {
    clearTimeout(timeoutId)
  }
}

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

  await sendOptionalEmailAlert(
    {
      fullName: String(body?.fullName ?? '').trim(),
      email: String(body?.email ?? '').trim(),
      phone: String(body?.phone ?? '').trim(),
      college: String(body?.college ?? '').trim(),
      message: String(body?.message ?? '').trim(),
    },
    data.course_name || String(body?.course ?? ''),
    data.enquiry_id
  )

  return jsonResponse(data, 200)
})
