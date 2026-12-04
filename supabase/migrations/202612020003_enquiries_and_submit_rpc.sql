-- 0003: Student Enquiries table, private rate-limit store, RLS, and validated submission RPC

CREATE TABLE IF NOT EXISTS public.enquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 2 AND 120),
  email text NOT NULL CHECK (
    email = lower(btrim(email))
    AND char_length(email) BETWEEN 5 AND 254
    AND email ~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
  ),
  phone text NOT NULL CHECK (
    char_length(btrim(phone)) BETWEEN 10 AND 24
    AND phone ~ '^[+\d][\d\s()-]{6,22}$'
    AND char_length(regexp_replace(phone, '\D', '', 'g')) BETWEEN 10 AND 15
  ),
  college text NOT NULL CHECK (char_length(btrim(college)) BETWEEN 2 AND 200),
  course_id uuid NULL REFERENCES public.courses(id) ON DELETE SET NULL,
  course_name text NOT NULL CHECK (char_length(btrim(course_name)) BETWEEN 2 AND 160),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 10 AND 2000),
  consent_accepted boolean NOT NULL DEFAULT true CHECK (consent_accepted = true),
  status text NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Converted', 'Rejected')),
  admin_notes text NOT NULL DEFAULT '' CHECK (char_length(admin_notes) <= 4000),
  source_page text NOT NULL DEFAULT '/' CHECK (char_length(source_page) <= 120),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enquiries_status_created
  ON public.enquiries (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_course_created
  ON public.enquiries (course_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_created_at
  ON public.enquiries (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_enquiries_email_created
  ON public.enquiries (email, created_at DESC);

DROP TRIGGER IF EXISTS trg_enquiries_set_updated_at ON public.enquiries;
CREATE TRIGGER trg_enquiries_set_updated_at
  BEFORE UPDATE ON public.enquiries
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Private internal rate-limit tracking table (never exposed via PostgREST)
CREATE TABLE IF NOT EXISTS private.enquiry_rate_limits (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  scope text NOT NULL CHECK (scope IN ('ip', 'email', 'email_course')),
  subject_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_enquiry_rate_limits_lookup
  ON private.enquiry_rate_limits (scope, subject_hash, created_at DESC);

-- Strict Row Level Security & Column-Scoped Privileges
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.enquiries FROM PUBLIC, anon, authenticated;
-- Zero direct grants to anon; public enquiries enter strictly through submit_enquiry / Edge Function.
-- Admins can read, update workflow status/notes only, and delete where authorised.
GRANT SELECT, DELETE ON public.enquiries TO authenticated;
GRANT UPDATE (status, admin_notes) ON public.enquiries TO authenticated;

DROP POLICY IF EXISTS "enquiries_admin_select" ON public.enquiries;
CREATE POLICY "enquiries_admin_select"
  ON public.enquiries
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "enquiries_admin_update" ON public.enquiries;
CREATE POLICY "enquiries_admin_update"
  ON public.enquiries
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "enquiries_admin_delete" ON public.enquiries;
CREATE POLICY "enquiries_admin_delete"
  ON public.enquiries
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Validated, spam-protected submission RPC usable directly or by the submit-enquiry Edge Function
CREATE OR REPLACE FUNCTION public.submit_enquiry(
  p_full_name text,
  p_email text,
  p_phone text,
  p_college text,
  p_course_id uuid DEFAULT NULL,
  p_course_name text DEFAULT '',
  p_message text DEFAULT '',
  p_consent boolean DEFAULT false,
  p_botcheck text DEFAULT '',
  p_source_page text DEFAULT '/',
  p_client_ip text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, private, extensions, pg_temp
AS $$
DECLARE
  v_full_name text := btrim(coalesce(p_full_name, ''));
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_phone text := btrim(coalesce(p_phone, ''));
  v_phone_digits text := regexp_replace(btrim(coalesce(p_phone, '')), '\D', '', 'g');
  v_college text := btrim(coalesce(p_college, ''));
  v_raw_course_name text := btrim(coalesce(p_course_name, ''));
  v_course_id uuid := p_course_id;
  v_course_name text := '';
  v_message text := btrim(coalesce(p_message, ''));
  v_source_page text := left(coalesce(nullif(btrim(p_source_page), ''), '/'), 120);
  v_headers_raw text := current_setting('request.headers', true);
  v_headers jsonb := '{}'::jsonb;
  v_effective_ip text := '';
  v_ip_hash text := '';
  v_email_hash text := '';
  v_dedupe_hash text := '';
  v_ip_count integer := 0;
  v_email_count integer := 0;
  v_dedupe_count integer := 0;
  v_inserted_id uuid;
  v_created_at timestamptz;
BEGIN
  -- 1. Honeypot check
  IF btrim(coalesce(p_botcheck, '')) <> '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'SPAM_BLOCKED',
      'message', 'Submission rejected by spam protection.'
    );
  END IF;

  -- 2. Field validation matching frontend src/utils/validation.js
  IF char_length(v_full_name) < 2 OR char_length(v_full_name) > 120 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Full name must be between 2 and 120 characters.');
  END IF;

  IF v_email !~* '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' OR char_length(v_email) > 254 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Please enter a valid email address.');
  END IF;

  IF v_phone !~ '^[+\d][\d\s()-]{6,22}$' OR char_length(v_phone_digits) < 10 OR char_length(v_phone_digits) > 15 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Please enter a valid 10 to 15 digit phone number.');
  END IF;

  IF char_length(v_college) < 2 OR char_length(v_college) > 200 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'College or university name must be between 2 and 200 characters.');
  END IF;

  IF char_length(v_message) < 10 OR char_length(v_message) > 2000 THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Message must be between 10 and 2000 characters.');
  END IF;

  IF p_consent IS DISTINCT FROM true THEN
    RETURN jsonb_build_object('ok', false, 'code', 'VALIDATION_ERROR', 'message', 'Please accept the privacy notice before submitting.');
  END IF;

  -- 3. Authoritative course lookup (prevents associating enquiries with draft or non-existent courses)
  IF v_course_id IS NOT NULL THEN
    SELECT c.title
      INTO v_course_name
    FROM public.courses c
    WHERE c.id = v_course_id
      AND c.status = 'published';

    IF v_course_name IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'code', 'INVALID_COURSE', 'message', 'The selected course is currently unavailable.');
    END IF;
  ELSIF lower(v_raw_course_name) = 'general counselling / track guidance' THEN
    v_course_name := 'General Counselling / Track Guidance';
  ELSE
    SELECT c.id, c.title
      INTO v_course_id, v_course_name
    FROM public.courses c
    WHERE lower(c.title) = lower(v_raw_course_name)
      AND c.status = 'published'
    LIMIT 1;

    IF v_course_name IS NULL THEN
      RETURN jsonb_build_object('ok', false, 'code', 'INVALID_COURSE', 'message', 'Please select a valid program or counselling option.');
    END IF;
  END IF;

  -- 4. Resolve client IP safely (only trust p_client_ip parameter from service_role Edge Function)
  IF (current_user = 'service_role' OR coalesce(auth.jwt() ->> 'role', '') = 'service_role')
     AND nullif(btrim(coalesce(p_client_ip, '')), '') IS NOT NULL THEN
    v_effective_ip := btrim(p_client_ip);
  ELSIF v_headers_raw IS NOT NULL AND btrim(v_headers_raw) <> '' THEN
    BEGIN
      v_headers := v_headers_raw::jsonb;
      v_effective_ip := btrim(split_part(coalesce(v_headers ->> 'x-forwarded-for', v_headers ->> 'x-real-ip', ''), ',', 1));
    EXCEPTION WHEN OTHERS THEN
      v_effective_ip := '';
    END;
  END IF;

  -- Prune expired rate-limit markers older than 24 hours
  DELETE FROM private.enquiry_rate_limits
  WHERE created_at < now() - interval '24 hours';

  -- 5. Enforce rate limits & duplicate suppression
  IF v_effective_ip <> '' THEN
    v_ip_hash := encode(extensions.digest(convert_to(v_effective_ip, 'UTF8'), 'sha256'), 'hex');
    SELECT count(*)
      INTO v_ip_count
    FROM private.enquiry_rate_limits
    WHERE scope = 'ip'
      AND subject_hash = v_ip_hash
      AND created_at >= now() - interval '15 minutes';

    IF v_ip_count >= 5 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'code', 'RATE_LIMITED',
        'message', 'Too many enquiry attempts from your network. Please try again in a few minutes.'
      );
    END IF;
  END IF;

  v_email_hash := encode(extensions.digest(convert_to(v_email, 'UTF8'), 'sha256'), 'hex');
  SELECT count(*)
    INTO v_email_count
  FROM private.enquiry_rate_limits
  WHERE scope = 'email'
    AND subject_hash = v_email_hash
    AND created_at >= now() - interval '15 minutes';

  IF v_email_count >= 5 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'RATE_LIMITED',
      'message', 'Too many recent enquiries from this email address. Please wait a few minutes before sending another.'
    );
  END IF;

  v_dedupe_hash := encode(extensions.digest(convert_to(v_email || '::' || lower(v_course_name), 'UTF8'), 'sha256'), 'hex');
  SELECT count(*)
    INTO v_dedupe_count
  FROM private.enquiry_rate_limits
  WHERE scope = 'email_course'
    AND subject_hash = v_dedupe_hash
    AND created_at >= now() - interval '10 minutes';

  IF v_dedupe_count >= 1 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'DUPLICATE_SUBMISSION',
      'message', 'You have already submitted an enquiry for this program recently. Our team will reach out to you soon.'
    );
  END IF;

  -- 6. Record enquiry + rate limit markers atomically
  INSERT INTO public.enquiries (
    full_name,
    email,
    phone,
    college,
    course_id,
    course_name,
    message,
    consent_accepted,
    status,
    source_page
  )
  VALUES (
    v_full_name,
    v_email,
    v_phone,
    v_college,
    v_course_id,
    v_course_name,
    v_message,
    true,
    'New',
    v_source_page
  )
  RETURNING id, created_at INTO v_inserted_id, v_created_at;

  IF v_ip_hash <> '' THEN
    INSERT INTO private.enquiry_rate_limits (scope, subject_hash)
    VALUES ('ip', v_ip_hash);
  END IF;

  INSERT INTO private.enquiry_rate_limits (scope, subject_hash)
  VALUES ('email', v_email_hash), ('email_course', v_dedupe_hash);

  RETURN jsonb_build_object(
    'ok', true,
    'enquiry_id', v_inserted_id,
    'course_name', v_course_name,
    'created_at', v_created_at,
    'message', 'Your enquiry has been received. An academic advisor will review your selected program and get back to you soon.'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_enquiry(text, text, text, text, uuid, text, text, boolean, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_enquiry(text, text, text, text, uuid, text, text, boolean, text, text, text) TO anon, authenticated, service_role;
