const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/**
 * Constant-time string comparison to protect shared webhook secrets against timing attacks.
 */
export function timingSafeEqualStrings(a, b) {
  const strA = String(a ?? '')
  const strB = String(b ?? '')
  if (!strA || !strB) return false
  const encoder = new TextEncoder()
  const bytesA = encoder.encode(strA)
  const bytesB = encoder.encode(strB)
  const maxLen = Math.max(bytesA.length, bytesB.length)
  let diff = bytesA.length ^ bytesB.length
  for (let i = 0; i < maxLen; i += 1) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0)
  }
  return diff === 0
}

export function extractWebhookSecret(headers) {
  if (!headers) return ''
  const get = (name) =>
    typeof headers.get === 'function' ? headers.get(name) : headers[name] || headers[name.toLowerCase()]
  const direct = String(get('x-webhook-secret') || '').trim()
  if (direct) return direct
  const auth = String(get('authorization') || '').trim()
  if (/^bearer\s+/i.test(auth)) {
    return auth.replace(/^bearer\s+/i, '').trim()
  }
  return ''
}

export function sanitizeEmailHeader(value) {
  return String(value ?? '').replace(/[\r\n]+/g, ' ').trim()
}

export function getValidatedReplyTo(email) {
  const clean = sanitizeEmailHeader(email).toLowerCase()
  if (!clean || clean.length > 254 || !EMAIL_REGEX.test(clean)) {
    return undefined
  }
  return clean
}

export function sanitizeErrorMessage(errOrMsg) {
  const raw =
    typeof errOrMsg === 'string'
      ? errOrMsg
      : errOrMsg?.message || 'Email notification delivery failed.'
  return String(raw)
    .replace(/\bre_[A-Za-z0-9_-]{8,}\b/gi, '[REDACTED]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]')
    .replace(/[\r\n]+/g, ' ')
    .trim()
    .slice(0, 480)
}

export function formatSubmissionTimestamp(isoString) {
  if (!isoString) return 'Not available'
  try {
    const date = new Date(isoString)
    if (Number.isNaN(date.getTime())) return String(isoString)
    return `${new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(date)} IST`
  } catch {
    return String(isoString)
  }
}

/**
 * Validates that the incoming Supabase Database Webhook payload represents a new INSERT on public.enquiries.
 */
export function validateWebhookPayload(payload) {
  if (!payload || typeof payload !== 'object') {
    return { valid: false, skip: false, reason: 'Payload must be a JSON object.' }
  }

  const eventType = String(payload.type || '').toUpperCase()
  const schema = String(payload.schema || 'public').toLowerCase()
  const table = String(payload.table || '').toLowerCase()

  if (schema !== 'public' || table !== 'enquiries') {
    return { valid: false, skip: true, reason: `Ignored event for ${schema}.${table}` }
  }

  if (eventType !== 'INSERT') {
    return { valid: false, skip: true, reason: `Ignored non-INSERT webhook event: ${eventType}` }
  }

  const recordId = String(payload.record?.id || '').trim()
  if (!/^[0-9a-f-]{36}$/i.test(recordId)) {
    return { valid: false, skip: false, reason: 'Missing or invalid enquiry record ID.' }
  }

  return { valid: true, skip: false, recordId, record: payload.record }
}

/**
 * Builds the responsive HTML and plain-text admin notification email using verified enquiry fields only.
 */
