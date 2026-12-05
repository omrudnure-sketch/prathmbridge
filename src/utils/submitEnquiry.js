import {
  getSupabaseClient,
  getSupabaseConfigErrorMessage,
  isSupabaseConfigured,
} from '../lib/supabaseClient.js'

const REQUEST_TIMEOUT_MS = 12000

function isJwtToken(key) {
  return typeof key === 'string' && key.split('.').length === 3
}

async function invokeEdgeSubmit(supabaseUrl, publishableKey, payload) {
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  const headers = {
    'Content-Type': 'application/json',
    apikey: publishableKey,
  }
  if (isJwtToken(publishableKey)) {
    headers.Authorization = `Bearer ${publishableKey}`
  }

  try {
    const response = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/functions/v1/submit-enquiry`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    })

    // Edge function not deployed or gateway rejects key format -> fall back to validated PostgreSQL RPC
    if (response.status === 404 || response.status === 401) {
      return { notDeployed: true }
    }

    const data = await response.json().catch(() => null)
    if (!data || typeof data.ok !== 'boolean') {
      return {
        ok: false,
        code: 'SUBMIT_ERROR',
        message: 'We could not record your enquiry right now. Please try again shortly.',
      }
    }

    return data
  } catch (error) {
    if (error?.name === 'AbortError') {
      return {
        ok: false,
        code: 'TIMEOUT_ERROR',
        message: 'Request timed out while sending your enquiry. Please check your connection and try again.',
      }
    }
    return { notDeployed: true, networkError: error }
  } finally {
    clearTimeout(timeoutId)
  }
}

/**
 * Submits validated student enquiry payloads securely to Supabase
 * (Edge Function `submit-enquiry` with validated PostgreSQL RPC fallback).
 * Never reports success unless confirmed by the server.
 */
export async function submitEnquiry(formValues) {
  if (formValues.botcheck) {
    return {
      ok: false,
      code: 'SPAM_BLOCKED',
      message: 'Submission rejected by spam protection.',
    }
  }

  if (!isSupabaseConfigured) {
    return {
      ok: false,
      code: 'MISSING_CONFIG',
      message: getSupabaseConfigErrorMessage(),
    }
  }

  const supabase = getSupabaseClient()
  if (!supabase) {
    return {
      ok: false,
      code: 'MISSING_CONFIG',
      message: getSupabaseConfigErrorMessage(),
    }
  }

  const payload = {
    fullName: String(formValues.fullName || '').trim(),
    email: String(formValues.email || '').trim().toLowerCase(),
    phone: String(formValues.phone || '').trim(),
    college: String(formValues.college || '').trim(),
    courseId: formValues.courseId || null,
    course: String(formValues.course || '').trim(),
    message: String(formValues.message || '').trim(),
    consent: Boolean(formValues.consent),
    botcheck: String(formValues.botcheck || ''),
    sourcePage:
      formValues.sourcePage ||
      (typeof window !== 'undefined' ? window.location.pathname : '/'),
  }

  const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL?.trim() || ''
  const publishableKey = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() || ''

  const edgeResult = await invokeEdgeSubmit(supabaseUrl, publishableKey, payload)
  if (!edgeResult?.notDeployed) {
    return edgeResult
  }

  const { data, error } = await supabase.rpc('submit_enquiry', {
    p_full_name: payload.fullName,
    p_email: payload.email,
    p_phone: payload.phone,
    p_college: payload.college,
    p_course_id: payload.courseId,
    p_course_name: payload.course,
    p_message: payload.message,
    p_consent: payload.consent,
    p_botcheck: payload.botcheck,
    p_source_page: payload.sourcePage,
  })

  if (error) {
    return {
      ok: false,
      code: 'SUBMIT_ERROR',
      message:
        'Unable to submit your enquiry right now. Please try again or reach out via our contact page.',
    }
  }

  if (!data?.ok) {
    return {
      ok: false,
      code: data?.code || 'SUBMIT_ERROR',
      message:
        data?.message ||
        'We could not record your enquiry right now. Please check your details and try again.',
    }
  }

  return {
    ok: true,
    enquiryId: data.enquiry_id,
    message:
      data.message ||
      'Your enquiry has been received. An academic advisor will review your selected program and get back to you soon.',
  }
}
