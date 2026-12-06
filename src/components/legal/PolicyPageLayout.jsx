import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { buildBreadcrumbSchema } from '../../data/seo'
import { SITE_CONTENT } from '../../data/siteContent'
import { useDocumentMeta } from '../../hooks/useDocumentMeta'
import { useSeoCollector } from '../../hooks/useSeoCollector'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { PageTransition } from '../ui/PageTransition'

/**
 * Shared accessible document shell for PrathmBridge legal and policy pages.
 */
export function PolicyPageLayout({
  badge = 'Legal & Policy',
  title,
  subtitle,
  metaTitle,
  metaDescription,
  path,
  children,
  secondaryAction = { label: 'Placement Assistance Policy', to: '/placement-assistance-policy/' },
}) {
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(
    () => [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: title, path },
        ],
        siteUrl
      ),
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: metaTitle,
        description: metaDescription,
      },
    ],
    [metaDescription, metaTitle, path, siteUrl, title]
  )

  useDocumentMeta({
    exactTitle: metaTitle,
    description: metaDescription,
    path,
    schemas,
  })

  return (
    <PageTransition>
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Badge variant="default">{badge}</Badge>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--pb-muted)] sm:text-base">
            {subtitle || `Last reviewed: ${SITE_CONTENT.brand.copyrightYear} · ${SITE_CONTENT.brand.name}`}
          </p>
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-4xl space-y-8 px-4 text-sm leading-relaxed text-[var(--pb-muted)] sm:px-6 sm:text-base lg:px-8">
          {children}

          <div className="flex flex-wrap items-center gap-3 border-t border-[var(--pb-border)] pt-6">
            <Button to="/contact/" variant="primary" size="md">
              Contact PrathmBridge
            </Button>
            {secondaryAction && (
              <Link
                to={secondaryAction.to}
                className="inline-flex items-center rounded-full border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-5 py-2.5 text-sm font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
              >
                {secondaryAction.label}
              </Link>
            )}
          </div>
        </div>
      </section>
    </PageTransition>
  )
}

export function PolicySection({ title, children }) {
  return (
    <section className="space-y-2.5">
      <h2 className="font-display text-xl font-bold tracking-tight text-[var(--pb-ink)]">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}
