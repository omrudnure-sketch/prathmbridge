import http from 'node:http'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SUPABASE_DIR = path.join(ROOT_DIR, 'supabase')
const DB_PATH = process.env.LOCAL_DB_PATH || path.join(SUPABASE_DIR, '.local.sqlite')
const STORAGE_ROOT = process.env.LOCAL_STORAGE_DIR || path.join(SUPABASE_DIR, '.local-storage')
const COURSE_IMAGES_DIR = path.join(STORAGE_ROOT, 'course-images')
const EVENT_IMAGES_DIR = path.join(STORAGE_ROOT, 'event-images')
const PLACEMENT_IMAGES_DIR = path.join(STORAGE_ROOT, 'placement-images')
const BUCKET_DIRS = {
  'course-images': COURSE_IMAGES_DIR,
  'event-images': EVENT_IMAGES_DIR,
  'placement-images': PLACEMENT_IMAGES_DIR,
}
const COURSE_SEED_PATHS = [
  path.join(SUPABASE_DIR, 'migrations', '202612020005_seed_courses.sql'),
  path.join(SUPABASE_DIR, 'migrations', '202612040008_add_aiml_course.sql'),
]

const PORT = Number(process.env.LOCAL_SUPABASE_PORT || 54321)
const HOST = process.env.LOCAL_SUPABASE_HOST || '127.0.0.1'
const JWT_SECRET = process.env.LOCAL_JWT_SECRET || 'local-dev-only-hmac-secret-do-not-use-in-prod'
const LOCAL_ADMIN_EMAIL = (process.env.LOCAL_ADMIN_EMAIL || 'admin@prathambridge.local').toLowerCase()
const LOCAL_ADMIN_PASSWORD = process.env.LOCAL_ADMIN_PASSWORD || 'AdminTest@1234'
const LOCAL_USER_EMAIL = (process.env.LOCAL_USER_EMAIL || 'student@prathambridge.local').toLowerCase()
const LOCAL_USER_PASSWORD = process.env.LOCAL_USER_PASSWORD || 'StudentTest@1234'

const ALLOWED_IMAGE_MIME = new Set(['image/jpeg', 'image/png', 'image/webp'])
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

fs.mkdirSync(SUPABASE_DIR, { recursive: true })
fs.mkdirSync(COURSE_IMAGES_DIR, { recursive: true })
fs.mkdirSync(EVENT_IMAGES_DIR, { recursive: true })
fs.mkdirSync(PLACEMENT_IMAGES_DIR, { recursive: true })

const db = new DatabaseSync(DB_PATH)
db.exec('PRAGMA foreign_keys = ON;')
db.exec('PRAGMA journal_mode = WAL;')

db.exec(`
  CREATE TABLE IF NOT EXISTS auth_users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS admin_profiles (
    id TEXT PRIMARY KEY REFERENCES auth_users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'super_admin')),
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    short_description TEXT NOT NULL,
    full_description TEXT NOT NULL,
    category TEXT NOT NULL,
    duration TEXT NULL,
    eligibility TEXT NOT NULL DEFAULT '',
    skill_level TEXT NOT NULL DEFAULT 'Beginner to Intermediate',
    course_image TEXT NULL,
    technologies TEXT NOT NULL DEFAULT '[]',
    learning_outcomes TEXT NOT NULL DEFAULT '{"objectives":[],"skills":[]}',
    featured INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS course_modules (
    id TEXT PRIMARY KEY,
    course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    module_title TEXT NOT NULL,
    module_description TEXT NOT NULL DEFAULT '',
    lecture_topics TEXT NOT NULL DEFAULT '[]',
    projects TEXT NOT NULL DEFAULT '{"assignment":"","items":[]}',
    display_order INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS enquiries (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    college TEXT NOT NULL,
    course_id TEXT NULL REFERENCES courses(id) ON DELETE SET NULL,
    course_name TEXT NOT NULL,
    message TEXT NOT NULL,
    consent_accepted INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Converted', 'Rejected')),
    admin_notes TEXT NOT NULL DEFAULT '',
    source_page TEXT NOT NULL DEFAULT '/',
    notification_status TEXT NOT NULL DEFAULT 'pending' CHECK (notification_status IN ('pending', 'sent', 'failed')),
    notification_attempts INTEGER NOT NULL DEFAULT 0,
    notification_sent_at TEXT NULL,
    notification_error TEXT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS enquiry_rate_limits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    scope TEXT NOT NULL,
    subject_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    short_description TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    banner_url TEXT NULL,
    start_date TEXT NULL,
    end_date TEXT NULL,
    start_time TEXT NULL,
    end_time TEXT NULL,
    registration_deadline TEXT NULL,
    venue TEXT NOT NULL DEFAULT '',
    online_details TEXT NOT NULL DEFAULT '',
    event_mode TEXT NOT NULL DEFAULT 'Online' CHECK (event_mode IN ('Online', 'Offline', 'Hybrid')),
    eligibility TEXT NOT NULL DEFAULT '',
    team_size TEXT NOT NULL DEFAULT '',
    technologies TEXT NOT NULL DEFAULT '[]',
    registration_url TEXT NULL,
    organiser TEXT NOT NULL DEFAULT '',
    contact_information TEXT NOT NULL DEFAULT '',
    rules TEXT NOT NULL DEFAULT '',
    schedule TEXT NOT NULL DEFAULT '[]',
    faqs TEXT NOT NULL DEFAULT '[]',
    is_featured INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Upcoming', 'Registration Open', 'Registration Closed', 'Ongoing', 'Completed', 'Cancelled')),
    created_by TEXT NULL,
    updated_by TEXT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS event_gallery (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    caption TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 1,
    is_published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS event_results (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    winner_name TEXT NOT NULL,
    position TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 1,
    is_published INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS event_outcomes (
    event_id TEXT PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE,
    highlights TEXT NOT NULL DEFAULT '[]',
    results_summary TEXT NOT NULL DEFAULT '',
    resource_links TEXT NOT NULL DEFAULT '[]',
    is_published INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS placements (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    photo_url TEXT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`)

// Upgrade pre-existing local SQLite enquiries & events tables safely without losing data
const enquiryCols = db.prepare('PRAGMA table_info(enquiries)').all()
if (!enquiryCols.some((c) => c.name === 'notification_status')) {
  db.exec(`
    ALTER TABLE enquiries ADD COLUMN notification_status TEXT NOT NULL DEFAULT 'pending';
    ALTER TABLE enquiries ADD COLUMN notification_attempts INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE enquiries ADD COLUMN notification_sent_at TEXT NULL;
    ALTER TABLE enquiries ADD COLUMN notification_error TEXT NULL;
  `)
}

const eventCols = db.prepare('PRAGMA table_info(events)').all()
const hasCreatedByCol = eventCols.some((c) => c.name === 'created_by')
const startDateCol = eventCols.find((c) => c.name === 'start_date')
if (!hasCreatedByCol || Number(startDateCol?.notnull) === 1) {
  db.exec('PRAGMA foreign_keys = OFF;')
  db.exec(`
    BEGIN IMMEDIATE;
    CREATE TABLE events_v2 (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      short_description TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      banner_url TEXT NULL,
      start_date TEXT NULL,
      end_date TEXT NULL,
      start_time TEXT NULL,
      end_time TEXT NULL,
      registration_deadline TEXT NULL,
      venue TEXT NOT NULL DEFAULT '',
      online_details TEXT NOT NULL DEFAULT '',
      event_mode TEXT NOT NULL DEFAULT 'Online' CHECK (event_mode IN ('Online', 'Offline', 'Hybrid')),
      eligibility TEXT NOT NULL DEFAULT '',
      team_size TEXT NOT NULL DEFAULT '',
      technologies TEXT NOT NULL DEFAULT '[]',
      registration_url TEXT NULL,
      organiser TEXT NOT NULL DEFAULT '',
      contact_information TEXT NOT NULL DEFAULT '',
      rules TEXT NOT NULL DEFAULT '',
      schedule TEXT NOT NULL DEFAULT '[]',
      faqs TEXT NOT NULL DEFAULT '[]',
      is_featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Upcoming', 'Registration Open', 'Registration Closed', 'Ongoing', 'Completed', 'Cancelled')),
      created_by TEXT NULL,
      updated_by TEXT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    INSERT INTO events_v2 (
      id, title, slug, short_description, description, category, banner_url,
      start_date, end_date, start_time, end_time, registration_deadline,
      venue, online_details, event_mode, eligibility, team_size, technologies,
      registration_url, organiser, contact_information, rules, schedule, faqs,
      is_featured, status, created_by, updated_by, created_at, updated_at
    )
    SELECT
      id, title, slug, short_description, description, category, banner_url,
      NULLIF(start_date, ''), end_date, start_time, end_time, registration_deadline,
      venue, online_details, event_mode, eligibility, team_size, technologies,
      registration_url, organiser, contact_information, rules, schedule, faqs,
      is_featured, status, NULL, NULL, created_at, updated_at
    FROM events;
    DROP TABLE events;
    ALTER TABLE events_v2 RENAME TO events;
    COMMIT;
  `)
  db.exec('PRAGMA foreign_keys = ON;')
}

