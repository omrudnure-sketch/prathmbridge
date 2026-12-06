import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildEnquiryNotificationEmail,
  processEnquiryWebhook,
  sanitizeErrorMessage,
  timingSafeEqualStrings,
  validateWebhookPayload,
} from '../supabase/functions/notify-enquiry/handler.mjs'

function createInMemoryStore(initialRow) {
  const row = initialRow ? { ...initialRow } : null
  return {
    row,
    async getEnquiryById(id) {
      return row && row.id === id ? { ...row } : null
    },
    async claimForNotification(enquiry) {
      if (!row || row.id !== enquiry.id) return false
      if (row.notification_status === 'sent') return false
      if (row.notification_attempts !== enquiry.notification_attempts) return false
      row.notification_attempts += 1
      return true
    },
    async markSent(id, sentAtIso) {
      if (row && row.id === id) {
        row.notification_status = 'sent'
        row.notification_sent_at = sentAtIso
        row.notification_error = null
      }
    },
    async markFailed(id, safeError) {
      if (row && row.id === id) {
        row.notification_status = 'failed'
        row.notification_error = safeError
      }
    },
  }
}

const SAMPLE_ENQUIRY = {
  id: '11111111-2222-3333-4444-555555555555',
  full_name: 'Aarav Kulkarni',
  email: 'aarav@example.edu',
  phone: '+91 9876543210',
  college: 'COEP Technological University',
  course_name: 'AI & Machine Learning',
  message: 'Interested in the weekend cohort <script>alert(1)</script>.',
  source_page: '/courses/ai-and-machine-learning',
  created_at: '2026-12-06T09:15:00.000Z',
  notification_status: 'pending',
  notification_attempts: 0,
  notification_sent_at: null,
  notification_error: null,
}

const BASE_CONFIG = {
  webhookSecret: 'test-secret-token-value',
  resendApiKey: 're_test_1234567890abcdef',
  adminNotificationEmail: 'pb@support.prathmbridge.in',
  fromEmail: 'PrathamBridge <team@updates.support.prathmbridge.in>',
  siteUrl: 'https://prathmbridge.in',
}

test('notify-enquiry rejects unauthorized requests and invalid webhook secrets', async () => {
  const store = createInMemoryStore(SAMPLE_ENQUIRY)
  let emailCalls = 0

  const noSecretRes = await processEnquiryWebhook({
    method: 'POST',
    headers: new Headers(),
    rawBody: JSON.stringify({ type: 'INSERT', schema: 'public', table: 'enquiries', record: { id: SAMPLE_ENQUIRY.id } }),
    config: BASE_CONFIG,
    store,
    sendEmail: async () => {
      emailCalls += 1
    },
  })
  assert.equal(noSecretRes.status, 401)
  assert.equal(emailCalls, 0)

  const badSecretRes = await processEnquiryWebhook({
    method: 'POST',
    headers: new Headers({ 'x-webhook-secret': 'wrong-secret' }),
    rawBody: JSON.stringify({ type: 'INSERT', schema: 'public', table: 'enquiries', record: { id: SAMPLE_ENQUIRY.id } }),
    config: BASE_CONFIG,
    store,
    sendEmail: async () => {
      emailCalls += 1
    },
  })
  assert.equal(badSecretRes.status, 401)
  assert.equal(emailCalls, 0)
  assert.equal(timingSafeEqualStrings('abc', 'abc'), true)
  assert.equal(timingSafeEqualStrings('abc', 'abd'), false)
})

test('notify-enquiry ignores UPDATE, DELETE, and non-enquiries events', async () => {
  const store = createInMemoryStore(SAMPLE_ENQUIRY)
  let emailCalls = 0

  for (const type of ['UPDATE', 'DELETE']) {
    const res = await processEnquiryWebhook({
      method: 'POST',
      headers: new Headers({ 'x-webhook-secret': BASE_CONFIG.webhookSecret }),
      rawBody: JSON.stringify({
        type,
        schema: 'public',
        table: 'enquiries',
        record: { id: SAMPLE_ENQUIRY.id },
      }),
      config: BASE_CONFIG,
      store,
      sendEmail: async () => {
        emailCalls += 1
      },
    })
    assert.equal(res.status, 200)
    assert.equal(res.body.skipped, true)
  }

  assert.equal(validateWebhookPayload({ type: 'INSERT', schema: 'public', table: 'courses', record: { id: SAMPLE_ENQUIRY.id } }).skip, true)
  assert.equal(emailCalls, 0)
})

