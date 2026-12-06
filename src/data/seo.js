import { PLACEMENTS_CONTENT } from './placements.js'
import { SITE_CONTENT } from './siteContent.js'

export function normalizeCanonicalPath(rawPath = '/') {
  const str = String(rawPath || '/').trim()
  if (!str) return '/'
  const [rawPathname, rawQuery] = str.split('?')
  const collapsed = `/${rawPathname.replace(/^\/+|\/+$/g, '')}`.replace(/\/{2,}/g, '/')
  const pathnameWithSlash = collapsed === '/' ? '/' : `${collapsed}/`
  return rawQuery ? `${pathnameWithSlash}?${rawQuery}` : pathnameWithSlash
}

export function normalizeSiteUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return ''
  let cleaned = rawUrl.trim().replace(/\/+$/, '')
  if (!cleaned || cleaned.includes('yourdomain.com') || cleaned.includes('YOUR_PRODUCTION_DOMAIN')) {
    return ''
  }
  if (!/^https?:\/\//i.test(cleaned)) {
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(cleaned)
    cleaned = `${isLocal ? 'http' : 'https'}://${cleaned}`
  }
  try {
    const parsed = new URL(cleaned)
    return `${parsed.protocol}//${parsed.host}`.replace(/\/+$/, '')
  } catch {
    return ''
  }
}

export function getConfiguredSiteUrl(overrideSiteUrl) {
  if (overrideSiteUrl !== undefined) {
    return normalizeSiteUrl(overrideSiteUrl)
  }
  const viteUrl = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_SITE_URL : ''
  const procUrl = typeof process !== 'undefined' ? process.env?.VITE_SITE_URL : ''
  return normalizeSiteUrl(viteUrl || procUrl || '')
}

export function buildMetaDescription(primaryText, maxLen = 158) {
  const cleaned = (primaryText || '').replace(/\s+/g, ' ').trim()
  if (cleaned.length <= maxLen) return cleaned
  const sliced = cleaned.slice(0, maxLen - 1)
  const lastSpace = sliced.lastIndexOf(' ')
  return `${lastSpace > 90 ? sliced.slice(0, lastSpace) : sliced}…`
}

const COURSE_TITLE_OVERRIDES = {
  dsa: 'DSA Course — Algorithms & Interview Prep | PrathmBridge',
  devops: 'DevOps Course — Linux, Docker & CI/CD | PrathmBridge',
  rdbms: 'RDBMS & SQL Database Engineering Course | PrathmBridge',
  'ui-ux': 'UI / UX Design & Prototyping Course | PrathmBridge',
  'core-java': 'Core Java OOP & Foundations Course | PrathmBridge',
  'advance-java': 'Advance Java, JDBC & MVC Web Course | PrathmBridge',
  'c-programming': 'C Programming & Memory Logic Course | PrathmBridge',
  'data-analyst': 'Data Analyst — SQL & BI Dashboards | PrathmBridge',
  'cyber-security': 'Cyber Security & OWASP Defense Course | PrathmBridge',
  'digital-marketing': 'Digital Marketing, SEO & Analytics | PrathmBridge',
  'data-science-and-ai': 'Data Science & AI Modeling Course | PrathmBridge',
}

export function buildCourseSeoTitle(course) {
  if (!course) return 'Course Not Found | PrathmBridge'
  if (COURSE_TITLE_OVERRIDES[course.slug]) {
    return COURSE_TITLE_OVERRIDES[course.slug]
  }
  const candidate = `${course.title} Course | PrathmBridge`
  if (candidate.length <= 60) return candidate
  return `${course.title} | PrathmBridge`
}

export function buildCourseSeoDescription(course) {
  if (!course) {
    return 'Requested course was not found on PrathmBridge. Browse our full catalogue of practical software, data, mobile, and core CS programs.'
  }
  // Keep every course description complete (no trailing ellipsis) and bounded under 158 chars
  const withPrefix = `${course.title}: ${course.overview}`
  if (withPrefix.length <= 156) return withPrefix
  if (course.overview.length <= 156) return course.overview
  return `${course.shortDescription} Build real capstone projects at PrathmBridge.`
}

function buildAbsoluteUrl(siteUrl, path) {
  const normalizedSite = normalizeSiteUrl(siteUrl)
  if (!normalizedSite) return null
  const canonicalPath = normalizeCanonicalPath(path)
  return canonicalPath === '/' ? `${normalizedSite}/` : `${normalizedSite}${canonicalPath}`
}

export function buildOrganizationSchema(siteUrl) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: SITE_CONTENT.brand.name,
    description:
      'Educational technology platform bridging college students and the technology industry through practical engineering programs in AI & ML, Software Development, Data Science, Mobile, and Core CS.',
  }
  const normalizedSite = normalizeSiteUrl(siteUrl)
  if (normalizedSite) {
    schema['@id'] = `${normalizedSite}/#organization`
    schema.url = `${normalizedSite}/`
    schema.logo = `${normalizedSite}/images/prathambridge-logo.webp`
  }
  if (SITE_CONTENT.contact.email) {
    schema.email = SITE_CONTENT.contact.email
  }
  if (SITE_CONTENT.contact.phone) {
    schema.telephone = SITE_CONTENT.contact.phone
  }
  if (Array.isArray(SITE_CONTENT.contact.socials) && SITE_CONTENT.contact.socials.length > 0) {
    schema.sameAs = SITE_CONTENT.contact.socials.map((s) => s.href).filter(Boolean)
  }
  return schema
}

