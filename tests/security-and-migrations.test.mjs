import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

function readMigration(filename) {
  return fs.readFileSync(path.join(ROOT_DIR, 'supabase/migrations', filename), 'utf8')
}

function stripSqlComments(sql) {
  return sql.replace(/--.*$/gm, '')
}

function stripEnvComments(envText) {
  return envText.replace(/^\s*#.*$/gm, '')
}

function stripJsComments(code) {
  return code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')
}

test('SQL migrations enforce RLS and strict least-privilege grants across all tables', () => {
  const m1 = stripSqlComments(readMigration('202612020001_schemas_extensions_and_admins.sql'))
  const m2 = stripSqlComments(readMigration('202612020002_courses_and_modules.sql'))
  const m3 = stripSqlComments(readMigration('202612020003_enquiries_and_submit_rpc.sql'))
  const m4 = stripSqlComments(readMigration('202612020004_storage_course_images.sql'))

  // Private schema & admin registry
  assert.match(m1, /REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated/i)
  assert.match(m1, /ALTER TABLE public\.admin_profiles ENABLE ROW LEVEL SECURITY/i)
  assert.match(m1, /REVOKE ALL ON public\.admin_profiles FROM PUBLIC, anon, authenticated/i)
  assert.doesNotMatch(m1, /GRANT\s+(INSERT|UPDATE|DELETE)\s+ON\s+public\.admin_profiles/i)
  assert.doesNotMatch(m1, /user_metadata|raw_user_meta_data/i)
  assert.match(m1, /CREATE OR REPLACE FUNCTION public\.is_admin\(\)/i)

  // Courses & modules
  assert.match(m2, /ALTER TABLE public\.courses ENABLE ROW LEVEL SECURITY/i)
  assert.match(m2, /ALTER TABLE public\.course_modules ENABLE ROW LEVEL SECURITY/i)
  assert.match(m2, /USING \(status = 'published'\)/i)
  assert.match(m2, /c\.status = 'published'/i)
  assert.match(m2, /ON DELETE CASCADE/i) // course_modules cascades when course is deleted

  // Enquiries: zero anon grants or policies, safe ON DELETE SET NULL for course_id
  assert.match(m3, /ALTER TABLE public\.enquiries ENABLE ROW LEVEL SECURITY/i)
  assert.match(m3, /REVOKE ALL ON public\.enquiries FROM PUBLIC, anon, authenticated/i)
  assert.doesNotMatch(m3, /CREATE POLICY[^;]*?ON\s+public\.enquiries[^;]*?TO\s+anon/i)
  assert.doesNotMatch(m3, /GRANT\s+(SELECT|INSERT|UPDATE|DELETE|ALL)[^;]*?ON\s+public\.enquiries[^;]*?TO\s+[^;]*anon/i)
  assert.match(m3, /course_id uuid NULL REFERENCES public\.courses\(id\) ON DELETE SET NULL/i)
  assert.match(m3, /GRANT UPDATE \(status, admin_notes\) ON public\.enquiries TO authenticated/i)
  assert.match(m3, /CHECK \(status IN \('New', 'Contacted', 'Converted', 'Rejected'\)\)/i)

  // Storage: admin-only writes & safe raster MIME allowlist
  assert.match(m4, /'course-images'/i)
  assert.match(m4, /ARRAY\['image\/jpeg', 'image\/png', 'image\/webp'\]/i)
  assert.match(m4, /FOR INSERT[\s\S]*?public\.is_admin\(\)/i)
  assert.match(m4, /FOR UPDATE[\s\S]*?public\.is_admin\(\)/i)
  assert.match(m4, /FOR DELETE[\s\S]*?public\.is_admin\(\)/i)

  // Events, gallery, results, outcomes & event-images storage
  const m6 = stripSqlComments(readMigration('202612030006_events_gallery_results_storage.sql'))
  assert.match(m6, /ALTER TABLE public\.events ENABLE ROW LEVEL SECURITY/i)
  assert.match(m6, /ALTER TABLE public\.event_gallery ENABLE ROW LEVEL SECURITY/i)
  assert.match(m6, /ALTER TABLE public\.event_results ENABLE ROW LEVEL SECURITY/i)
  assert.match(m6, /ALTER TABLE public\.event_outcomes ENABLE ROW LEVEL SECURITY/i)
  assert.match(m6, /REVOKE ALL ON public\.events FROM PUBLIC, anon, authenticated/i)
  assert.match(m6, /REVOKE ALL ON public\.event_gallery FROM PUBLIC, anon, authenticated/i)
  assert.match(m6, /REVOKE ALL ON public\.event_results FROM PUBLIC, anon, authenticated/i)
  assert.match(m6, /REVOKE ALL ON public\.event_outcomes FROM PUBLIC, anon, authenticated/i)
  assert.match(m6, /USING \(status <> 'Draft'\)/i)
  assert.match(m6, /is_published = true[\s\S]*?e\.status <> 'Draft'/i)
  assert.match(m6, /registration_url ~\* '\^https\?:\/\/'/i)
  assert.match(m6, /'event-images'/i)
  assert.match(m6, /bucket_id = 'event-images'[\s\S]*?public\.is_admin\(\)/i)

  // Event draft ownership and draft-vs-published constraints
  const m7 = stripSqlComments(readMigration('202612030007_event_draft_support.sql'))
  assert.match(m7, /created_by uuid NULL REFERENCES auth\.users\(id\)/i)
  assert.match(m7, /updated_by uuid NULL REFERENCES auth\.users\(id\)/i)
  assert.match(m7, /events_publish_dates_check/i)
  assert.match(m7, /trg_events_set_admin_actor/i)
})

test('Supabase config disables public signups and .env.example uses publishable key only', () => {
  const configToml = fs.readFileSync(path.join(ROOT_DIR, 'supabase/config.toml'), 'utf8')
  const envExample = stripEnvComments(
    fs.readFileSync(path.join(ROOT_DIR, '.env.example'), 'utf8')
  )

  assert.match(configToml, /enable_signup\s*=\s*false/i)
  assert.match(envExample, /^VITE_SUPABASE_URL=/m)
  assert.match(envExample, /^VITE_SUPABASE_PUBLISHABLE_KEY=/m)
  assert.doesNotMatch(envExample, /SERVICE_ROLE|SECRET_KEY|PASSWORD/i)
})

test('Frontend source and production bundle contain zero service_role secrets or hardcoded admin credentials', () => {
  const srcFiles = []
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) srcFiles.push(full)
    }
  }
  walk(path.join(ROOT_DIR, 'src'))

  for (const file of srcFiles) {
    const content = stripJsComments(fs.readFileSync(file, 'utf8'))
    assert.doesNotMatch(content, /SUPABASE_SERVICE_ROLE_KEY/i, `Secret key ref in ${file}`)
    assert.doesNotMatch(content, /user_metadata/i, `Insecure user_metadata check in ${file}`)
  }

  const distAssetsDir = path.join(ROOT_DIR, 'dist/assets')
  if (fs.existsSync(distAssetsDir)) {
    for (const asset of fs.readdirSync(distAssetsDir)) {
      if (!asset.endsWith('.js')) continue
      const js = fs.readFileSync(path.join(distAssetsDir, asset), 'utf8')
      assert.doesNotMatch(js, /SUPABASE_SERVICE_ROLE_KEY/i, `Secret leak in dist/assets/${asset}`)
      assert.doesNotMatch(js, /service_role/i, `service_role string in dist/assets/${asset}`)
    }
  }
})

test('index.html avoids inline event handler scripts', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8')
  assert.doesNotMatch(indexHtml, /\sonload\s*=/i)
})

test('Admin portal shows logged-in email without role badges and enforces current password verification', () => {
  const layoutSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/admin/AdminLayout.jsx'),
    'utf8'
  )
  assert.doesNotMatch(layoutSrc, /roleLabel|adminRole/)
  assert.match(layoutSrc, /signedInEmail/)

  const settingsSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/admin/AccountSettingsSection.jsx'),
    'utf8'
  )
  assert.doesNotMatch(settingsSrc, /Authorised Role/)
  assert.match(settingsSrc, /user\?\.email/)
  assert.match(settingsSrc, /settings-current-password/)
  assert.match(settingsSrc, /requireCurrentPassword:\s*true/)

  const authContextSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/context/AdminAuthContext.jsx'),
    'utf8'
  )
  assert.match(authContextSrc, /createEphemeralSupabaseClient/)
  assert.match(authContextSrc, /signInWithPassword/)
  assert.doesNotMatch(stripJsComments(authContextSrc), /verifyClient\.auth\.signOut/)
})