test('notify-enquiry formats escaped HTML email, enforces idempotency, and prevents duplicate sends', async () => {
  const store = createInMemoryStore(SAMPLE_ENQUIRY)
  const sentPayloads = []

  const firstRes = await processEnquiryWebhook({
    method: 'POST',
    headers: new Headers({ 'x-webhook-secret': BASE_CONFIG.webhookSecret }),
    rawBody: JSON.stringify({
      type: 'INSERT',
      schema: 'public',
      table: 'enquiries',
      record: { id: SAMPLE_ENQUIRY.id },
    }),
    config: BASE_CONFIG,
    store,
    sendEmail: async (payload) => {
      sentPayloads.push(payload)
    },
    nowIso: () => '2026-12-06T09:15:02.000Z',
  })

  assert.equal(firstRes.status, 200)
  assert.equal(firstRes.body.sent, true)
  assert.equal(sentPayloads.length, 1)
  assert.equal(store.row.notification_status, 'sent')
  assert.equal(store.row.notification_sent_at, '2026-12-06T09:15:02.000Z')
  assert.equal(store.row.notification_attempts, 1)

  const mail = sentPayloads[0]
  assert.equal(mail.subject, 'New Student Enquiry – PrathamBridge')
  assert.equal(mail.idempotencyKey, `enquiry-notification-${SAMPLE_ENQUIRY.id}`)
  assert.equal(mail.replyTo, 'aarav@example.edu')
  assert.deepEqual(mail.to, ['pb@support.prathmbridge.in'])
  assert.match(mail.html, /A new enquiry has been submitted through the PrathamBridge website\. Please log in to your admin dashboard to review and manage it\./)
  assert.match(mail.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.ok(!mail.html.includes('<script>'))

  // Duplicate webhook replay must NOT send another email
  const dupRes = await processEnquiryWebhook({
    method: 'POST',
    headers: new Headers({ 'x-webhook-secret': BASE_CONFIG.webhookSecret }),
    rawBody: JSON.stringify({
      type: 'INSERT',
      schema: 'public',
      table: 'enquiries',
      record: { id: SAMPLE_ENQUIRY.id },
    }),
    config: BASE_CONFIG,
    store,
    sendEmail: async (payload) => {
      sentPayloads.push(payload)
    },
  })

  assert.equal(dupRes.status, 200)
  assert.equal(dupRes.body.deduplicated, true)
  assert.equal(sentPayloads.length, 1)
})

test('notify-enquiry preserves enquiry and redacts secrets when Resend delivery fails', async () => {
  const store = createInMemoryStore(SAMPLE_ENQUIRY)

  const failRes = await processEnquiryWebhook({
    method: 'POST',
    headers: new Headers({ 'x-webhook-secret': BASE_CONFIG.webhookSecret }),
    rawBody: JSON.stringify({
      type: 'INSERT',
      schema: 'public',
      table: 'enquiries',
      record: { id: SAMPLE_ENQUIRY.id },
    }),
    config: BASE_CONFIG,
    store,
    sendEmail: async () => {
      throw new Error('Resend upstream error Bearer secret_token re_abc1234567890')
    },
  })

  assert.equal(failRes.status, 502)
  assert.equal(store.row.id, SAMPLE_ENQUIRY.id)
  assert.equal(store.row.notification_status, 'failed')
  assert.match(store.row.notification_error, /\[REDACTED\]/)
  assert.ok(!store.row.notification_error.includes('re_abc1234567890'))

  const built = buildEnquiryNotificationEmail(SAMPLE_ENQUIRY)
  assert.equal(built.subject, 'New Student Enquiry – PrathamBridge')
  assert.equal(sanitizeErrorMessage('Bearer my-secret'), 'Bearer [REDACTED]')
})
