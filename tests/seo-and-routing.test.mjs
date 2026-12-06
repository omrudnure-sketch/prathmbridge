import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  STATIC_INDEXABLE_ROUTES,
  buildCourseSchema,
  buildCoursesCollectionSchemas,
  buildEventSchema,
  buildEventsCollectionSchemas,
  buildOrganizationSchema,
  getAllIndexableRoutes,
  normalizeSiteUrl,
  resolvePageSeo,
} from '../src/data/seo.js'
import { DEFAULT_COURSE_CATEGORIES } from '../src/constants/courses.js'
import { SITE_CONTENT } from '../src/data/siteContent.js'
import { resolvePublicAssetUrl } from '../src/utils/assets.js'
import {
  RAW_THIRD_PARTY_LICENSES_TEXT,
  THIRD_PARTY_LICENSES,
} from '../src/data/thirdPartyLicenses.js'

const ROOT_DIR = path.resolve(import.meta.dirname, '..')

test('SEO metadata isolates admin routes with noindex and excludes them from sitemap routes', () => {
  assert.equal(normalizeSiteUrl('prathmbridge.in'), 'https://prathmbridge.in')
  assert.equal(normalizeSiteUrl('https://prathmbridge.in/'), 'https://prathmbridge.in')

  const seoWithBareDomain = resolvePageSeo(
    {
      exactTitle: 'PrathmBridge – Practical Tech & Engineering Skills',
      description: 'Engineering courses.',
      path: '/about',
    },
    'prathmbridge.in'
  )
  assert.equal(seoWithBareDomain.canonicalUrl, 'https://prathmbridge.in/about/')
  assert.equal(seoWithBareDomain.ogUrl, 'https://prathmbridge.in/about/')

  const adminSeo = resolvePageSeo({
    exactTitle: 'Admin Dashboard | PrathamBridge',
    description: 'Admin panel',
    path: '/admin/dashboard',
    noindex: true,
    schemas: [{ '@type': 'WebPage' }],
  })

  assert.equal(adminSeo.robots, 'noindex, nofollow')
  assert.equal(adminSeo.canonicalUrl, null)
  assert.deepEqual(adminSeo.schemas, [])

  const routes = getAllIndexableRoutes(
    [{ slug: 'java-fullstack-development', title: 'Java' }],
    [
      { slug: 'ai-hackathon-2026', title: 'AI Hackathon', status: 'Registration Open' },
      { slug: 'secret-draft', title: 'Secret Draft', status: 'Draft' },
    ]
  )
  assert.ok(routes.every((r) => !r.path.startsWith('/admin')))
  assert.equal(STATIC_INDEXABLE_ROUTES.length, 13)
  assert.ok(routes.some((r) => r.path === '/apply/'))
  assert.ok(routes.some((r) => r.path === '/placement-assistance-policy/'))
  assert.ok(routes.some((r) => r.path === '/terms-and-conditions/'))
  assert.ok(routes.some((r) => r.path === '/refund-and-cancellation-policy/'))
  assert.ok(routes.some((r) => r.path === '/cookie-policy/'))
  assert.ok(routes.some((r) => r.path === '/licenses/'))
  assert.ok(routes.some((r) => r.path === '/events/'))
  assert.ok(routes.some((r) => r.path === '/events/ai-hackathon-2026/'))
  assert.ok(!routes.some((r) => r.path === '/events/secret-draft/'))

  const eventsCollection = buildEventsCollectionSchemas('https://prathambridge.com', [
    { slug: 'ai-hackathon-2026', title: 'AI Hackathon' },
  ])
  assert.equal(eventsCollection[1].mainEntity.numberOfItems, 1)

  const eventSchema = buildEventSchema(
    {
      slug: 'ai-hackathon-2026',
      title: 'AI Hackathon',
      shortDescription: 'Build practical AI solutions.',
      startDate: '2026-12-20',
      endDate: '2026-12-21',
      eventMode: 'Online',
      status: 'Registration Open',
      organiser: 'PrathamBridge',
    },
    'https://prathambridge.com'
  )
  assert.equal(eventSchema['@type'], 'Event')
  assert.equal(eventSchema.eventAttendanceMode, 'https://schema.org/OnlineEventAttendanceMode')
  assert.equal(eventSchema.url, 'https://prathambridge.com/events/ai-hackathon-2026/')

  const collectionSchemas = buildCoursesCollectionSchemas('https://prathambridge.com', [
    { slug: 'dsa', title: 'DSA', overview: 'Algorithms', skillsGained: ['Big-O'] },
  ])
  assert.equal(collectionSchemas[1].mainEntity.numberOfItems, 1)

  const courseSchema = buildCourseSchema(
    { slug: 'dsa', title: 'DSA', overview: 'Algorithms', skillsGained: ['Big-O'] },
    'https://prathambridge.com'
  )
  assert.equal(courseSchema.url, 'https://prathambridge.com/courses/dsa/')
})