function validateLocalEventConstraints(candidate) {
  const regUrl = candidate.registration_url ? String(candidate.registration_url).trim() : ''
  if (regUrl && !/^https?:\/\//i.test(regUrl)) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_registration_url_check"',
    }
  }
  const startDate = candidate.start_date ? String(candidate.start_date).trim() : ''
  const endDate = candidate.end_date ? String(candidate.end_date).trim() : ''
  if (endDate && startDate && endDate < startDate) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_end_date_check"',
    }
  }
  const status = String(candidate.status || 'Draft')
  const title = String(candidate.title || '').trim()
  const shortDesc = String(candidate.short_description || '').trim()
  const desc = String(candidate.description || '').trim()
  const category = String(candidate.category || '').trim()

  if (status === 'Draft') {
    if (title.length < 1 || title.length > 180) {
      return {
        code: '23514',
        message: 'new row for relation "events" violates check constraint "events_title_draft_or_pub_check"',
      }
    }
    return null
  }

  if (title.length < 2 || title.length > 180) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_title_draft_or_pub_check"',
    }
  }
  if (shortDesc.length < 5 || shortDesc.length > 500) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_short_description_draft_or_pub_check"',
    }
  }
  if (desc.length < 10 || desc.length > 12000) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_description_draft_or_pub_check"',
    }
  }
  if (category.length < 2 || category.length > 100) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_category_draft_or_pub_check"',
    }
  }
  if (!startDate) {
    return {
      code: '23514',
      message: 'new row for relation "events" violates check constraint "events_publish_dates_check"',
    }
  }
  return null
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

function verifyPassword(password, stored) {
  const [salt, expectedHex] = String(stored || '').split(':')
  if (!salt || !expectedHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const expected = Buffer.from(expectedHex, 'hex')
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected)
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url')
}

function signJwt(payload, expiresInSeconds = 3600) {
  const now = Math.floor(Date.now() / 1000)
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds,
  }
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = base64UrlEncode(JSON.stringify(fullPayload))
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url')
  return { token: `${header}.${body}.${sig}`, expiresAt: fullPayload.exp }
}

function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [header, body, sig] = parts
  const expectedSig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url')
  if (sig.length !== expectedSig.length) return null
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'))
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null
    return decoded
  } catch {
    return null
  }
}