export function buildEnquiryNotificationEmail(enquiry, { siteUrl = '' } = {}) {
  const submittedAt = formatSubmissionTimestamp(enquiry.created_at)
  const cleanSiteUrl = String(siteUrl || '').replace(/\/+$/, '')
  const adminPortalUrl = /^https?:\/\//i.test(cleanSiteUrl)
    ? `${cleanSiteUrl}/admin/dashboard?tab=enquiries`
    : ''

  const rows = [
    ['Student Name', enquiry.full_name],
    ['Email Address', enquiry.email],
    ['Phone Number', enquiry.phone],
    ['College / Institution', enquiry.college],
    ['Program / Course', enquiry.course_name],
    ['Submitted At', submittedAt],
    ['Submitted Page', enquiry.source_page || '/'],
    ['Reference ID', enquiry.id],
  ].filter(([, val]) => String(val ?? '').trim() !== '')

  const tableRowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-size:13px;font-weight:600;color:#475569;width:36%;vertical-align:top;">
            ${escapeHtml(label)}
          </td>
          <td style="padding:10px 14px;border-bottom:1px solid #E2E8F0;font-size:14px;color:#0F172A;word-break:break-word;">
            ${escapeHtml(val)}
          </td>
        </tr>`
    )
    .join('')

  const safeMessageHtml = escapeHtml(enquiry.message || '').replace(/\r?\n/g, '<br />')

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>New Student Enquiry – PrathamBridge</title>
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0F172A;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1F5F9;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
          <tr>
            <td style="background-color:#141A24;padding:22px 26px;border-bottom:3px solid #0284C7;">
              <p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#38BDF8;">
                PrathmBridge Admissions Desk
              </p>
              <h1 style="margin:6px 0 0;font-size:20px;line-height:1.3;font-weight:700;color:#FFFFFF;">
                New Student Enquiry
              </h1>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 26px;">
              <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#334155;">
                A new enquiry has been submitted through the PrathamBridge website. Please log in to your admin dashboard to review and manage it.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E2E8F0;border-radius:12px;border-collapse:separate;overflow:hidden;background-color:#F8FAFC;">
                ${tableRowsHtml}
              </table>

              <div style="margin-top:20px;padding:16px;border-radius:12px;border:1px solid #E2E8F0;background-color:#F8FAFC;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#475569;">
                  Enquiry Message
                </p>
                <p style="margin:0;font-size:14px;line-height:1.65;color:#0F172A;">
                  ${safeMessageHtml}
                </p>
              </div>
              ${
                adminPortalUrl
                  ? `<div style="margin-top:22px;">
                      <a href="${escapeHtml(adminPortalUrl)}" style="display:inline-block;padding:11px 22px;border-radius:9999px;background-color:#0284C7;color:#FFFFFF;font-size:13px;font-weight:600;text-decoration:none;">
                        Open Admin Enquiries
                      </a>
                    </div>`
                  : ''
              }
            </td>
          </tr>
          <tr>
            <td style="padding:16px 26px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;font-size:12px;line-height:1.5;color:#64748B;">
              Automated notification from PrathmBridge Website Enquiries. Reply directly to respond to ${escapeHtml(enquiry.email || 'the student')}.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  const textLines = [
    'New Student Enquiry – PrathamBridge',
    '',
    'A new enquiry has been submitted through the PrathamBridge website. Please log in to your admin dashboard to review and manage it.',
    '',
    ...rows.map(([label, val]) => `${label}: ${val}`),
    '',
    'Enquiry Message:',
    String(enquiry.message || ''),
    ...(adminPortalUrl ? ['', `Admin Dashboard: ${adminPortalUrl}`] : []),
  ]

  return {
    subject: 'New Student Enquiry – PrathamBridge',
    html,
    text: textLines.join('\n'),
  }
}

/**
 * Core notification processor decoupled for direct execution in Deno and unit testing in Node.
 */
export async function processEnquiryWebhook({
  method,
  headers,
  rawBody,
  config,
  store,
  sendEmail,
  nowIso = () => new Date().toISOString(),
}) {
  if (method !== 'POST') {
    return { status: 405, body: { ok: false, code: 'METHOD_NOT_ALLOWED' } }
  }

  const expectedSecret = String(config?.webhookSecret || '').trim()
  if (!expectedSecret) {
    return { status: 500, body: { ok: false, code: 'WEBHOOK_SECRET_UNCONFIGURED' } }
  }

  const providedSecret = extractWebhookSecret(headers)
  if (!timingSafeEqualStrings(providedSecret, expectedSecret)) {
    return { status: 401, body: { ok: false, code: 'UNAUTHORIZED' } }
  }

  let payload
  try {
    payload = typeof rawBody === 'string' ? JSON.parse(rawBody) : rawBody
  } catch {
    return { status: 400, body: { ok: false, code: 'INVALID_JSON' } }
  }

  const check = validateWebhookPayload(payload)
  if (check.skip) {
    return { status: 200, body: { ok: true, skipped: true, reason: check.reason } }
  }
  if (!check.valid) {
    return { status: 400, body: { ok: false, code: 'INVALID_PAYLOAD', message: check.reason } }
  }

  const enquiry = await store.getEnquiryById(check.recordId)
  if (!enquiry) {
    return { status: 404, body: { ok: false, code: 'ENQUIRY_NOT_FOUND' } }
  }

  if (enquiry.notification_status === 'sent') {
    return {
      status: 200,
      body: { ok: true, deduplicated: true, enquiryId: enquiry.id },
    }
  }

  const claimed = await store.claimForNotification(enquiry)
  if (!claimed) {
    return {
      status: 200,
      body: { ok: true, deduplicated: true, enquiryId: enquiry.id },
    }
  }

  const resendApiKey = String(config?.resendApiKey || '').trim()
  const adminEmail = sanitizeEmailHeader(config?.adminNotificationEmail || '')
  const fromEmail = sanitizeEmailHeader(
    config?.fromEmail || 'PrathamBridge <team@updates.support.prathmbridge.in>'
  )

  if (!resendApiKey || !adminEmail || !fromEmail) {
    const reason = 'Resend notification secrets are incomplete on the server.'
    await store.markFailed(enquiry.id, reason)
    return { status: 200, body: { ok: false, code: 'EMAIL_CONFIG_INCOMPLETE', enquiryId: enquiry.id } }
  }

  try {
    const content = buildEnquiryNotificationEmail(enquiry, { siteUrl: config?.siteUrl || '' })
    const replyTo = getValidatedReplyTo(enquiry.email)

    await sendEmail({
      apiKey: resendApiKey,
      idempotencyKey: `enquiry-notification-${enquiry.id}`,
      from: fromEmail,
      to: [adminEmail],
      replyTo,
      subject: content.subject,
      html: content.html,
      text: content.text,
    })

    await store.markSent(enquiry.id, nowIso())
    return { status: 200, body: { ok: true, sent: true, enquiryId: enquiry.id } }
  } catch (err) {
    const safeError = sanitizeErrorMessage(err)
    await store.markFailed(enquiry.id, safeError)
    // Return 200 only or 502? Keeping 500/502 when transient vs recording failure: wait — if webhook retries later,
    // claimForNotification keeps retries safe, while returning 500 lets Supabase/logging surface Resend failures without dropping enquiry!
    return {
      status: 502,
      body: { ok: false, code: 'EMAIL_DELIVERY_FAILED', enquiryId: enquiry.id, error: safeError },
    }
  }
}