test('Generated robots.txt, sitemap.xml, vercel.json, and netlify.toml enforce admin isolation and SPA routing', () => {
  const publicRobots = fs.readFileSync(path.join(ROOT_DIR, 'public/robots.txt'), 'utf8')
  assert.match(publicRobots, /Disallow: \/admin/)

  const vercelJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'vercel.json'), 'utf8'))
  assert.ok(vercelJson.rewrites.some((r) => r.source === '/admin' && r.destination === '/index.html'))
  assert.ok(
    vercelJson.rewrites.some((r) => r.source === '/admin/(.*)' && r.destination === '/index.html')
  )
  assert.ok(
    vercelJson.rewrites.some((r) => r.source === '/courses/(.*)' && r.destination === '/index.html')
  )
  assert.ok(
    vercelJson.rewrites.some((r) => r.source === '/events/(.*)' && r.destination === '/index.html')
  )

  const netlifyToml = fs.readFileSync(path.join(ROOT_DIR, 'netlify.toml'), 'utf8')
  assert.match(netlifyToml, /from\s*=\s*"\/admin\/\*"/)
  assert.match(netlifyToml, /from\s*=\s*"\/courses\/\*"/)
  assert.match(netlifyToml, /from\s*=\s*"\/events\/\*"/)
  assert.match(netlifyToml, /X-Robots-Tag\s*=\s*"noindex, nofollow"/)

  const htaccess = fs.readFileSync(path.join(ROOT_DIR, 'public/.htaccess'), 'utf8')
  assert.match(htaccess, /RewriteEngine\s+On/i)
  assert.match(htaccess, /RewriteCond\s+%\{REQUEST_FILENAME\}\s+!-f/i)
  assert.match(htaccess, /RewriteCond\s+%\{REQUEST_FILENAME\}\s+!-d/i)
  assert.match(htaccess, /RewriteRule\s+\.\s+\/index\.html\s+\[L\]/i)

  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/App.jsx'), 'utf8')
  for (const route of [
    '/admin',
    '/admin/login',
    '/admin/reset-password',
    '/admin/dashboard',
    '/admin/courses',
    '/admin/events',
    '/admin/placements',
  ]) {
    assert.ok(appSrc.includes(`path="${route}"`), `Missing route registration for ${route}`)
  }

  const distRobotsPath = path.join(ROOT_DIR, 'dist/robots.txt')
  const distSitemapPath = path.join(ROOT_DIR, 'dist/sitemap.xml')
  if (fs.existsSync(distRobotsPath)) {
    const distRobots = fs.readFileSync(distRobotsPath, 'utf8')
    assert.match(distRobots, /Disallow: \/admin/)
  }
  if (fs.existsSync(distSitemapPath)) {
    const distSitemap = fs.readFileSync(distSitemapPath, 'utf8')
    assert.doesNotMatch(distSitemap, /\/admin/)
  }
})

test('Third-party license notices match public/THIRD-PARTY-LICENSES.txt verbatim and avoid main nav or homepage links', () => {
  const rawNoticePath = path.join(ROOT_DIR, 'public/THIRD-PARTY-LICENSES.txt')
  const rawNoticeFile = fs.readFileSync(rawNoticePath, 'utf8').replace(/\r\n/g, '\n').trim()

  assert.equal(RAW_THIRD_PARTY_LICENSES_TEXT.replace(/\r\n/g, '\n').trim(), rawNoticeFile)
  assert.equal(THIRD_PARTY_LICENSES.packages.length, 22)
  assert.ok(
    THIRD_PARTY_LICENSES.packages.every(
      (pkg) => pkg.name && pkg.version && pkg.license && pkg.copyrights.length > 0 && pkg.noticeText
    )
  )

  const lucide = THIRD_PARTY_LICENSES.packages.find((pkg) => pkg.name === 'lucide-react')
  assert.ok(lucide)
  assert.match(lucide.noticeText, /Cole Bemis/)

  const footerSource = fs.readFileSync(path.join(ROOT_DIR, 'src/components/layout/Footer.jsx'), 'utf8')
  assert.doesNotMatch(footerSource, /THIRD-PARTY-LICENSES\.txt/)
  assert.match(footerSource, /to="\/licenses\/"/)

  const siteContentSource = fs.readFileSync(path.join(ROOT_DIR, 'src/data/siteContent.js'), 'utf8')
  assert.doesNotMatch(siteContentSource, /THIRD-PARTY-LICENSES\.txt|\/licenses/)
})

