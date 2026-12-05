-- 0009: Placement Management schema, strict RLS, grants, and Storage bucket (zero initial seed rows)

CREATE TABLE IF NOT EXISTS public.placements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 140),
  description text NOT NULL CHECK (char_length(btrim(description)) BETWEEN 5 AND 1500),
  photo_url text NULL CHECK (photo_url IS NULL OR char_length(btrim(photo_url)) <= 600),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_placements_status_created
  ON public.placements (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_placements_set_updated_at ON public.placements;
CREATE TRIGGER trg_placements_set_updated_at
  BEFORE UPDATE ON public.placements
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.placements ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.placements FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.placements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.placements TO authenticated;

-- Public visitors may only read published placement stories; admins may read all (including drafts)
DROP POLICY IF EXISTS "placements_public_select_published" ON public.placements;
CREATE POLICY "placements_public_select_published"
  ON public.placements
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "placements_admin_select_all" ON public.placements;
CREATE POLICY "placements_admin_select_all"
  ON public.placements
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "placements_admin_insert" ON public.placements;
CREATE POLICY "placements_admin_insert"
  ON public.placements
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "placements_admin_update" ON public.placements;
CREATE POLICY "placements_admin_update"
  ON public.placements
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "placements_admin_delete" ON public.placements;
CREATE POLICY "placements_admin_delete"
  ON public.placements
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Storage bucket for uploaded student placement photos
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'placement-images',
  'placement-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "placement_images_public_read" ON storage.objects;
CREATE POLICY "placement_images_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'placement-images');

DROP POLICY IF EXISTS "placement_images_admin_insert" ON storage.objects;
CREATE POLICY "placement_images_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'placement-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "placement_images_admin_update" ON storage.objects;
CREATE POLICY "placement_images_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'placement-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'placement-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "placement_images_admin_delete" ON storage.objects;
CREATE POLICY "placement_images_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'placement-images'
    AND public.is_admin()
  );
