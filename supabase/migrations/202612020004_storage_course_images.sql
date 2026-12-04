-- 0004: Supabase Storage bucket and strict admin-write policies for course imagery

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'course-images',
  'course-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access for course banner images
DROP POLICY IF EXISTS "course_images_public_read" ON storage.objects;
CREATE POLICY "course_images_public_read"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'course-images');

-- Strictly verified administrators can upload, replace, or remove course images
DROP POLICY IF EXISTS "course_images_admin_insert" ON storage.objects;
CREATE POLICY "course_images_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'course-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "course_images_admin_update" ON storage.objects;
CREATE POLICY "course_images_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'course-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'course-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "course_images_admin_delete" ON storage.objects;
CREATE POLICY "course_images_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'course-images'
    AND public.is_admin()
  );