test('Official client WebP logo, transparent derivative, favicons, and base-path resolution are configured', () => {
  const expectedPublicFiles = [
    'public/images/prathambridge-logo.webp',
    'public/images/prathambridge-logo-transparent.webp',
    'public/favicon.ico',
    'public/favicon-32x32.png',
    'public/favicon-192x192.png',
    'public/apple-touch-icon.png',
  ]
  for (const rel of expectedPublicFiles) {
    assert.ok(fs.existsSync(path.join(ROOT_DIR, rel)), `Missing brand asset: ${rel}`)
  }
  assert.ok(!fs.existsSync(path.join(ROOT_DIR, 'public/favicon.svg')))

  assert.equal(resolvePublicAssetUrl('images/prathambridge-logo.webp', '/'), '/images/prathambridge-logo.webp')
  assert.equal(
    resolvePublicAssetUrl('/images/prathambridge-logo-transparent.webp', '/portal'),
    '/portal/images/prathambridge-logo-transparent.webp'
  )

  const orgSchema = buildOrganizationSchema('https://prathambridge.com')
  assert.equal(orgSchema.logo, 'https://prathambridge.com/images/prathambridge-logo.webp')

  const brandLogoSource = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/layout/BrandLogo.jsx'),
    'utf8'
  )
  assert.match(brandLogoSource, /object-contain/)
  assert.match(brandLogoSource, /resolvePublicAssetUrl/)
  assert.doesNotMatch(brandLogoSource, /<svg/i)

  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8')
  assert.match(indexHtml, /favicon\.ico/)
  assert.match(indexHtml, /favicon-32x32\.png/)
  assert.match(indexHtml, /apple-touch-icon\.png/)
  assert.doesNotMatch(indexHtml, /favicon\.svg/)
})

test('Legal policy routes, footer links, and placement non-guarantee language stay accurate', () => {
  const appSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/App.jsx'), 'utf8')
  for (const policyPath of [
    '/privacy-policy',
    '/placement-assistance-policy',
    '/terms-and-conditions',
    '/refund-and-cancellation-policy',
    '/cookie-policy',
  ]) {
    assert.ok(appSrc.includes(`path="${policyPath}"`), `Missing route ${policyPath}`)
  }

  assert.equal(SITE_CONTENT.footer.legalLinks.length, 5)
  assert.ok(
    SITE_CONTENT.footer.legalLinks.every((item) => item.path.startsWith('/') && item.path.endsWith('/'))
  )

  const placementsSrc = fs.readFileSync(path.join(ROOT_DIR, 'src/data/placements.js'), 'utf8')
  assert.doesNotMatch(placementsSrc, /100%\s+placement|guaranteed\s+job/i)
  assert.match(placementsSrc, /Does PrathmBridge provide placement assistance and career support\?/)

  const enquiryFormSrc = fs.readFileSync(
    path.join(ROOT_DIR, 'src/components/forms/EnquiryForm.jsx'),
    'utf8'
  )
  assert.match(enquiryFormSrc, /I have read and understood the PrathmBridge/)
  assert.match(enquiryFormSrc, /to="\/privacy-policy\/"/)
})

test('Homepage SkillsShowcase tracks match the 5 core course categories cleanly', () => {
  const categoryKeys = SITE_CONTENT.skillsShowcase.domains.map((d) => d.categoryKey)
  assert.deepEqual(categoryKeys, DEFAULT_COURSE_CATEGORIES)
  for (const domain of SITE_CONTENT.skillsShowcase.domains) {
    assert.ok(domain.recommendedLink?.to?.startsWith('/courses/?category='))
    assert.doesNotMatch(domain.title, /Robotics|AI Agents/i)
  }
})
