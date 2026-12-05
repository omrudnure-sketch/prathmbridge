-- 0007: Support partial event drafts associated with authenticated admins without relaxing published validation

ALTER TABLE public.events
  ADD COLUMN IF NOT EXISTS created_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  ADD COLUMN IF NOT EXISTS updated_by uuid NULL REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid();

CREATE INDEX IF NOT EXISTS idx_events_created_by_status
  ON public.events (created_by, status, updated_at DESC);

ALTER TABLE public.events
  ALTER COLUMN start_date DROP NOT NULL;

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_title_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_short_description_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_description_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_category_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_end_date_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_start_date_check;

ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_title_draft_or_pub_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_short_description_draft_or_pub_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_description_draft_or_pub_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_category_draft_or_pub_check;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_publish_dates_check;

ALTER TABLE public.events
  ADD CONSTRAINT events_title_draft_or_pub_check CHECK (
    (status = 'Draft' AND char_length(btrim(title)) BETWEEN 1 AND 180)
    OR (status <> 'Draft' AND char_length(btrim(title)) BETWEEN 2 AND 180)
  ),
  ADD CONSTRAINT events_short_description_draft_or_pub_check CHECK (
    (status = 'Draft' AND char_length(btrim(short_description)) <= 500)
    OR (status <> 'Draft' AND char_length(btrim(short_description)) BETWEEN 5 AND 500)
  ),
  ADD CONSTRAINT events_description_draft_or_pub_check CHECK (
    (status = 'Draft' AND char_length(btrim(description)) <= 12000)
    OR (status <> 'Draft' AND char_length(btrim(description)) BETWEEN 10 AND 12000)
  ),
  ADD CONSTRAINT events_category_draft_or_pub_check CHECK (
    (status = 'Draft' AND char_length(btrim(category)) <= 100)
    OR (status <> 'Draft' AND char_length(btrim(category)) BETWEEN 2 AND 100)
  ),
  ADD CONSTRAINT events_publish_dates_check CHECK (
    (
      status = 'Draft'
      AND (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
    )
    OR (
      status <> 'Draft'
      AND start_date IS NOT NULL
      AND (end_date IS NULL OR end_date >= start_date)
    )
  );

CREATE OR REPLACE FUNCTION public.set_event_admin_actor()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_by := COALESCE(NEW.created_by, auth.uid());
    NEW.updated_by := COALESCE(auth.uid(), NEW.updated_by);
  ELSE
    NEW.created_by := OLD.created_by;
    NEW.updated_by := COALESCE(auth.uid(), NEW.updated_by);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_events_set_admin_actor ON public.events;
CREATE TRIGGER trg_events_set_admin_actor
  BEFORE INSERT OR UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_event_admin_actor();
