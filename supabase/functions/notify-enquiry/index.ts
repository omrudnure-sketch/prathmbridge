import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { processEnquiryWebhook, sanitizeErrorMessage } from './handler.mjs'

const JSON_HEADERS = { 'Content-Type': 'application/json' }
const RESEND_TIMEOUT_MS = 10000

async function sendResendEmail({
  apiKey,
  idempotencyKey,
  from,
  to,
  replyTo,
  subject,
  html,
  text,
}) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), RESEND_TIMEOUT_MS)

  try {
    const bodyPayload = {
      from,
      to,
      subject,
      html,
      text,
      ...(replyTo ? { reply_to: replyTo } : {}),
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    })

    const data = await response.json().catch(() => null)
    if (!response.ok) {
      const msg = data?.message || data?.name || `Resend HTTP ${response.status}`
      throw new Error(msg)
    }
    return data
  } finally {
    clearTimeout(timeoutId)
  }
}

Deno.serve(async (request) => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim()
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim()

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(
      JSON.stringify({ ok: false, code: 'SERVER_CONFIG_ERROR' }),
      { status: 500, headers: JSON_HEADERS }
    )
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const rawBody = await request.text().catch(() => '')

  const store = {
    async getEnquiryById(id) {
      const { data, error } = await supabaseAdmin
        .from('enquiries')
        .select(
          'id, full_name, email, phone, college, course_name, message, source_page, created_at, notification_status, notification_attempts'
        )
        .eq('id', id)
        .maybeSingle()

      if (error) {
        throw new Error(error.message || 'Database read failed')
      }
      return data
    },

    async claimForNotification(enquiry) {
      const currentAttempts = Number(enquiry.notification_attempts ?? 0)
      const { data, error } = await supabaseAdmin
        .from('enquiries')
        .update({ notification_attempts: currentAttempts + 1 })
        .eq('id', enquiry.id)
        .neq('notification_status', 'sent')
        .eq('notification_attempts', currentAttempts)
        .select('id')

      if (error) {
        throw new Error(error.message || 'Failed to claim enquiry for notification')
      }
      return Array.isArray(data) && data.length === 1
    },

    async markSent(id, sentAtIso) {
      const { error } = await supabaseAdmin
        .from('enquiries')
        .update({
          notification_status: 'sent',
          notification_sent_at: sentAtIso,
          notification_error: null,
        })
        .eq('id', id)

      if (error) {
        console.error('[notify-enquiry] Failed updating sent status:', sanitizeErrorMessage(error))
      }
    },

    async markFailed(id, safeError) {
      const { error } = await supabaseAdmin
        .from('enquiries')
        .update({
          notification_status: 'failed',
          notification_error: sanitizeErrorMessage(safeError),
        })
        .eq('id', id)

      if (error) {
        console.error('[notify-enquiry] Failed updating error status:', sanitizeErrorMessage(error))
      }
    },
  }

  try {
    const result = await processEnquiryWebhook({
      method: request.method,
      headers: request.headers,
      rawBody,
      config: {
        webhookSecret: Deno.env.get('ENQUIRY_WEBHOOK_SECRET') || '',
        resendApiKey: Deno.env.get('RESEND_API_KEY') || '',
        adminNotificationEmail:
          Deno.env.get('ADMIN_NOTIFICATION_EMAIL') ||
          Deno.env.get('ADMIN_ALERT_EMAIL') ||
          '',
        fromEmail:
          Deno.env.get('RESEND_FROM_EMAIL') ||
          'PrathamBridge <team@updates.support.prathmbridge.in>',
        siteUrl: Deno.env.get('PUBLIC_SITE_URL') || Deno.env.get('SITE_URL') || '',
      },
      store,
      sendEmail: sendResendEmail,
    })

    if (!result.body?.ok && result.body?.error) {
      console.error('[notify-enquiry] Delivery issue:', result.body.error)
    }

    return new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: JSON_HEADERS,
    })
  } catch (err) {
    const safeMsg = sanitizeErrorMessage(err)
    console.error('[notify-enquiry] Unexpected handler error:', safeMsg)
    return new Response(
      JSON.stringify({ ok: false, code: 'INTERNAL_ERROR', error: safeMsg }),
      { status: 500, headers: JSON_HEADERS }
    )
  }
})
