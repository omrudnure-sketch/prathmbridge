-- 0006: Events & Hackathons schema (events, event_gallery, event_results, event_outcomes), RLS, grants, and Storage bucket

CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 180),
  slug text NOT NULL UNIQUE CHECK (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    AND char_length(slug) BETWEEN 2 AND 180
  ),
  short_description text NOT NULL CHECK (char_length(btrim(short_description)) BETWEEN 5 AND 500),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 10 AND 12000),
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 2 AND 100),
  banner_url text NULL CHECK (banner_url IS NULL OR char_length(btrim(banner_url)) <= 600),
  start_date date NOT NULL,
  end_date date NULL CHECK (end_date IS NULL OR end_date >= start_date),
  start_time text NULL CHECK (start_time IS NULL OR char_length(btrim(start_time)) <= 40),
  end_time text NULL CHECK (end_time IS NULL OR char_length(btrim(end_time)) <= 40),
  registration_deadline timestamptz NULL,
  venue text NOT NULL DEFAULT '' CHECK (char_length(venue) <= 400),
  online_details text NOT NULL DEFAULT '' CHECK (char_length(online_details) <= 600),
  event_mode text NOT NULL DEFAULT 'Online' CHECK (event_mode IN ('Online', 'Offline', 'Hybrid')),
  eligibility text NOT NULL DEFAULT '' CHECK (char_length(eligibility) <= 400),
  team_size text NOT NULL DEFAULT '' CHECK (char_length(team_size) <= 120),
  technologies text[] NOT NULL DEFAULT '{}'::text[],
  registration_url text NULL CHECK (
    registration_url IS NULL
    OR registration_url = ''
    OR registration_url ~* '^https?://'
  ),
  organiser text NOT NULL DEFAULT '' CHECK (char_length(organiser) <= 200),
  contact_information text NOT NULL DEFAULT '' CHECK (char_length(contact_information) <= 400),
  rules text NOT NULL DEFAULT '' CHECK (char_length(rules) <= 8000),
  schedule jsonb NOT NULL DEFAULT '[]'::jsonb,
  faqs jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'Draft' CHECK (
    status IN (
      'Draft',
      'Upcoming',
      'Registration Open',
      'Registration Closed',
      'Ongoing',
      'Completed',
      'Cancelled'
    )
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_status_dates
  ON public.events (status, start_date ASC, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_events_category_status
  ON public.events (category, status, start_date ASC);

CREATE INDEX IF NOT EXISTS idx_events_featured
  ON public.events (is_featured, status, start_date ASC);

DROP TRIGGER IF EXISTS trg_events_set_updated_at ON public.events;
CREATE TRIGGER trg_events_set_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.event_gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  image_url text NOT NULL CHECK (char_length(btrim(image_url)) BETWEEN 1 AND 600),
  caption text NOT NULL DEFAULT '' CHECK (char_length(caption) <= 300),
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_gallery_event_order
  ON public.event_gallery (event_id, display_order ASC, created_at ASC);

CREATE TABLE IF NOT EXISTS public.event_results (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  winner_name text NOT NULL CHECK (char_length(btrim(winner_name)) BETWEEN 1 AND 180),
  position text NOT NULL CHECK (char_length(btrim(position)) BETWEEN 1 AND 100),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 1000),
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  is_published boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_results_event_order
  ON public.event_results (event_id, display_order ASC, created_at ASC);

-- Companion table ensuring unpublished post-event highlights, announcements, and resource links
-- are protected by PostgreSQL RLS until explicitly released by an administrator.
CREATE TABLE IF NOT EXISTS public.event_outcomes (
  event_id uuid PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE,
  highlights jsonb NOT NULL DEFAULT '[]'::jsonb,
  results_summary text NOT NULL DEFAULT '' CHECK (char_length(results_summary) <= 4000),
  resource_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_event_outcomes_set_updated_at ON public.event_outcomes;
CREATE TRIGGER trg_event_outcomes_set_updated_at
  BEFORE UPDATE ON public.event_outcomes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Enable Row Level Security & Least-Privilege Grants
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_outcomes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.events FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.events TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.events TO authenticated;

REVOKE ALL ON public.event_gallery FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.event_gallery TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_gallery TO authenticated;

REVOKE ALL ON public.event_results FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.event_results TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_results TO authenticated;

REVOKE ALL ON public.event_outcomes FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.event_outcomes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.event_outcomes TO authenticated;

-- Events RLS Policies (Drafts strictly invisible to non-admins)
DROP POLICY IF EXISTS "events_public_select_published" ON public.events;
CREATE POLICY "events_public_select_published"
  ON public.events
  FOR SELECT
  TO anon, authenticated
  USING (status <> 'Draft');

DROP POLICY IF EXISTS "events_admin_select_all" ON public.events;
CREATE POLICY "events_admin_select_all"
  ON public.events
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "events_admin_insert" ON public.events;
CREATE POLICY "events_admin_insert"
  ON public.events
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "events_admin_update" ON public.events;
CREATE POLICY "events_admin_update"
  ON public.events
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "events_admin_delete" ON public.events;
CREATE POLICY "events_admin_delete"
  ON public.events
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Event Gallery RLS Policies (only visible when both item and parent event are published)
DROP POLICY IF EXISTS "event_gallery_public_select_published" ON public.event_gallery;
CREATE POLICY "event_gallery_public_select_published"
  ON public.event_gallery
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_gallery.event_id AND e.status <> 'Draft'
    )
  );

DROP POLICY IF EXISTS "event_gallery_admin_select_all" ON public.event_gallery;
CREATE POLICY "event_gallery_admin_select_all"
  ON public.event_gallery
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "event_gallery_admin_insert" ON public.event_gallery;
CREATE POLICY "event_gallery_admin_insert"
  ON public.event_gallery
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "event_gallery_admin_update" ON public.event_gallery;
CREATE POLICY "event_gallery_admin_update"
  ON public.event_gallery
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "event_gallery_admin_delete" ON public.event_gallery;
CREATE POLICY "event_gallery_admin_delete"
  ON public.event_gallery
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Event Results RLS Policies
DROP POLICY IF EXISTS "event_results_public_select_published" ON public.event_results;
CREATE POLICY "event_results_public_select_published"
  ON public.event_results
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_results.event_id AND e.status <> 'Draft'
    )
  );

