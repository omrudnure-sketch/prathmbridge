import fs from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT_DIR = process.cwd()
const DIST_DIR = path.join(ROOT_DIR, 'dist')
const SSR_DIR = path.join(ROOT_DIR, 'dist-ssr')

function escapeHtmlAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function escapeHtmlText(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function readEnvValue(varName) {
  if (process.env[varName]) {
    return process.env[varName].trim()
  }

  const envFiles = ['.env.production.local', '.env.production', '.env.local', '.env']
  for (const filename of envFiles) {
    const fullPath = path.join(ROOT_DIR, filename)
    if (!fs.existsSync(fullPath)) continue
    const content = fs.readFileSync(fullPath, 'utf8')
    const match = content.match(new RegExp(`^${varName}=(.*)$`, 'm'))
    if (match && match[1]) {
      return match[1].trim().replace(/^["']|["']$/g, '')
    }
  }
  return ''
}

function readConfiguredSiteUrl() {
  const raw = readEnvValue('VITE_SITE_URL')
  if (!raw || raw.includes('yourdomain.com') || raw.includes('YOUR_PRODUCTION_DOMAIN')) {
    return ''
  }
  const withScheme = /^https?:\/\//i.test(raw)
    ? raw
    : `${/^(localhost|127\.0\.0\.1)/i.test(raw) ? 'http' : 'https'}://${raw}`
  try {
    const parsed = new URL(withScheme)
    return `${parsed.protocol}//${parsed.host}`.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

function buildSupabaseHeaders(publishableKey) {
  const headers = {
    apikey: publishableKey,
    Accept: 'application/json',
  }
  if (typeof publishableKey === 'string' && publishableKey.split('.').length === 3) {
    headers.Authorization = `Bearer ${publishableKey}`
  }
  return headers
}

async function fetchPublishedCoursesForBuild() {
  const supabaseUrl = readEnvValue('VITE_SUPABASE_URL').replace(/\/+$/, '')
  const publishableKey = readEnvValue('VITE_SUPABASE_PUBLISHABLE_KEY')

  if (!supabaseUrl || !publishableKey) {
    return null
  }

  try {
    const endpoint =
      `${supabaseUrl}/rest/v1/courses` +
      `?select=*,course_modules(*)` +
      `&status=eq.published` +
      `&order=display_order.asc,created_at.asc`

    const res = await fetch(endpoint, {
      headers: buildSupabaseHeaders(publishableKey),
    })

    if (!res.ok) {
      console.warn(`[prerender] Supabase courses fetch skipped (HTTP ${res.status}).`)
      return null
    }

    const rows = await res.json()
    return Array.isArray(rows) ? rows : null
  } catch (err) {
    console.warn(`[prerender] Supabase courses fetch failed: ${err.message}`)
    return null
  }
}

async function fetchPublishedEventsForBuild() {
  const supabaseUrl = readEnvValue('VITE_SUPABASE_URL').replace(/\/+$/, '')
  const publishableKey = readEnvValue('VITE_SUPABASE_PUBLISHABLE_KEY')

  if (!supabaseUrl || !publishableKey) {
    return null
  }

  try {
    const endpoint =
      `${supabaseUrl}/rest/v1/events` +
      `?select=*,event_gallery(*),event_results(*),event_outcomes(*)` +
      `&status=neq.Draft` +
      `&order=start_date.asc,created_at.desc`

    const res = await fetch(endpoint, {
      headers: buildSupabaseHeaders(publishableKey),
    })

    if (!res.ok) {
      console.warn(`[prerender] Supabase events fetch skipped (HTTP ${res.status}).`)
      return null
    }

    const rows = await res.json()
    return Array.isArray(rows) ? rows : null
  } catch (err) {
    console.warn(`[prerender] Supabase events fetch failed: ${err.message}`)
    return null
  }
}

function replaceMetaByAttr(html, attrName, attrValue, content) {
  const regex = new RegExp(
    `<meta\\s+${attrName}=["']${attrValue}["'][^>]*content=["'][^"']*["'][^>]*\\/?>|<meta[^>]*content=["'][^"']*["'][^>]*${attrName}=["']${attrValue}["'][^>]*\\/?>`,
    'is'
  )
  const tag = `<meta ${attrName}="${attrValue}" content="${escapeHtmlAttr(content)}" />`
  if (regex.test(html)) {
    return html.replace(regex, tag)
  }
  return html.replace('</head>', `  ${tag}\n  </head>`)
}

function buildRouteScopedCoursesPayload(routePath, initialCourses) {
  if (!Array.isArray(initialCourses)) return null

  const cleanRoute = routePath === '/' ? '/' : routePath.replace(/\/+$/, '')
  const needCoursesList =
    cleanRoute === '/' ||
    cleanRoute === '/courses' ||
    cleanRoute === '/apply' ||
    cleanRoute === '/contact' ||
    cleanRoute === '/placements' ||
    cleanRoute.startsWith('/courses/')

  if (!needCoursesList) return null

  const activeCourseSlug = cleanRoute.startsWith('/courses/')
    ? cleanRoute.slice('/courses/'.length).toLowerCase()
    : null

  return initialCourses.map((course) => {
    if (activeCourseSlug && course.slug?.toLowerCase() === activeCourseSlug) {
      return course
    }
    return {
      ...course,
      course_modules: [],
    }
  })
}

function buildRouteScopedEventsPayload(routePath, initialEvents) {
  if (!Array.isArray(initialEvents)) return null

  const cleanRoute = routePath === '/' ? '/' : routePath.replace(/\/+$/, '')
  if (cleanRoute === '/events') {
    return initialEvents
  }
  if (cleanRoute.startsWith('/events/')) {
    const activeSlug = cleanRoute.slice('/events/'.length).toLowerCase()
    const match = initialEvents.find((ev) => ev?.slug?.toLowerCase() === activeSlug)
    return match ? [match] : []
  }
  return null
}

function injectRouteMeta(templateHtml, seo, routePath, initialCourses = null, initialEvents = null) {
  let out = templateHtml

  if (seo.title) {
    out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtmlText(seo.title)}</title>`)
  }
  if (seo.description) {
    out = replaceMetaByAttr(out, 'name', 'description', seo.description)
    out = replaceMetaByAttr(out, 'property', 'og:description', seo.description)
    out = replaceMetaByAttr(out, 'name', 'twitter:description', seo.description)
  }
  if (seo.robots) {
    out = replaceMetaByAttr(out, 'name', 'robots', seo.robots)
  }
  if (seo.title) {
    out = replaceMetaByAttr(out, 'property', 'og:title', seo.title)
    out = replaceMetaByAttr(out, 'name', 'twitter:title', seo.title)
  }
  if (seo.ogType) {
    out = replaceMetaByAttr(out, 'property', 'og:type', seo.ogType)
  }
  if (seo.ogImage) {
    out = replaceMetaByAttr(out, 'property', 'og:image', seo.ogImage)
    out = replaceMetaByAttr(out, 'name', 'twitter:image', seo.ogImage)
  }

  const headExtras = []
  if (seo.canonicalUrl) {
    headExtras.push(`<link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />`)
  }
  if (seo.ogUrl) {
    headExtras.push(`<meta property="og:url" content="${escapeHtmlAttr(seo.ogUrl)}" />`)
  }
  const googleVerification = readEnvValue('VITE_GOOGLE_SITE_VERIFICATION')
  if (googleVerification) {
    headExtras.push(
      `<meta name="google-site-verification" content="${escapeHtmlAttr(googleVerification)}" />`
    )
  }
  if (Array.isArray(seo.schemas)) {
    for (const schemaObj of seo.schemas) {
      const safeJson = JSON.stringify(schemaObj).replace(/</g, '\\u003c')
      headExtras.push(`<script type="application/ld+json" data-pb-schema="true">${safeJson}</script>`)
    }
  }

  const scopedCourses = buildRouteScopedCoursesPayload(routePath, initialCourses)
  const scopedEvents = buildRouteScopedEventsPayload(routePath, initialEvents)
  const ssrStatePayload = JSON.stringify({
    ssrPath: routePath,
    courses: scopedCourses,
    events: scopedEvents,
  }).replace(/</g, '\\u003c')
  headExtras.push(`<script id="__PB_SSR_STATE__" type="application/json">${ssrStatePayload}</script>`)

  out = out.replace('<!--ssr-head-->', headExtras.join('\n    '))
  return out
}

function buildSitemapXml(routes, siteUrl) {
  const origin = siteUrl || 'https://YOUR_PRODUCTION_DOMAIN.example'
  const notice = siteUrl
    ? ''
    : '  <!-- PENDING CLIENT DOMAIN: Set VITE_SITE_URL in .env and rebuild before Search Console submission -->\n'

  const entries = routes
    .map((route) => {
      const loc = `${origin}${route.path === '/' ? '/' : route.path}`
      return [
        '  <url>',
        `    <loc>${escapeHtmlText(loc)}</loc>`,
        ...(route.lastmod ? [`    <lastmod>${escapeHtmlText(route.lastmod)}</lastmod>`] : []),
        '  </url>',
      ].join('\n')
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${notice}${entries}\n</urlset>\n`
}

function buildRobotsTxt(siteUrl) {
  const lines = [
    '# Standard search crawlers allowed across all public HTML and media assets',
    'User-agent: Googlebot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: Bingbot',
    'Allow: /',
    'Disallow: /admin',
    '',
    '# AI Search & Citation Assistants (allowed so students find verified curriculum information)',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    'Disallow: /admin',
    '',
    '# Bulk AI Model-Training Scrapers (restricted to protect original course material)',
    'User-agent: GPTBot',
    'Disallow: /',
    '',
    'User-agent: ClaudeBot',
    'Disallow: /',
    '',
    'User-agent: Google-Extended',
    'Disallow: /',
    '',
    'User-agent: CCBot',
    'Disallow: /',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /assets/*.map',
    '',
  ]

  if (siteUrl) {
    lines.push(`Sitemap: ${siteUrl}/sitemap.xml`)
  } else {
    lines.push('# Pending client domain: set VITE_SITE_URL and rebuild to emit absolute Sitemap URL')
  }

  return `${lines.join('\n')}\n`
}

async function main() {
  const siteUrl = readConfiguredSiteUrl()
  const templatePath = path.join(DIST_DIR, 'index.html')
  if (!fs.existsSync(templatePath)) {
    throw new Error('dist/index.html not found. Run vite build first.')
  }

  const templateHtml = fs.readFileSync(templatePath, 'utf8')
  const serverEntryUrl = pathToFileURL(path.join(SSR_DIR, 'entry-server.js')).href
  const { renderRoute, getPrerenderRoutes, getAllIndexableRoutes } = await import(serverEntryUrl)

  const initialCourses = await fetchPublishedCoursesForBuild()
  const initialEvents = await fetchPublishedEventsForBuild()
  const indexableRoutes = getAllIndexableRoutes(initialCourses || [], initialEvents || [])
  const routesToRender = getPrerenderRoutes(initialCourses || [], initialEvents || [])
  let renderedCount = 0

  for (const routePath of routesToRender) {
    const { html: appHtml, seo } = renderRoute(routePath, {
      siteUrl,
      initialCourses,
      initialEvents,
    })
    if (!seo) {
      throw new Error(`Missing SEO metadata during SSR for route: ${routePath}`)
    }

    let finalHtml = injectRouteMeta(templateHtml, seo, routePath, initialCourses, initialEvents)
    finalHtml = finalHtml.replace('<!--ssr-outlet-->', appHtml)

    let outFile
    if (routePath === '/') {
      outFile = path.join(DIST_DIR, 'index.html')
    } else if (routePath === '/404') {
      outFile = path.join(DIST_DIR, '404.html')
    } else {
      const cleanSegment = routePath.replace(/^\/+|\/+$/g, '')
      outFile = path.join(DIST_DIR, `${cleanSegment}.html`)
    }

    fs.mkdirSync(path.dirname(outFile), { recursive: true })
    fs.writeFileSync(outFile, finalHtml, 'utf8')
    renderedCount += 1
  }

  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), buildSitemapXml(indexableRoutes, siteUrl), 'utf8')
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), buildRobotsTxt(siteUrl), 'utf8')

  if (fs.existsSync(SSR_DIR)) {
    fs.rmSync(SSR_DIR, { recursive: true, force: true })
  }

  console.log(
    `[prerender] Rendered ${renderedCount} static HTML routes into dist/` +
      (initialCourses ? ` (with ${initialCourses.length} Supabase courses)` : ' (client-hydrated DB courses)') +
      (siteUrl ? ` (origin: ${siteUrl})` : ' (VITE_SITE_URL unset: canonical omitted, sitemap in pre-launch mode)')
  )
}

main().catch((err) => {
  console.error('[prerender] Failed:', err)
  process.exit(1)
})
