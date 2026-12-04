import { useEffect, useMemo } from 'react'
import { resolvePageSeo } from '../data/seo'
import { useSeoCollector } from './useSeoCollector'

function upsertMeta(selector, attributeName, attributeValue, content) {
  if (!content) return
  let element = document.head.querySelector(selector)
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(attributeName, attributeValue)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}

function removeHeadNode(selector) {
  const existing = document.head.querySelector(selector)
  if (existing) {
    existing.remove()
  }
}

function syncCanonicalLink(canonicalUrl) {
  if (!canonicalUrl) {
    removeHeadNode('link[rel="canonical"]')
    return
  }
  let canonical = document.head.querySelector('link[rel="canonical"]')
  if (!canonical) {
    canonical = document.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    document.head.appendChild(canonical)
  }
  canonical.setAttribute('href', canonicalUrl)
}

function syncJsonLdSchemas(schemas) {
  const existing = document.head.querySelectorAll('script[data-pb-schema="true"]')
  existing.forEach((node) => node.remove())

  if (!schemas || schemas.length === 0) return

  schemas.forEach((schemaObj) => {
    const script = document.createElement('script')
    script.type = 'application/ld+json'
    script.setAttribute('data-pb-schema', 'true')
    script.textContent = JSON.stringify(schemaObj)
    document.head.appendChild(script)
  })
}

export function useDocumentMeta({
  title,
  exactTitle,
  description,
  path = '/',
  noindex = false,
  ogType = 'website',
  ogImage,
  ogImageAlt,
  schemas = [],
}) {
  const seoContext = useSeoCollector()
  const overrideSiteUrl = seoContext?.siteUrl
  const onResolveSeo = seoContext?.onResolveSeo
  const serializedSchemas = JSON.stringify(schemas)

  const resolvedSeo = useMemo(
    () =>
      resolvePageSeo(
        {
          title,
          exactTitle,
          description,
          path,
          noindex,
          ogType,
          ogImage,
          ogImageAlt,
          schemas: JSON.parse(serializedSchemas),
        },
        overrideSiteUrl
      ),
    [
      title,
      exactTitle,
      description,
      path,
      noindex,
      ogType,
      ogImage,
      ogImageAlt,
      serializedSchemas,
      overrideSiteUrl,
    ]
  )

  onResolveSeo?.(resolvedSeo)

  useEffect(() => {
    document.title = resolvedSeo.title

    upsertMeta('meta[name="description"]', 'name', 'description', resolvedSeo.description)
    upsertMeta('meta[name="robots"]', 'name', 'robots', resolvedSeo.robots)

    upsertMeta('meta[property="og:type"]', 'property', 'og:type', resolvedSeo.ogType)
    upsertMeta('meta[property="og:site_name"]', 'property', 'og:site_name', resolvedSeo.ogSiteName)
    upsertMeta('meta[property="og:locale"]', 'property', 'og:locale', resolvedSeo.ogLocale)
    upsertMeta('meta[property="og:title"]', 'property', 'og:title', resolvedSeo.title)
    upsertMeta('meta[property="og:description"]', 'property', 'og:description', resolvedSeo.description)
    upsertMeta('meta[property="og:image"]', 'property', 'og:image', resolvedSeo.ogImage)
    upsertMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', resolvedSeo.ogImageAlt)

    if (resolvedSeo.ogUrl) {
      upsertMeta('meta[property="og:url"]', 'property', 'og:url', resolvedSeo.ogUrl)
    } else {
      removeHeadNode('meta[property="og:url"]')
    }

    upsertMeta('meta[name="twitter:card"]', 'name', 'twitter:card', resolvedSeo.twitterCard)
    upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', resolvedSeo.title)
    upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', resolvedSeo.description)
    upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', resolvedSeo.ogImage)

    syncCanonicalLink(resolvedSeo.canonicalUrl)
    syncJsonLdSchemas(resolvedSeo.schemas)
  }, [resolvedSeo])
}
