-- 0002: Courses and Course Modules tables, indexes, triggers, grants, and RLS policies

CREATE TABLE IF NOT EXISTS public.courses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 2 AND 160),
  slug text NOT NULL UNIQUE CHECK (
    slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    AND char_length(slug) BETWEEN 2 AND 160
  ),
  short_description text NOT NULL CHECK (char_length(btrim(short_description)) BETWEEN 5 AND 400),
  full_description text NOT NULL CHECK (char_length(btrim(full_description)) BETWEEN 10 AND 8000),
  category text NOT NULL CHECK (char_length(btrim(category)) BETWEEN 2 AND 100),
  duration text NULL CHECK (duration IS NULL OR char_length(btrim(duration)) <= 120),
  eligibility text NOT NULL DEFAULT 'College students & graduates (track fit confirmed during counselling)'
    CHECK (char_length(eligibility) <= 300),
  skill_level text NOT NULL DEFAULT 'Beginner to Intermediate'
    CHECK (char_length(btrim(skill_level)) BETWEEN 2 AND 100),
  course_image text NULL CHECK (course_image IS NULL OR char_length(btrim(course_image)) <= 500),
  technologies text[] NOT NULL DEFAULT '{}'::text[],
  learning_outcomes jsonb NOT NULL DEFAULT '{"objectives":[],"skills":[]}'::jsonb,
  featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_status_order
  ON public.courses (status, display_order ASC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_courses_category_status
  ON public.courses (category, status, display_order ASC);

DROP TRIGGER IF EXISTS trg_courses_set_updated_at ON public.courses;
CREATE TRIGGER trg_courses_set_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.course_modules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  module_title text NOT NULL CHECK (char_length(btrim(module_title)) BETWEEN 2 AND 200),
  module_description text NOT NULL DEFAULT '' CHECK (char_length(module_description) <= 2000),
  lecture_topics jsonb NOT NULL DEFAULT '[]'::jsonb,
  projects jsonb NOT NULL DEFAULT '{"assignment":"","items":[]}'::jsonb,
  display_order integer NOT NULL DEFAULT 1 CHECK (display_order >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_modules_course_order
  ON public.course_modules (course_id, display_order ASC, created_at ASC);

-- Row Level Security & Least-Privilege Grants
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.courses FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.courses TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.courses TO authenticated;

REVOKE ALL ON public.course_modules FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.course_modules TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.course_modules TO authenticated;

-- Public visitors can read published courses only; admins can read all (including drafts)
DROP POLICY IF EXISTS "courses_public_select_published" ON public.courses;
CREATE POLICY "courses_public_select_published"
  ON public.courses
  FOR SELECT
  TO anon, authenticated
  USING (status = 'published');

DROP POLICY IF EXISTS "courses_admin_select_all" ON public.courses;
CREATE POLICY "courses_admin_select_all"
  ON public.courses
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "courses_admin_insert" ON public.courses;
CREATE POLICY "courses_admin_insert"
  ON public.courses
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "courses_admin_update" ON public.courses;
CREATE POLICY "courses_admin_update"
  ON public.courses
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "courses_admin_delete" ON public.courses;
CREATE POLICY "courses_admin_delete"
  ON public.courses
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Public visitors can read modules belonging to published courses only
DROP POLICY IF EXISTS "course_modules_public_select_published" ON public.course_modules;
CREATE POLICY "course_modules_public_select_published"
  ON public.course_modules
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.courses c
      WHERE c.id = course_modules.course_id
        AND c.status = 'published'
    )
  );

DROP POLICY IF EXISTS "course_modules_admin_select_all" ON public.course_modules;
CREATE POLICY "course_modules_admin_select_all"
  ON public.course_modules
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "course_modules_admin_insert" ON public.course_modules;
CREATE POLICY "course_modules_admin_insert"
  ON public.course_modules
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "course_modules_admin_update" ON public.course_modules;
CREATE POLICY "course_modules_admin_update"
  ON public.course_modules
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "course_modules_admin_delete" ON public.course_modules;
CREATE POLICY "course_modules_admin_delete"
  ON public.course_modules
  FOR DELETE
  TO authenticated
  USING (public.is_admin());