export function buildWebsiteSchema(siteUrl) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_CONTENT.brand.name,
    description:
      'Industry-focused engineering learning tracks, hands-on projects, and career preparation for college students.',
  }
  const normalizedSite = normalizeSiteUrl(siteUrl)
  if (normalizedSite) {
    schema['@id'] = `${normalizedSite}/#website`
    schema.url = `${normalizedSite}/`
    schema.publisher = { '@id': `${normalizedSite}/#organization` }
  }
  return schema
}

export function buildBreadcrumbSchema(items, siteUrl) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => {
      const entry = {
        '@type': 'ListItem',
        position: idx + 1,
        name: item.name,
      }
      const absUrl = buildAbsoluteUrl(siteUrl, item.path)
      if (absUrl) {
        entry.item = absUrl
      }
      return entry
    }),
  }
}

export function buildFaqSchema(faqs) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  }
}

export function buildCourseSchema(course, siteUrl) {
  const normalizedSite = normalizeSiteUrl(siteUrl)
  const provider = {
    '@type': 'EducationalOrganization',
    name: SITE_CONTENT.brand.name,
  }
  if (normalizedSite) {
    provider.url = `${normalizedSite}/`
  }

  const courseUrl = buildAbsoluteUrl(normalizedSite, `/courses/${course.slug}/`)
  const bannerImage = course.bannerImage || course.courseImage || ''
  const isRasterImage =
    typeof bannerImage === 'string' && bannerImage && !bannerImage.toLowerCase().endsWith('.svg')

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name: course.title,
    description: course.overview || course.shortDescription,
    provider,
    educationalLevel: 'College students & fresh graduates',
    teaches: course.skillsGained,
  }

  if (isRasterImage) {
    schema.image = bannerImage.startsWith('/')
      ? `${normalizedSite}${bannerImage}` || bannerImage
      : bannerImage
  }

  if (courseUrl) {
    schema.url = courseUrl
  }

  return schema
}

export function buildCoursesCollectionSchemas(siteUrl, courses = []) {
  const safeCourses = Array.isArray(courses) ? courses : []
  const listItems = safeCourses.map((course, idx) => {
    const itemUrl = buildAbsoluteUrl(siteUrl, `/courses/${course.slug}`)
    return {
      '@type': 'ListItem',
      position: idx + 1,
      name: course.title,
      ...(itemUrl ? { url: itemUrl } : {}),
    }
  })

  return [
    buildBreadcrumbSchema(
      [
        { name: 'Home', path: '/' },
        { name: 'Courses', path: '/courses' },
      ],
      siteUrl
    ),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'PrathmBridge Courses & Technical Programs',
      description:
        'Explore industry-aligned technical programs across FullStack Development, Frontend, Mobile, Basic CS, AI, Data Science, DevOps, Security, and UI/UX.',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: safeCourses.length,
        itemListElement: listItems,
      },
    },
  ]
}

export function buildEventSeoTitle(event) {
  if (!event) return 'Event Not Found | PrathmBridge'
  return `${event.title} (${event.category}) | Events & Hackathons | PrathmBridge`
}

export function buildEventSeoDescription(event) {
  if (!event) {
    return 'Explore technical workshops, hackathons, webinars, and competitions hosted by PrathmBridge.'
  }
  return buildMetaDescription(event.shortDescription || event.description, 158)
}

export function buildEventSchema(event, siteUrl) {
  if (!event) return null

  const normalizedSite = normalizeSiteUrl(siteUrl)
  const eventUrl = buildAbsoluteUrl(normalizedSite, `/events/${event.slug}/`)
  const attendanceMode =
    event.eventMode === 'Offline'
      ? 'https://schema.org/OfflineEventAttendanceMode'
      : event.eventMode === 'Hybrid'
        ? 'https://schema.org/MixedEventAttendanceMode'
        : 'https://schema.org/OnlineEventAttendanceMode'

  const eventStatus =
    event.status === 'Cancelled'
      ? 'https://schema.org/EventCancelled'
      : 'https://schema.org/EventScheduled'

  const location =
    event.eventMode === 'Online'
      ? {
          '@type': 'VirtualLocation',
          ...(eventUrl ? { url: eventUrl } : {}),
        }
      : {
          '@type': 'Place',
          name: event.venue || 'PrathmBridge Venue',
          address: event.venue || 'India',
        }

  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description: buildEventSeoDescription(event),
    startDate: event.startDate,
    ...(event.endDate ? { endDate: event.endDate } : {}),
    eventAttendanceMode: attendanceMode,
    eventStatus,
    location,
    organizer: {
      '@type': 'Organization',
      name: event.organiser || SITE_CONTENT.brand.name,
      ...(normalizedSite ? { url: `${normalizedSite}/` } : {}),
    },
  }

  if (event.bannerUrl) {
    const resolvedBanner = event.bannerUrl.startsWith('/')
      ? normalizedSite
        ? `${normalizedSite}${event.bannerUrl}`
        : event.bannerUrl
      : event.bannerUrl
    schema.image = [resolvedBanner]
  }
  if (eventUrl) {
    schema.url = eventUrl
  }

  return schema
}

