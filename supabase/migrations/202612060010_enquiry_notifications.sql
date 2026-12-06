-- 0010: Admin email notification delivery tracking on public.enquiries
-- Read-only to authenticated admins; updated strictly by server-side Edge Functions via service_role.

ALTER TABLE public.enquiries
  ADD COLUMN IF NOT EXISTS notification_status text NOT NULL DEFAULT 'pending'
    CHECK (notification_status IN ('pending', 'sent', 'failed')),
  ADD COLUMN IF NOT EXISTS notification_attempts integer NOT NULL DEFAULT 0
    CHECK (notification_attempts >= 0),
  ADD COLUMN IF NOT EXISTS notification_sent_at timestamptz NULL,
  ADD COLUMN IF NOT EXISTS notification_error text NULL
    CHECK (notification_error IS NULL OR char_length(notification_error) <= 500);

CREATE INDEX IF NOT EXISTS idx_enquiries_notification_status
  ON public.enquiries (notification_status, created_at DESC);