function seedUsers() {
  const now = new Date().toISOString()

  const ensureUser = (email, password, adminRole = null) => {
    const existing = db.prepare('SELECT id FROM auth_users WHERE email = ?').get(email)
    const userId = existing?.id || crypto.randomUUID()
    if (!existing) {
      db.prepare('INSERT INTO auth_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
        .run(userId, email, hashPassword(password), now)
    }
    if (adminRole) {
      const existingProf = db.prepare('SELECT id FROM admin_profiles WHERE id = ?').get(userId)
      if (!existingProf) {
        db.prepare(
          'INSERT INTO admin_profiles (id, role, is_active, created_at) VALUES (?, ?, 1, ?)'
        ).run(userId, adminRole, now)
      }
    }
  }

  ensureUser(LOCAL_ADMIN_EMAIL, LOCAL_ADMIN_PASSWORD, 'super_admin')
  ensureUser(LOCAL_USER_EMAIL, LOCAL_USER_PASSWORD, null)
}

function unescapeSqlString(str) {
  return str.replace(/''/g, "'")
}

function parseSqlLiterals(line) {
  const values = []
  let i = 0
  while (i < line.length) {
    const ch = line[i]
    if (ch === "'") {
      i += 1
      let val = ''
      while (i < line.length) {
        if (line[i] === "'" && line[i + 1] === "'") {
          val += "'"
          i += 2
        } else if (line[i] === "'") {
          i += 1
          break
        } else {
          val += line[i]
          i += 1
        }
      }
      // Check optional ::jsonb suffix
      if (line.slice(i).startsWith('::jsonb')) i += 7
      values.push(unescapeSqlString(val))
    } else if (line.slice(i).startsWith('ARRAY[')) {
      i += 6
      const arr = []
      while (i < line.length && line[i] !== ']') {
        if (line[i] === "'") {
          i += 1
          let item = ''
          while (i < line.length) {
            if (line[i] === "'" && line[i + 1] === "'") {
              item += "'"
              i += 2
            } else if (line[i] === "'") {
              i += 1
              break
            } else {
              item += line[i]
              i += 1
            }
          }
          arr.push(item)
        } else {
          i += 1
        }
      }
      if (line[i] === ']') i += 1
      if (line.slice(i).startsWith('::text[]')) i += 8
      values.push(arr)
    } else if (/^NULL\b/i.test(line.slice(i))) {
      values.push(null)
      i += 4
    } else if (/^(true|false)\b/i.test(line.slice(i))) {
      const m = line.slice(i).match(/^(true|false)/i)
      values.push(m[1].toLowerCase() === 'true')
      i += m[1].length
    } else if (/^\d+/.test(line.slice(i))) {
      const m = line.slice(i).match(/^\d+/)
      values.push(Number(m[0]))
      i += m[0].length
    } else {
      i += 1
    }
  }
  return values
}

function seedCoursesFromMigration() {
  const existingCourseStmt = db.prepare('SELECT id FROM courses WHERE slug = ?')
  const existingModuleCountStmt = db.prepare(
    'SELECT COUNT(*) AS cnt FROM course_modules WHERE course_id = ?'
  )
  const insertCourse = db.prepare(`
    INSERT INTO courses (
      id, title, slug, short_description, full_description, category,
      duration, eligibility, skill_level, course_image, technologies,
      learning_outcomes, featured, status, display_order, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
  const insertModule = db.prepare(`
    INSERT INTO course_modules (
      id, course_id, module_title, module_description, lecture_topics, projects, display_order, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `)

  for (const seedPath of COURSE_SEED_PATHS) {
    if (!fs.existsSync(seedPath)) continue
    const sql = fs.readFileSync(seedPath, 'utf8')
    const blocks = sql.split(/INSERT INTO public\.courses\s*\(/i).slice(1)
    const now = new Date().toISOString()

    for (const block of blocks) {
      const valMatch = block.match(/VALUES\s*\(([\s\S]*?)\)\s*ON CONFLICT/i)
      if (!valMatch) continue
      const courseArgs = parseSqlLiterals(valMatch[1])
      if (courseArgs.length < 14) continue

      const slug = String(courseArgs[1] || '').trim()
      if (!slug) continue

      const existingRow = existingCourseStmt.get(slug)
      const courseId = existingRow?.id || crypto.randomUUID()

      if (!existingRow) {
        insertCourse.run(
          courseId,
          courseArgs[0],
          slug,
          courseArgs[2],
          courseArgs[3],
          courseArgs[4],
          courseArgs[5],
          courseArgs[6],
          courseArgs[7],
          courseArgs[8],
          JSON.stringify(courseArgs[9] || []),
          typeof courseArgs[10] === 'string'
            ? courseArgs[10]
            : JSON.stringify(courseArgs[10] || {}),
          courseArgs[11] ? 1 : 0,
          courseArgs[12] || 'published',
          Number(courseArgs[13] || 0),
          now,
          now
        )
      }

      const modCountRow = existingModuleCountStmt.get(courseId)
      if ((modCountRow?.cnt || 0) > 0) continue

      const modMatch = block.match(
        /INSERT INTO public\.course_modules[\s\S]*?VALUES\s*([\s\S]*?);\s*END IF;/i
      )
      if (modMatch) {
        const modLines = []
        const rawModBody = modMatch[1]
        const tupleChunks = rawModBody.split(/\(\s*v_course_id\s*,/i).slice(1)

        for (const chunk of tupleChunks) {
          const cleaned = chunk.trim().replace(/\)[,;]?$/, '')
          const modArgs = parseSqlLiterals(cleaned)
          if (modArgs.length >= 5) {
            modLines.push(modArgs)
          }
        }

        for (const modArgs of modLines) {
          insertModule.run(
            crypto.randomUUID(),
            courseId,
            modArgs[0],
            modArgs[1],
            typeof modArgs[2] === 'string' ? modArgs[2] : JSON.stringify(modArgs[2] || []),
            typeof modArgs[3] === 'string' ? modArgs[3] : JSON.stringify(modArgs[3] || {}),
            Number(modArgs[4] || 1),
            now
          )
        }
      }
    }
  }
}

seedUsers()
seedCoursesFromMigration()

function getAuthContext(req) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const claims = verifyJwt(token)
  if (!claims?.sub) {
    return { user: null, adminProfile: null, isAdmin: false }
  }
  const user = db.prepare('SELECT id, email, created_at FROM auth_users WHERE id = ?').get(claims.sub)
  if (!user) {
    return { user: null, adminProfile: null, isAdmin: false }
  }
  const profile = db
    .prepare('SELECT id, role, is_active, created_at FROM admin_profiles WHERE id = ? AND is_active = 1')
    .get(user.id)
  const isAdmin = Boolean(profile && ['admin', 'super_admin'].includes(profile.role))
  return { user, adminProfile: profile || null, isAdmin }
}

function getCorsHeaders(req) {
  const requestedHeaders = req?.headers?.['access-control-request-headers']
  const baseHeaders =
    'authorization, x-client-info, apikey, content-type, range, prefer, x-upsert, x-supabase-api-version, accept-profile, content-profile, accept'
  const allowHeaders = requestedHeaders ? `${baseHeaders}, ${requestedHeaders}` : baseHeaders

  const headers = {
    'Access-Control-Allow-Origin': req?.headers?.origin || '*',
    'Access-Control-Allow-Headers': allowHeaders,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD',
    'Access-Control-Expose-Headers': 'Content-Range, X-Total-Count',
    'Access-Control-Max-Age': '86400',
  }

  if (req?.headers?.origin) {
    headers.Vary = 'Origin'
  }
  if (req?.headers?.['access-control-request-private-network'] === 'true') {
    headers['Access-Control-Allow-Private-Network'] = 'true'
  }

  return headers
}

function sendJson(req, res, statusCode, body, extraHeaders = {}) {
  const payload = body === null ? '' : JSON.stringify(body)
  res.writeHead(statusCode, {
    ...getCorsHeaders(req),
    ...(payload ? { 'Content-Type': 'application/json' } : {}),
    ...extraHeaders,
  })
  res.end(payload)
}

async function readRawBody(req) {
  const chunks = []
  for await (const chunk of req) {
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

async function readJsonBody(req) {
  const raw = await readRawBody(req)
  if (!raw.length) return {}
  return JSON.parse(raw.toString('utf8'))
}

function hydrateCourseRow(row, includeModules = false) {
  const out = {
    ...row,
    technologies: JSON.parse(row.technologies || '[]'),
    learning_outcomes: JSON.parse(row.learning_outcomes || '{"objectives":[],"skills":[]}'),
    featured: Boolean(row.featured),
  }
  if (includeModules) {
    const mods = db
      .prepare('SELECT * FROM course_modules WHERE course_id = ? ORDER BY display_order ASC, created_at ASC')
      .all(row.id)
      .map(hydrateModuleRow)
    out.course_modules = mods
  }
  return out
}

function hydrateModuleRow(row) {
  return {
    ...row,
    lecture_topics: JSON.parse(row.lecture_topics || '[]'),
    projects: JSON.parse(row.projects || '{"assignment":"","items":[]}'),
  }
}

function hydrateGalleryRow(row) {
  return {
    ...row,
    is_published: Boolean(row.is_published),
  }
}

function hydrateResultRow(row) {
  return {
    ...row,
    is_published: Boolean(row.is_published),
  }
}

function hydrateOutcomeRow(row) {
  if (!row) return null
  return {
    ...row,
    highlights: JSON.parse(row.highlights || '[]'),
    resource_links: JSON.parse(row.resource_links || '[]'),
    is_published: Boolean(row.is_published),
  }
}

function hydrateEventRow(row, selectParam = '*', isAdmin = false) {
  const out = {
    ...row,
    technologies: JSON.parse(row.technologies || '[]'),
    schedule: JSON.parse(row.schedule || '[]'),
    faqs: JSON.parse(row.faqs || '[]'),
    is_featured: Boolean(row.is_featured),
  }
  const pubClause = isAdmin ? '' : ' AND is_published = 1'
  if (selectParam.includes('event_gallery')) {
    out.event_gallery = db
      .prepare(
        `SELECT * FROM event_gallery WHERE event_id = ?${pubClause} ORDER BY display_order ASC, created_at ASC`
      )
      .all(row.id)
      .map(hydrateGalleryRow)
  }
  if (selectParam.includes('event_results')) {
    out.event_results = db
      .prepare(
        `SELECT * FROM event_results WHERE event_id = ?${pubClause} ORDER BY display_order ASC, created_at ASC`
      )
      .all(row.id)
      .map(hydrateResultRow)
  }
  if (selectParam.includes('event_outcomes')) {
    const outcomes = db
      .prepare(`SELECT * FROM event_outcomes WHERE event_id = ?${pubClause}`)
      .all(row.id)
      .map(hydrateOutcomeRow)
    out.event_outcomes = outcomes
  }
  return out
}

function formatSupabaseUser(user) {
  return {
    id: user.id,
    aud: 'authenticated',
    role: 'authenticated',
    email: user.email,
    email_confirmed_at: user.created_at,
    app_metadata: { provider: 'email', providers: ['email'] },
    user_metadata: {},
    created_at: user.created_at,
    updated_at: user.created_at,
  }
}

function buildSqlFilterClause(table, url, authCtx) {
  const whereParts = []
  const params = []

  // Enforce local RLS mirror
  if (table === 'courses' && !authCtx.isAdmin) {
    whereParts.push("status = 'published'")
  } else if (table === 'course_modules' && !authCtx.isAdmin) {
    whereParts.push(
      "EXISTS (SELECT 1 FROM courses c WHERE c.id = course_modules.course_id AND c.status = 'published')"
    )
  } else if (table === 'events' && !authCtx.isAdmin) {
    whereParts.push("status <> 'Draft'")
  } else if (['event_gallery', 'event_results', 'event_outcomes'].includes(table) && !authCtx.isAdmin) {
    whereParts.push(
      `is_published = 1 AND EXISTS (SELECT 1 FROM events e WHERE e.id = ${table}.event_id AND e.status <> 'Draft')`
    )
  } else if (table === 'admin_profiles') {
    if (!authCtx.user) {
      whereParts.push('1 = 0')
    } else {
      whereParts.push('id = ? AND is_active = 1')
      params.push(authCtx.user.id)
    }
  } else if (table === 'placements' && !authCtx.isAdmin) {
    whereParts.push("status = 'published'")
  } else if (table === 'enquiries' && !authCtx.isAdmin) {
    return { forbidden: true }
  }

  for (const [key, rawVal] of url.searchParams.entries()) {
    if (['select', 'order', 'limit', 'offset', 'on_conflict'].includes(key)) continue
    if (key === 'or' && rawVal.startsWith('(') && rawVal.endsWith(')')) {
      const inner = rawVal.slice(1, -1)
      const clauses = inner.split(',')
      const subParts = []
      for (const c of clauses) {
        const m = c.match(/^([a-z0-9_]+)\.ilike\.%(.*)%$/i)
        if (m) {
          subParts.push(`lower(${m[1]}) LIKE ?`)
          params.push(`%${m[2].toLowerCase()}%`)
        }
      }
      if (subParts.length > 0) whereParts.push(`(${subParts.join(' OR ')})`)
      continue
    }

    if (rawVal === 'is.null') {
      whereParts.push(`${key} IS NULL`)
    } else if (rawVal.startsWith('eq.')) {
      whereParts.push(`${key} = ?`)
      params.push(rawVal.slice(3))
    } else if (rawVal.startsWith('neq.')) {
      whereParts.push(`${key} <> ?`)
      params.push(rawVal.slice(4))
    } else if (rawVal.startsWith('gte.')) {
      whereParts.push(`${key} >= ?`)
      params.push(rawVal.slice(4))
    } else if (rawVal.startsWith('lte.')) {
      whereParts.push(`${key} <= ?`)
      params.push(rawVal.slice(4))
    } else if (rawVal.startsWith('in.(') && rawVal.endsWith(')')) {
      const list = rawVal
        .slice(4, -1)
        .split(',')
        .map((v) => v.trim().replace(/^"|"$/g, ''))
        .filter(Boolean)
      if (list.length > 0) {
        whereParts.push(`${key} IN (${list.map(() => '?').join(', ')})`)
        params.push(...list)
      } else {
        whereParts.push('1 = 0')
      }
    }
  }

  return {
    forbidden: false,
    whereSql: whereParts.length > 0 ? `WHERE ${whereParts.join(' AND ')}` : '',
    params,
  }
}

function buildOrderSql(orderParam) {
  if (!orderParam) return ''
  const allowedCols = new Set([
    'display_order',
    'created_at',
    'updated_at',
    'title',
    'course_name',
    'status',
    'start_date',
    'end_date',
    'registration_deadline',
    'is_featured',
  ])
  const parts = orderParam
    .split(',')
    .map((segment) => {
      const [col, dir] = segment.trim().split('.')
      if (!allowedCols.has(col)) return null
      return `${col} ${dir?.toLowerCase() === 'desc' ? 'DESC' : 'ASC'}`
    })
    .filter(Boolean)
  return parts.length > 0 ? `ORDER BY ${parts.join(', ')}` : ''
}

function handleSubmitEnquiryLogic(payload, clientIp) {
  if (String(payload.botcheck || '').trim() !== '') {
    return {
      status: 400,
      body: { ok: false, code: 'SPAM_BLOCKED', message: 'Submission rejected by spam protection.' },
    }
  }

  const fullName = String(payload.fullName || '').trim()
  const email = String(payload.email || '').trim().toLowerCase()
  const phone = String(payload.phone || '').trim()
  const phoneDigits = phone.replace(/\D/g, '')
  const college = String(payload.college || '').trim()
  const rawCourseName = String(payload.course || '').trim()
  const courseIdInput = payload.courseId || null
  const message = String(payload.message || '').trim()
  const consent = Boolean(payload.consent)
  const sourcePage = String(payload.sourcePage || '/').slice(0, 120) || '/'

  if (fullName.length < 2 || fullName.length > 120) {
    return {
      status: 400,
      body: { ok: false, code: 'VALIDATION_ERROR', message: 'Full name must be between 2 and 120 characters.' },
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) {
    return {
      status: 400,
      body: { ok: false, code: 'VALIDATION_ERROR', message: 'Please enter a valid email address.' },
    }
  }
  if (!/^[+\d][\d\s()-]{6,22}$/.test(phone) || phoneDigits.length < 10 || phoneDigits.length > 15) {
    return {
      status: 400,
      body: { ok: false, code: 'VALIDATION_ERROR', message: 'Please enter a valid 10 to 15 digit phone number.' },
    }
  }
  if (college.length < 2 || college.length > 200) {
    return {
      status: 400,
      body: { ok: false, code: 'VALIDATION_ERROR', message: 'College or university name must be between 2 and 200 characters.' },
    }
  }
  if (message.length < 10 || message.length > 2000) {
    return {
      status: 400,
      body: { ok: false, code: 'VALIDATION_ERROR', message: 'Message must be between 10 and 2000 characters.' },
    }
  }
  if (!consent) {
    return {
      status: 400,
      body: { ok: false, code: 'VALIDATION_ERROR', message: 'Please accept the privacy notice before submitting.' },
    }
  }

  let resolvedCourseId = null
  let resolvedCourseName = ''

  if (courseIdInput) {
    const found = db
      .prepare("SELECT id, title FROM courses WHERE id = ? AND status = 'published'")
      .get(courseIdInput)
    if (!found) {
      return {
        status: 400,
        body: { ok: false, code: 'INVALID_COURSE', message: 'The selected course is currently unavailable.' },
      }
    }
    resolvedCourseId = found.id
    resolvedCourseName = found.title
  } else if (rawCourseName.toLowerCase() === 'general counselling / track guidance') {
    resolvedCourseName = 'General Counselling / Track Guidance'
  } else {
    const found = db
      .prepare("SELECT id, title FROM courses WHERE lower(title) = lower(?) AND status = 'published' LIMIT 1")
      .get(rawCourseName)
    if (!found) {
      return {
        status: 400,
        body: { ok: false, code: 'INVALID_COURSE', message: 'Please select a valid program or counselling option.' },
      }
    }
    resolvedCourseId = found.id
    resolvedCourseName = found.title
  }

  const nowIso = new Date().toISOString()
  const cutoff15m = new Date(Date.now() - 15 * 60 * 1000).toISOString()
  const cutoff10m = new Date(Date.now() - 10 * 60 * 1000).toISOString()
  const emailHash = crypto.createHash('sha256').update(email).digest('hex')
  const dedupeHash = crypto
    .createHash('sha256')
    .update(`${email}::${resolvedCourseName.toLowerCase()}`)
    .digest('hex')
  const ipHash = clientIp ? crypto.createHash('sha256').update(clientIp).digest('hex') : ''

  if (ipHash) {
    const ipHits = db
      .prepare("SELECT COUNT(*) AS cnt FROM enquiry_rate_limits WHERE scope = 'ip' AND subject_hash = ? AND created_at >= ?")
      .get(ipHash, cutoff15m)
    if ((ipHits?.cnt || 0) >= 5) {
      return {
        status: 429,
        body: { ok: false, code: 'RATE_LIMITED', message: 'Too many enquiry attempts from your network. Please try again in a few minutes.' },
      }
    }
  }

  const emailHits = db
    .prepare("SELECT COUNT(*) AS cnt FROM enquiry_rate_limits WHERE scope = 'email' AND subject_hash = ? AND created_at >= ?")
    .get(emailHash, cutoff15m)
  if ((emailHits?.cnt || 0) >= 5) {
    return {
      status: 429,
      body: { ok: false, code: 'RATE_LIMITED', message: 'Too many recent enquiries from this email address.' },
    }
  }

  const dupHits = db
    .prepare("SELECT COUNT(*) AS cnt FROM enquiry_rate_limits WHERE scope = 'email_course' AND subject_hash = ? AND created_at >= ?")
    .get(dedupeHash, cutoff10m)
  if ((dupHits?.cnt || 0) >= 1) {
    return {
      status: 429,
      body: {
        ok: false,
        code: 'DUPLICATE_SUBMISSION',
        message: 'You have already submitted an enquiry for this program recently. Our team will reach out to you soon.',
      },
    }
  }

  const id = crypto.randomUUID()
  db.prepare(`
    INSERT INTO enquiries (
      id, full_name, email, phone, college, course_id, course_name,
      message, consent_accepted, status, admin_notes, source_page, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 'New', '', ?, ?, ?)
  `).run(
    id,
    fullName,
    email,
    phone,
    college,
    resolvedCourseId,
    resolvedCourseName,
    message,
    sourcePage,
    nowIso,
    nowIso
  )

  const insertRate = db.prepare(
    'INSERT INTO enquiry_rate_limits (scope, subject_hash, created_at) VALUES (?, ?, ?)'
  )
  if (ipHash) insertRate.run('ip', ipHash, nowIso)
  insertRate.run('email', emailHash, nowIso)
  insertRate.run('email_course', dedupeHash, nowIso)

  return {
    status: 200,
    body: {
      ok: true,
      enquiry_id: id,
      course_name: resolvedCourseName,
      created_at: nowIso,
      message:
        'Your enquiry has been received. An academic advisor will review your selected program and get back to you soon.',
    },
  }
}

export function createLocalSupabaseServer() {
  return http.createServer(async (req, res) => {
    const respond = (statusCode, body, extraHeaders = {}) =>
      sendJson(req, res, statusCode, body, extraHeaders)

    try {
      if (req.method === 'OPTIONS') {
        return respond(204, null)
      }

      const url = new URL(req.url, `http://${HOST}:${PORT}`)
      const pathname = url.pathname

      if (pathname === '/health') {
        return respond(200, { ok: true, mode: 'local-sqlite' })
      }

      // ---------------- AUTH ENDPOINTS ----------------
      if (pathname === '/auth/v1/token' && req.method === 'POST') {
        const grantType = url.searchParams.get('grant_type')
        const body = await readJsonBody(req)

        if (grantType === 'password') {
          const email = String(body.email || '').trim().toLowerCase()
          const password = String(body.password || '')
          const user = db.prepare('SELECT * FROM auth_users WHERE email = ?').get(email)
          if (!user || !verifyPassword(password, user.password_hash)) {
            return respond(400, {
              error: 'invalid_grant',
              error_description: 'Invalid login credentials',
              msg: 'Invalid login credentials',
              message: 'Invalid login credentials',
            })
          }
          const { token, expiresAt } = signJwt({ sub: user.id, email: user.email, role: 'authenticated' })
          const refresh = signJwt({ sub: user.id, type: 'refresh' }, 86400 * 7)
          return respond(200, {
            access_token: token,
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: expiresAt,
            refresh_token: refresh.token,
            user: formatSupabaseUser(user),
          })
        }

        if (grantType === 'refresh_token') {
          const claims = verifyJwt(body.refresh_token)
          if (!claims?.sub) {
            return respond(400, { error: 'invalid_grant', message: 'Invalid refresh token' })
          }
          const user = db.prepare('SELECT * FROM auth_users WHERE id = ?').get(claims.sub)
          if (!user) return respond(400, { error: 'invalid_grant', message: 'User not found' })
          const { token, expiresAt } = signJwt({ sub: user.id, email: user.email, role: 'authenticated' })
          const refresh = signJwt({ sub: user.id, type: 'refresh' }, 86400 * 7)
          return respond(200, {
            access_token: token,
            token_type: 'bearer',
            expires_in: 3600,
            expires_at: expiresAt,
            refresh_token: refresh.token,
            user: formatSupabaseUser(user),
          })
        }
      }

      if (pathname === '/auth/v1/user') {
        const authCtx = getAuthContext(req)
        if (!authCtx.user) {
          return respond(401, { message: 'Invalid or expired session token.' })
        }
        if (req.method === 'GET') {
          return respond(200, formatSupabaseUser(authCtx.user))
        }
        if (req.method === 'PUT') {
          const body = await readJsonBody(req)
          if (body.password && String(body.password).length >= 6) {
            db.prepare('UPDATE auth_users SET password_hash = ? WHERE id = ?').run(
              hashPassword(String(body.password)),
              authCtx.user.id
            )
          }
          return respond(200, formatSupabaseUser(authCtx.user))
        }
      }

      if (pathname === '/auth/v1/logout' && req.method === 'POST') {
        return respond(204, null)
      }

      if (pathname === '/auth/v1/recover' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const email = String(body.email || '').trim().toLowerCase()
        const user = db.prepare('SELECT * FROM auth_users WHERE email = ?').get(email)
        if (user) {
          const { token } = signJwt({ sub: user.id, email: user.email, role: 'authenticated' }, 900)
          console.log(
            `[local-db] Local password recovery URL for ${email}: ` +
              `http://localhost:5176/admin/login?mode=recovery#access_token=${token}&type=recovery`
          )
        }
        return respond(200, {})
      }

      // ---------------- EDGE FUNCTION & RPC ----------------
      if (pathname === '/functions/v1/submit-enquiry' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const ip = req.socket.remoteAddress || '127.0.0.1'
        const result = handleSubmitEnquiryLogic(body, ip)
        return respond(result.status, result.body)
      }

      if (pathname === '/rest/v1/rpc/submit_enquiry' && req.method === 'POST') {
        const body = await readJsonBody(req)
        const ip = req.socket.remoteAddress || '127.0.0.1'
        const result = handleSubmitEnquiryLogic(
          {
            fullName: body.p_full_name,
            email: body.p_email,
            phone: body.p_phone,
            college: body.p_college,
            courseId: body.p_course_id,
            course: body.p_course_name,
            message: body.p_message,
            consent: body.p_consent,
            botcheck: body.p_botcheck,
            sourcePage: body.p_source_page,
          },
          ip
        )
        return respond(200, result.body)
      }

      // ---------------- STORAGE ENDPOINTS ----------------
      const publicStorageMatch = pathname.match(/^\/storage\/v1\/object\/public\/(course-images|event-images|placement-images)\/(.+)$/)
      if (publicStorageMatch && req.method === 'GET') {
        const bucket = publicStorageMatch[1]
        const bucketDir = BUCKET_DIRS[bucket]
        const relPath = decodeURIComponent(publicStorageMatch[2]).replace(/\.\./g, '')
        const absPath = path.join(bucketDir, relPath)
        if (!absPath.startsWith(bucketDir) || !fs.existsSync(absPath)) {
          return respond(404, { error: 'Not found' })
        }
        const ext = path.extname(absPath).toLowerCase()
        const mimeMap = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }
        res.writeHead(200, {
          ...getCorsHeaders(req),
          'Content-Type': mimeMap[ext] || 'application/octet-stream',
          'Cache-Control': 'public, max-age=3600',
        })
        return fs.createReadStream(absPath).pipe(res)
      }

      const uploadStorageMatch = pathname.match(/^\/storage\/v1\/object\/(course-images|event-images|placement-images)\/(.+)$/)
      if (uploadStorageMatch && (req.method === 'POST' || req.method === 'PUT')) {
        const authCtx = getAuthContext(req)
        if (!authCtx.isAdmin) {
          return respond(403, { error: 'Unauthorized', message: 'Admin privileges required.' })
        }
        const bucket = uploadStorageMatch[1]
        const bucketDir = BUCKET_DIRS[bucket]
        const relPath = decodeURIComponent(uploadStorageMatch[2]).replace(/\.\./g, '')
        const rawBuf = await readRawBody(req)
        const contentTypeHeader = req.headers['content-type'] || ''
        let fileBuffer = rawBuf
        let fileMime = contentTypeHeader.split(';')[0].trim()

        if (contentTypeHeader.includes('multipart/form-data')) {
          const fakeReq = new Request(`http://${HOST}:${PORT}${pathname}`, {
            method: req.method,
            headers: req.headers,
            body: rawBuf,
          })
          const formData = await fakeReq.formData()
          for (const [, val] of formData.entries()) {
            if (val && typeof val === 'object' && typeof val.arrayBuffer === 'function') {
              fileBuffer = Buffer.from(await val.arrayBuffer())
              fileMime = val.type || fileMime
              break
            }
          }
        }

        if (!ALLOWED_IMAGE_MIME.has(fileMime)) {
          return respond(400, { error: 'Invalid MIME type', message: 'Only JPEG, PNG, and WebP images are allowed.' })
        }
        if (fileBuffer.length > MAX_IMAGE_BYTES) {
          return respond(400, { error: 'Payload too large', message: 'Image exceeds 5 MB limit.' })
        }

        const absPath = path.join(bucketDir, relPath)
        if (!absPath.startsWith(bucketDir)) {
          return respond(400, { error: 'Invalid path' })
        }
        fs.mkdirSync(path.dirname(absPath), { recursive: true })
        fs.writeFileSync(absPath, fileBuffer)
        return respond(200, { Key: `${bucket}/${relPath}`, Id: crypto.randomUUID() })
      }

      const deleteStorageMatch = pathname.match(/^\/storage\/v1\/object\/(course-images|event-images|placement-images)$/)
      if (deleteStorageMatch && req.method === 'DELETE') {
        const authCtx = getAuthContext(req)
        if (!authCtx.isAdmin) {
          return respond(403, { error: 'Unauthorized', message: 'Admin privileges required.' })
        }
        const bucketDir = BUCKET_DIRS[deleteStorageMatch[1]]
        const body = await readJsonBody(req)
        const prefixes = Array.isArray(body.prefixes) ? body.prefixes : []
        const removed = []
        for (const p of prefixes) {
          const clean = String(p || '').replace(/^\/+/, '').replace(/\.\./g, '')
          const absPath = path.join(bucketDir, clean)
          if (absPath.startsWith(bucketDir) && fs.existsSync(absPath)) {
            fs.unlinkSync(absPath)
            removed.push({ name: clean })
          }
        }
        return respond(200, removed)
      }

      // ---------------- REST /v1 TABLE ENDPOINTS ----------------
      if (pathname.startsWith('/rest/v1/')) {
        const table = pathname.slice('/rest/v1/'.length).replace(/\/+$/, '')
        const allowedTables = new Set([
          'courses',
          'course_modules',
          'enquiries',
          'admin_profiles',
          'events',
          'event_gallery',
          'event_results',
          'event_outcomes',
          'placements',
        ])
        if (!allowedTables.has(table)) {
          return respond(404, { message: `Table ${table} not found.` })
        }

        const authCtx = getAuthContext(req)
        const acceptHeader = req.headers.accept || ''
        const preferHeader = req.headers.prefer || ''
        const wantsSingleObject = acceptHeader.includes('application/vnd.pgrst.object+json')
        const wantsExactCount = preferHeader.includes('count=exact')

        if (req.method === 'GET' || req.method === 'HEAD') {
          const filter = buildSqlFilterClause(table, url, authCtx)
          if (filter.forbidden) {
            return respond(403, {
              code: '42501',
              message: 'permission denied for table enquiries',
            })
          }

          const orderSql = buildOrderSql(url.searchParams.get('order'))
          const allRows = db
            .prepare(`SELECT * FROM ${table} ${filter.whereSql} ${orderSql}`)
            .all(...filter.params)

          const totalCount = allRows.length
          let start = 0
          let end = totalCount - 1
          const rangeHeader = req.headers.range
          const limitParam = url.searchParams.get('limit')

          if (rangeHeader && /^\d+-\d+$/.test(rangeHeader)) {
            const [rStart, rEnd] = rangeHeader.split('-').map(Number)
            start = rStart
            end = rEnd
          } else if (limitParam && /^\d+$/.test(limitParam)) {
            end = start + Number(limitParam) - 1
          }

          const sliced = allRows.slice(start, end + 1)
          const selectParam = url.searchParams.get('select') || '*'
          const includeModules = table === 'courses' && selectParam.includes('course_modules')

          const hydrated = sliced.map((row) => {
            if (table === 'courses') return hydrateCourseRow(row, includeModules)
            if (table === 'course_modules') return hydrateModuleRow(row)
            if (table === 'events') return hydrateEventRow(row, selectParam, authCtx.isAdmin)
            if (table === 'event_gallery') return hydrateGalleryRow(row)
            if (table === 'event_results') return hydrateResultRow(row)
            if (table === 'event_outcomes') return hydrateOutcomeRow(row)
            if (table === 'admin_profiles') return { ...row, is_active: Boolean(row.is_active) }
            if (table === 'enquiries') return { ...row, consent_accepted: Boolean(row.consent_accepted) }
            return row
          })

          const extraHeaders = {}
          if (wantsExactCount) {
            extraHeaders['Content-Range'] =
              totalCount === 0
                ? '*/0'
                : `${start}-${Math.min(end, totalCount - 1)}/${totalCount}`
          }

          if (req.method === 'HEAD') {
            return respond(200, null, extraHeaders)
          }

          if (wantsSingleObject) {
            if (hydrated.length !== 1) {
              return respond(406, {
                code: 'PGRST116',
                details: `The result contains ${hydrated.length} rows`,
                hint: null,
                message: 'JSON object requested, multiple (or no) rows returned',
              })
            }
            return respond(200, hydrated[0], extraHeaders)
          }

          return respond(200, hydrated, extraHeaders)
        }

        if (req.method === 'POST') {
          const writableTables = new Set([
            'courses',
            'course_modules',
            'events',
            'event_gallery',
            'event_results',
            'event_outcomes',
            'placements',
          ])
          if (!authCtx.isAdmin || !writableTables.has(table)) {
            return respond(403, { code: '42501', message: 'Administrator privileges required.' })
          }

          const body = await readJsonBody(req)
          const nowIso = new Date().toISOString()

          if (table === 'courses') {
            const id = crypto.randomUUID()
            try {
              db.prepare(`
                INSERT INTO courses (
                  id, title, slug, short_description, full_description, category,
                  duration, eligibility, skill_level, course_image, technologies,
                  learning_outcomes, featured, status, display_order, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
                id,
                String(body.title || '').trim(),
                String(body.slug || '').trim().toLowerCase(),
                String(body.short_description || '').trim(),
                String(body.full_description || '').trim(),
                String(body.category || '').trim(),
                body.duration ?? null,
                String(body.eligibility || ''),
                String(body.skill_level || 'Beginner to Intermediate'),
                body.course_image ?? null,
                JSON.stringify(body.technologies || []),
                JSON.stringify(body.learning_outcomes || { objectives: [], skills: [] }),
                body.featured ? 1 : 0,
                body.status === 'published' ? 'published' : 'draft',
                Number(body.display_order || 0),
                nowIso,
                nowIso
              )
            } catch (err) {
              if (String(err.message).includes('UNIQUE constraint failed: courses.slug')) {
                return respond(409, {
                  code: '23505',
                  message: 'duplicate key value violates unique constraint "courses_slug_key"',
                })
              }
              return respond(400, { message: err.message })
            }
            const created = hydrateCourseRow(
              db.prepare('SELECT * FROM courses WHERE id = ?').get(id),
              false
            )
            return respond(201, wantsSingleObject ? created : [created])
          }

          if (table === 'course_modules') {
            const id = crypto.randomUUID()
            db.prepare(`
              INSERT INTO course_modules (
                id, course_id, module_title, module_description, lecture_topics, projects, display_order, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              id,
              body.course_id,
              String(body.module_title || '').trim(),
              String(body.module_description || ''),
              JSON.stringify(body.lecture_topics || []),
              JSON.stringify(body.projects || { assignment: '', items: [] }),
              Number(body.display_order || 1),
              nowIso
            )
            const created = hydrateModuleRow(
              db.prepare('SELECT * FROM course_modules WHERE id = ?').get(id)
            )
            return respond(201, wantsSingleObject ? created : [created])
          }

          if (table === 'events') {
            const constraintErr = validateLocalEventConstraints(body)
            if (constraintErr) {
              return respond(400, constraintErr)
            }
            const id = crypto.randomUUID()
            const actorId = authCtx.user?.id || body.created_by || null
            try {
              db.prepare(`
                INSERT INTO events (
                  id, title, slug, short_description, description, category, banner_url,
                  start_date, end_date, start_time, end_time, registration_deadline,
                  venue, online_details, event_mode, eligibility, team_size, technologies,
                  registration_url, organiser, contact_information, rules, schedule, faqs,
                  is_featured, status, created_by, updated_by, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
              `).run(
                id,
                String(body.title || '').trim(),
                String(body.slug || '').trim().toLowerCase(),
                String(body.short_description || '').trim(),
                String(body.description || '').trim(),
                String(body.category || '').trim(),
                body.banner_url ?? null,
                body.start_date ? String(body.start_date).trim() : null,
                body.end_date ? String(body.end_date).trim() : null,
                body.start_time ?? null,
                body.end_time ?? null,
                body.registration_deadline ?? null,
                String(body.venue || ''),
                String(body.online_details || ''),
                String(body.event_mode || 'Online'),
                String(body.eligibility || ''),
                String(body.team_size || ''),
                JSON.stringify(body.technologies || []),
                body.registration_url ?? null,
                String(body.organiser || ''),
                String(body.contact_information || ''),
                String(body.rules || ''),
                JSON.stringify(body.schedule || []),
                JSON.stringify(body.faqs || []),
                body.is_featured ? 1 : 0,
                String(body.status || 'Draft'),
                actorId,
                actorId,
                nowIso,
                nowIso
              )
            } catch (err) {
              if (String(err.message).includes('UNIQUE constraint failed: events.slug')) {
                return respond(409, {
                  code: '23505',
                  message: 'duplicate key value violates unique constraint "events_slug_key"',
                })
              }
              return respond(400, { message: err.message })
            }
            const created = hydrateEventRow(
              db.prepare('SELECT * FROM events WHERE id = ?').get(id),
              '*',
              true
            )
            return respond(201, wantsSingleObject ? created : [created])
          }

          if (table === 'event_gallery') {
            const id = crypto.randomUUID()
            db.prepare(`
              INSERT INTO event_gallery (id, event_id, image_url, caption, display_order, is_published, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(
              id,
              body.event_id,
              String(body.image_url || '').trim(),
              String(body.caption || ''),
              Number(body.display_order || 1),
              body.is_published ? 1 : 0,
              nowIso
            )
            const created = hydrateGalleryRow(
              db.prepare('SELECT * FROM event_gallery WHERE id = ?').get(id)
            )
            return respond(201, wantsSingleObject ? created : [created])
          }

          if (table === 'event_results') {
            const id = crypto.randomUUID()
            db.prepare(`
              INSERT INTO event_results (id, event_id, winner_name, position, description, display_order, is_published, created_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `).run(
              id,
              body.event_id,
              String(body.winner_name || '').trim(),
              String(body.position || '').trim(),
              String(body.description || ''),
              Number(body.display_order || 1),
              body.is_published ? 1 : 0,
              nowIso
            )
            const created = hydrateResultRow(
              db.prepare('SELECT * FROM event_results WHERE id = ?').get(id)
            )
            return respond(201, wantsSingleObject ? created : [created])
          }

          if (table === 'event_outcomes') {
            db.prepare(`
              INSERT INTO event_outcomes (event_id, highlights, results_summary, resource_links, is_published, updated_at)
              VALUES (?, ?, ?, ?, ?, ?)
              ON CONFLICT(event_id) DO UPDATE SET
                highlights = excluded.highlights,
                results_summary = excluded.results_summary,
                resource_links = excluded.resource_links,
                is_published = excluded.is_published,
                updated_at = excluded.updated_at
            `).run(
              body.event_id,
              JSON.stringify(body.highlights || []),
              String(body.results_summary || ''),
              JSON.stringify(body.resource_links || []),
              body.is_published ? 1 : 0,
              nowIso
            )
            const saved = hydrateOutcomeRow(
              db.prepare('SELECT * FROM event_outcomes WHERE event_id = ?').get(body.event_id)
            )
            return respond(201, wantsSingleObject ? saved : [saved])
          }

          if (table === 'placements') {
            const name = String(body.name || '').trim()
            const description = String(body.description || '').trim()
            const status = body.status === 'published' ? 'published' : 'draft'
            if (name.length < 2 || name.length > 140) {
              return respond(400, { message: 'Student name must be between 2 and 140 characters.' })
            }
            if (description.length < 5 || description.length > 1500) {
              return respond(400, { message: 'Description must be between 5 and 1500 characters.' })
            }
            const id = crypto.randomUUID()
            db.prepare(`
              INSERT INTO placements (id, name, description, photo_url, status, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?)
            `).run(id, name, description, body.photo_url ?? null, status, nowIso, nowIso)
            const created = db.prepare('SELECT * FROM placements WHERE id = ?').get(id)
            return respond(201, wantsSingleObject ? created : [created])
          }
        }

        if (req.method === 'PATCH') {
          const updatableTables = new Set([
            'courses',
            'course_modules',
            'enquiries',
            'events',
            'event_gallery',
            'event_results',
            'event_outcomes',
            'placements',
          ])
          if (!authCtx.isAdmin || !updatableTables.has(table)) {
            return respond(403, { code: '42501', message: 'Administrator privileges required.' })
          }

          const filter = buildSqlFilterClause(table, url, authCtx)
          const existing = db
            .prepare(`SELECT * FROM ${table} ${filter.whereSql}`)
            .all(...filter.params)
          if (existing.length === 0) {
            return respond(404, { message: 'No matching rows updated.' })
          }

          const body = await readJsonBody(req)
          const nowIso = new Date().toISOString()

          const updatedRows = []
          for (const row of existing) {
            if (table === 'courses') {
              try {
                db.prepare(`
                  UPDATE courses SET
                    title = COALESCE(?, title),
                    slug = COALESCE(?, slug),
                    short_description = COALESCE(?, short_description),
                    full_description = COALESCE(?, full_description),
                    category = COALESCE(?, category),
                    duration = ?,
                    eligibility = COALESCE(?, eligibility),
                    skill_level = COALESCE(?, skill_level),
                    course_image = ?,
                    technologies = COALESCE(?, technologies),
                    learning_outcomes = COALESCE(?, learning_outcomes),
                    featured = COALESCE(?, featured),
                    status = COALESCE(?, status),
                    display_order = COALESCE(?, display_order),
                    updated_at = ?
                  WHERE id = ?
                `).run(
                  body.title !== undefined ? String(body.title).trim() : null,
                  body.slug !== undefined ? String(body.slug).trim().toLowerCase() : null,
                  body.short_description !== undefined ? String(body.short_description).trim() : null,
                  body.full_description !== undefined ? String(body.full_description).trim() : null,
                  body.category !== undefined ? String(body.category).trim() : null,
                  body.duration !== undefined ? body.duration : row.duration,
                  body.eligibility !== undefined ? String(body.eligibility) : null,
                  body.skill_level !== undefined ? String(body.skill_level) : null,
                  body.course_image !== undefined ? body.course_image : row.course_image,
                  body.technologies !== undefined ? JSON.stringify(body.technologies) : null,
                  body.learning_outcomes !== undefined
                    ? JSON.stringify(body.learning_outcomes)
                    : null,
                  body.featured !== undefined ? (body.featured ? 1 : 0) : null,
                  body.status !== undefined ? body.status : null,
                  body.display_order !== undefined ? Number(body.display_order) : null,
                  nowIso,
                  row.id
                )
              } catch (err) {
                if (String(err.message).includes('UNIQUE constraint failed: courses.slug')) {
                  return respond(409, {
                    code: '23505',
                    message: 'duplicate key value violates unique constraint "courses_slug_key"',
                  })
                }
                return respond(400, { message: err.message })
              }
              const selectParam = url.searchParams.get('select') || ''
              updatedRows.push(
                hydrateCourseRow(
                  db.prepare('SELECT * FROM courses WHERE id = ?').get(row.id),
                  selectParam.includes('course_modules')
                )
              )
            } else if (table === 'course_modules') {
              db.prepare(`
                UPDATE course_modules SET
                  module_title = COALESCE(?, module_title),
                  module_description = COALESCE(?, module_description),
                  lecture_topics = COALESCE(?, lecture_topics),
                  projects = COALESCE(?, projects),
                  display_order = COALESCE(?, display_order)
                WHERE id = ?
              `).run(
                body.module_title !== undefined ? String(body.module_title).trim() : null,
                body.module_description !== undefined ? String(body.module_description) : null,
                body.lecture_topics !== undefined ? JSON.stringify(body.lecture_topics) : null,
                body.projects !== undefined ? JSON.stringify(body.projects) : null,
                body.display_order !== undefined ? Number(body.display_order) : null,
                row.id
              )
              updatedRows.push(
                hydrateModuleRow(db.prepare('SELECT * FROM course_modules WHERE id = ?').get(row.id))
              )
            } else if (table === 'enquiries') {
              // Enforce column-scoped update: only status and admin_notes can change
              db.prepare(
                'UPDATE enquiries SET status = COALESCE(?, status), admin_notes = COALESCE(?, admin_notes), updated_at = ? WHERE id = ?'
              ).run(
                body.status !== undefined ? body.status : null,
                body.admin_notes !== undefined ? String(body.admin_notes).slice(0, 4000) : null,
                nowIso,
                row.id
              )
              const fresh = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(row.id)
              updatedRows.push({ ...fresh, consent_accepted: Boolean(fresh.consent_accepted) })
            } else if (table === 'events') {
              const mergedCandidate = {
                title: body.title !== undefined ? body.title : row.title,
                slug: body.slug !== undefined ? body.slug : row.slug,
                short_description:
                  body.short_description !== undefined
                    ? body.short_description
                    : row.short_description,
                description: body.description !== undefined ? body.description : row.description,
                category: body.category !== undefined ? body.category : row.category,
                start_date: body.start_date !== undefined ? body.start_date : row.start_date,
                end_date: body.end_date !== undefined ? body.end_date : row.end_date,
                registration_url:
                  body.registration_url !== undefined
                    ? body.registration_url
                    : row.registration_url,
                status: body.status !== undefined ? body.status : row.status,
              }
              const constraintErr = validateLocalEventConstraints(mergedCandidate)
              if (constraintErr) {
                return respond(400, constraintErr)
              }
              const actorId = authCtx.user?.id || row.updated_by || null
              try {
                db.prepare(`
                  UPDATE events SET
                    title = COALESCE(?, title),
                    slug = COALESCE(?, slug),
                    short_description = COALESCE(?, short_description),
                    description = COALESCE(?, description),
                    category = COALESCE(?, category),
                    banner_url = ?,
                    start_date = ?,
                    end_date = ?,
                    start_time = ?,
                    end_time = ?,
                    registration_deadline = ?,
                    venue = COALESCE(?, venue),
                    online_details = COALESCE(?, online_details),
                    event_mode = COALESCE(?, event_mode),
                    eligibility = COALESCE(?, eligibility),
                    team_size = COALESCE(?, team_size),
                    technologies = COALESCE(?, technologies),
                    registration_url = ?,
                    organiser = COALESCE(?, organiser),
                    contact_information = COALESCE(?, contact_information),
                    rules = COALESCE(?, rules),
                    schedule = COALESCE(?, schedule),
                    faqs = COALESCE(?, faqs),
                    is_featured = COALESCE(?, is_featured),
                    status = COALESCE(?, status),
                    updated_by = ?,
                    updated_at = ?
                  WHERE id = ?
                `).run(
                  body.title !== undefined ? String(body.title).trim() : null,
                  body.slug !== undefined ? String(body.slug).trim().toLowerCase() : null,
                  body.short_description !== undefined ? String(body.short_description).trim() : null,
                  body.description !== undefined ? String(body.description).trim() : null,
                  body.category !== undefined ? String(body.category).trim() : null,
                  body.banner_url !== undefined ? body.banner_url : row.banner_url,
                  body.start_date !== undefined
                    ? body.start_date
                      ? String(body.start_date).trim()
                      : null
                    : row.start_date,
                  body.end_date !== undefined
                    ? body.end_date
                      ? String(body.end_date).trim()
                      : null
                    : row.end_date,
                  body.start_time !== undefined ? body.start_time : row.start_time,
                  body.end_time !== undefined ? body.end_time : row.end_time,
                  body.registration_deadline !== undefined
                    ? body.registration_deadline
                    : row.registration_deadline,
                  body.venue !== undefined ? String(body.venue) : null,
                  body.online_details !== undefined ? String(body.online_details) : null,
                  body.event_mode !== undefined ? String(body.event_mode) : null,
                  body.eligibility !== undefined ? String(body.eligibility) : null,
                  body.team_size !== undefined ? String(body.team_size) : null,
                  body.technologies !== undefined ? JSON.stringify(body.technologies) : null,
                  body.registration_url !== undefined ? body.registration_url : row.registration_url,
                  body.organiser !== undefined ? String(body.organiser) : null,
                  body.contact_information !== undefined ? String(body.contact_information) : null,
                  body.rules !== undefined ? String(body.rules) : null,
                  body.schedule !== undefined ? JSON.stringify(body.schedule) : null,
                  body.faqs !== undefined ? JSON.stringify(body.faqs) : null,
                  body.is_featured !== undefined ? (body.is_featured ? 1 : 0) : null,
                  body.status !== undefined ? body.status : null,
                  actorId,
                  nowIso,
                  row.id
                )
              } catch (err) {
                if (String(err.message).includes('UNIQUE constraint failed: events.slug')) {
                  return respond(409, {
                    code: '23505',
                    message: 'duplicate key value violates unique constraint "events_slug_key"',
                  })
                }
                return respond(400, { message: err.message })
              }
              const selectParam = url.searchParams.get('select') || '*'
              updatedRows.push(
                hydrateEventRow(
                  db.prepare('SELECT * FROM events WHERE id = ?').get(row.id),
                  selectParam,
                  true
                )
              )
            } else if (table === 'event_gallery') {
              db.prepare(`
                UPDATE event_gallery SET
                  image_url = COALESCE(?, image_url),
                  caption = COALESCE(?, caption),
                  display_order = COALESCE(?, display_order),
                  is_published = COALESCE(?, is_published)
                WHERE id = ?
              `).run(
                body.image_url !== undefined ? String(body.image_url).trim() : null,
                body.caption !== undefined ? String(body.caption) : null,
                body.display_order !== undefined ? Number(body.display_order) : null,
                body.is_published !== undefined ? (body.is_published ? 1 : 0) : null,
                row.id
              )
              updatedRows.push(
                hydrateGalleryRow(db.prepare('SELECT * FROM event_gallery WHERE id = ?').get(row.id))
              )
            } else if (table === 'event_results') {
              db.prepare(`
                UPDATE event_results SET
                  winner_name = COALESCE(?, winner_name),
                  position = COALESCE(?, position),
                  description = COALESCE(?, description),
                  display_order = COALESCE(?, display_order),
                  is_published = COALESCE(?, is_published)
                WHERE id = ?
              `).run(
                body.winner_name !== undefined ? String(body.winner_name).trim() : null,
                body.position !== undefined ? String(body.position).trim() : null,
                body.description !== undefined ? String(body.description) : null,
                body.display_order !== undefined ? Number(body.display_order) : null,
                body.is_published !== undefined ? (body.is_published ? 1 : 0) : null,
                row.id
              )
              updatedRows.push(
                hydrateResultRow(db.prepare('SELECT * FROM event_results WHERE id = ?').get(row.id))
              )
            } else if (table === 'event_outcomes') {
              db.prepare(`
                UPDATE event_outcomes SET
                  highlights = COALESCE(?, highlights),
                  results_summary = COALESCE(?, results_summary),
                  resource_links = COALESCE(?, resource_links),
                  is_published = COALESCE(?, is_published),
                  updated_at = ?
                WHERE event_id = ?
              `).run(
                body.highlights !== undefined ? JSON.stringify(body.highlights) : null,
                body.results_summary !== undefined ? String(body.results_summary) : null,
                body.resource_links !== undefined ? JSON.stringify(body.resource_links) : null,
                body.is_published !== undefined ? (body.is_published ? 1 : 0) : null,
                nowIso,
                row.event_id
              )
              updatedRows.push(
                hydrateOutcomeRow(
                  db.prepare('SELECT * FROM event_outcomes WHERE event_id = ?').get(row.event_id)
                )
              )
            } else if (table === 'placements') {
              const nextName = body.name !== undefined ? String(body.name).trim() : row.name
              const nextDesc = body.description !== undefined ? String(body.description).trim() : row.description
              if (nextName.length < 2 || nextName.length > 140) {
                return respond(400, { message: 'Student name must be between 2 and 140 characters.' })
              }
              if (nextDesc.length < 5 || nextDesc.length > 1500) {
                return respond(400, { message: 'Description must be between 5 and 1500 characters.' })
              }
              db.prepare(`
                UPDATE placements SET
                  name = ?,
                  description = ?,
                  photo_url = ?,
                  status = COALESCE(?, status),
                  updated_at = ?
                WHERE id = ?
              `).run(
                nextName,
                nextDesc,
                body.photo_url !== undefined ? body.photo_url : row.photo_url,
                body.status !== undefined ? (body.status === 'published' ? 'published' : 'draft') : null,
                nowIso,
                row.id
              )
              updatedRows.push(db.prepare('SELECT * FROM placements WHERE id = ?').get(row.id))
            }
          }

          return respond(200, wantsSingleObject ? updatedRows[0] : updatedRows)
        }

        if (req.method === 'DELETE') {
          const deletableTables = new Set([
            'courses',
            'course_modules',
            'enquiries',
            'events',
            'event_gallery',
            'event_results',
            'event_outcomes',
            'placements',
          ])
          if (!authCtx.isAdmin || !deletableTables.has(table)) {
            return respond(403, { code: '42501', message: 'Administrator privileges required.' })
          }
          const filter = buildSqlFilterClause(table, url, authCtx)
          db.prepare(`DELETE FROM ${table} ${filter.whereSql}`).run(...filter.params)
          return respond(204, null)
        }
      }

      return respond(404, { message: `Unhandled endpoint: ${pathname}` })
    } catch (err) {
      console.error('[local-db] Server error:', err)
      return respond(500, { message: err.message || 'Internal local server error' })
    }
  })
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (isDirectRun) {
  const server = createLocalSupabaseServer()
  server.listen(PORT, HOST, () => {
    const courseCount = db.prepare('SELECT COUNT(*) AS cnt FROM courses').get()?.cnt || 0
    console.log(`[local-db] SQLite database ready at ${DB_PATH} (${courseCount} courses seeded)`)
    console.log(`[local-db] Listening on http://${HOST}:${PORT}`)
    console.log(`[local-db] Test Admin Login:     ${LOCAL_ADMIN_EMAIL} / ${LOCAL_ADMIN_PASSWORD}`)
    console.log(`[local-db] Test Non-Admin Login: ${LOCAL_USER_EMAIL} / ${LOCAL_USER_PASSWORD}`)
  })
}