export function buildEventsCollectionSchemas(siteUrl, events = []) {
  const safeEvents = Array.isArray(events) ? events : []
  const listItems = safeEvents.map((ev, idx) => {
    const itemUrl = buildAbsoluteUrl(siteUrl, `/events/${ev.slug}`)
    return {
      '@type': 'ListItem',
      position: idx + 1,
      name: ev.title,
      ...(itemUrl ? { url: itemUrl } : {}),
    }
  })

  return [
    buildBreadcrumbSchema(
      [
        { name: 'Home', path: '/' },
        { name: 'Events & Hackathons', path: '/events' },
      ],
      siteUrl
    ),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'PrathmBridge Events, Hackathons & Technical Workshops',
      description:
        'Discover upcoming hackathons, workshops, webinars, competitions, and student innovation challenges.',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: safeEvents.length,
        itemListElement: listItems,
      },
    },
  ]
}

export function buildHomeSchemas(siteUrl) {
  return [
    buildOrganizationSchema(siteUrl),
    buildWebsiteSchema(siteUrl),
    buildFaqSchema(PLACEMENTS_CONTENT.faqs),
  ]
}

export function resolvePageSeo(
  {
    title,
    exactTitle,
    description,
    path = '/',
    noindex = false,
    ogType = 'website',
    ogImage: customOgImage,
    ogImageAlt: customOgImageAlt,
    schemas = [],
  },
  overrideSiteUrl
) {
  const siteUrl = getConfiguredSiteUrl(overrideSiteUrl)
  const resolvedTitle =
    exactTitle ||
    (title
      ? `${title} | ${SITE_CONTENT.brand.name}`
      : `${SITE_CONTENT.brand.name} | Practical Tech & Engineering Skills`)

  const cleanDescription = buildMetaDescription(description, 158)
  const canonicalUrl = noindex ? null : buildAbsoluteUrl(siteUrl, path)
  const shareImagePath = '/images/engineering-studio.webp'
  const fallbackOgImage = siteUrl ? `${siteUrl}${shareImagePath}` : shareImagePath
  const ogImage = customOgImage || fallbackOgImage

  return {
    title: resolvedTitle,
    description: cleanDescription,
    robots: noindex ? 'noindex, nofollow' : 'index, follow',
    canonicalUrl,
    ogType,
    ogSiteName: SITE_CONTENT.brand.name,
    ogLocale: 'en_US',
    ogImage,
    ogImageAlt:
      customOgImageAlt || 'PrathmBridge technical learning environment and engineering programs',
    ogUrl: canonicalUrl,
    twitterCard: 'summary_large_image',
    schemas: noindex ? [] : schemas,
  }
}

export const STATIC_INDEXABLE_ROUTES = [
  { path: '/' },
  { path: '/courses/' },
  { path: '/events/' },
  { path: '/about/' },
  { path: '/placements/' },
  { path: '/apply/' },
  { path: '/contact/' },
  { path: '/privacy-policy/' },
  { path: '/placement-assistance-policy/' },
  { path: '/terms-and-conditions/' },
  { path: '/refund-and-cancellation-policy/' },
  { path: '/cookie-policy/' },
  { path: '/licenses/' },
]

function formatSitemapLastmod(rawDate) {
  if (!rawDate) return null
  const date = new Date(rawDate)
  if (Number.isNaN(date.getTime())) return null
  return date.toISOString().split('T')[0]
}

export function getAllIndexableRoutes(courses = [], events = []) {
  const dynamicCourseRoutes = (courses || [])
    .filter((course) => course && course.slug && course.status !== 'draft')
    .map((course) => {
      const lastmod = formatSitemapLastmod(
        course.updatedAt || course.updated_at || course.createdAt || course.created_at
      )
      return {
        path: normalizeCanonicalPath(`/courses/${course.slug}`),
        ...(lastmod ? { lastmod } : {}),
      }
    })

  const dynamicEventRoutes = (events || [])
    .filter((ev) => ev && ev.slug && ev.status !== 'Draft')
    .map((ev) => {
      const lastmod = formatSitemapLastmod(ev.updatedAt || ev.updated_at || ev.createdAt || ev.created_at)
      return {
        path: normalizeCanonicalPath(`/events/${ev.slug}`),
        ...(lastmod ? { lastmod } : {}),
      }
    })

  return [...STATIC_INDEXABLE_ROUTES, ...dynamicCourseRoutes, ...dynamicEventRoutes]
}

export const ALL_INDEXABLE_ROUTES = STATIC_INDEXABLE_ROUTES