DROP POLICY IF EXISTS "event_results_admin_select_all" ON public.event_results;
CREATE POLICY "event_results_admin_select_all"
  ON public.event_results
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "event_results_admin_insert" ON public.event_results;
CREATE POLICY "event_results_admin_insert"
  ON public.event_results
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "event_results_admin_update" ON public.event_results;
CREATE POLICY "event_results_admin_update"
  ON public.event_results
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "event_results_admin_delete" ON public.event_results;
CREATE POLICY "event_results_admin_delete"
  ON public.event_results
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Event Outcomes RLS Policies
DROP POLICY IF EXISTS "event_outcomes_public_select_published" ON public.event_outcomes;
CREATE POLICY "event_outcomes_public_select_published"
  ON public.event_outcomes
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.events e
      WHERE e.id = event_outcomes.event_id AND e.status <> 'Draft'
    )
  );

DROP POLICY IF EXISTS "event_outcomes_admin_select_all" ON public.event_outcomes;
CREATE POLICY "event_outcomes_admin_select_all"
  ON public.event_outcomes
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "event_outcomes_admin_insert" ON public.event_outcomes;
CREATE POLICY "event_outcomes_admin_insert"
  ON public.event_outcomes
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "event_outcomes_admin_update" ON public.event_outcomes;
CREATE POLICY "event_outcomes_admin_update"
  ON public.event_outcomes
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "event_outcomes_admin_delete" ON public.event_outcomes;
CREATE POLICY "event_outcomes_admin_delete"
  ON public.event_outcomes
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Storage Bucket for Event Banners & Gallery Images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-images',
  'event-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "event_images_public_read" ON storage.objects;
CREATE POLICY "event_images_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'event-images');

DROP POLICY IF EXISTS "event_images_admin_insert" ON storage.objects;
CREATE POLICY "event_images_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'event-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "event_images_admin_update" ON storage.objects;
CREATE POLICY "event_images_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'event-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'event-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "event_images_admin_delete" ON storage.objects;
CREATE POLICY "event_images_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'event-images'
    AND public.is_admin()
  );
