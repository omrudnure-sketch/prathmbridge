import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, ChevronsUpDown, ExternalLink, Scale, Search, X } from 'lucide-react'
import { buildBreadcrumbSchema } from '../data/seo'
import { THIRD_PARTY_LICENSES } from '../data/thirdPartyLicenses'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { cn } from '../utils/cn'

const LICENSE_BADGE_VARIANTS = {
  MIT: 'default',
  ISC: 'teal',
  '0BSD': 'brand',
}

function toSafeDomId(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
}

export default function Licenses() {
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl
  const { intro, packages } = THIRD_PARTY_LICENSES

  const schemas = useMemo(
    () => [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Open-Source Licenses', path: '/licenses/' },
        ],
        siteUrl
      ),
    ],
    [siteUrl]
  )

  useDocumentMeta({
    exactTitle: 'Open-Source Licenses & Third-Party Notices | PrathmBridge',
    description:
      'Review third-party open-source software licenses, copyright notices, and attribution terms bundled in the PrathmBridge platform.',
    path: '/licenses/',
    schemas,
  })

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedLicense, setSelectedLicense] = useState('All')
  const [expandedIds, setExpandedIds] = useState(() => new Set())

  const licenseCounts = useMemo(() => {
    const counts = new Map()
    for (const pkg of packages) {
      counts.set(pkg.license, (counts.get(pkg.license) || 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [packages])

  const filteredPackages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return packages.filter((pkg) => {
      if (selectedLicense !== 'All' && pkg.license !== selectedLicense) {
        return false
      }
      if (!query) return true
      return (
        pkg.spec.toLowerCase().includes(query) ||
        pkg.license.toLowerCase().includes(query) ||
        pkg.copyrights.some((line) => line.toLowerCase().includes(query))
      )
    })
  }, [packages, searchQuery, selectedLicense])

  const allFilteredExpanded =
    filteredPackages.length > 0 && filteredPackages.every((pkg) => expandedIds.has(pkg.id))

  const togglePackage = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const toggleAllFiltered = () => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (allFilteredExpanded) {
        for (const pkg of filteredPackages) {
          next.delete(pkg.id)
        }
      } else {
        for (const pkg of filteredPackages) {
          next.add(pkg.id)
        }
      }
      return next
    })
  }

  const resetFilters = () => {
    setSearchQuery('')
    setSelectedLicense('All')
  }

  return (
    <PageTransition>
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-16">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Badge variant="brand">
            <Scale className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
            Legal &amp; Attribution Notice
          </Badge>
          <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl">
            Open-Source Licenses
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--pb-muted)] sm:text-base">
            {intro} All original copyright notices and license terms from our bundled dependencies
            are preserved below in full.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--pb-muted)] sm:text-sm">
            <span>
              <strong className="font-semibold text-[var(--pb-ink)]">{packages.length}</strong>{' '}
              bundled packages
            </span>
            <span aria-hidden="true" className="text-[var(--pb-border-strong)]">
              •
            </span>
            <span>{licenseCounts.map(([name]) => name).join(', ')} licenses</span>
            <span aria-hidden="true" className="text-[var(--pb-border-strong)]">
              •
            </span>
            <a
              href="/THIRD-PARTY-LICENSES.txt"
              className="inline-flex items-center gap-1.5 font-medium text-[var(--pb-brand-text)] underline-offset-4 hover:underline"
            >
              View plain-text notice (THIRD-PARTY-LICENSES.txt)
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section className="py-12 sm:py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Search & License Filter Bar */}
          <div className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-4 shadow-2xs sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Filter by package, version, copyright holder, or license..."
                  aria-label="Filter open-source licenses"
                  className="w-full rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] py-2.5 pr-10 pl-10 text-sm text-[var(--pb-ink)] placeholder:text-[var(--pb-muted-soft)] focus:border-[var(--pb-brand-text)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search query"
                    className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[var(--pb-muted)] hover:bg-[var(--pb-surface)] hover:text-[var(--pb-ink)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={toggleAllFiltered}
                disabled={filteredPackages.length === 0}
                className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-border-strong)] hover:bg-[var(--pb-surface)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ChevronsUpDown className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                {allFilteredExpanded ? 'Collapse all terms' : 'Expand all terms'}
              </button>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--pb-border)] pt-3.5">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by license type">
                <button
                  type="button"
                  onClick={() => setSelectedLicense('All')}
                  aria-pressed={selectedLicense === 'All'}
                  className={cn(
                    'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                    selectedLicense === 'All'
                      ? 'border-[var(--pb-brand)] bg-[var(--pb-brand)] text-white'
                      : 'border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-muted)] hover:border-[var(--pb-border-strong)] hover:text-[var(--pb-ink)]'
                  )}
                >
                  All ({packages.length})
                </button>
                {licenseCounts.map(([licenseName, count]) => (
                  <button
                    key={licenseName}
                    type="button"
                    onClick={() => setSelectedLicense(licenseName)}
                    aria-pressed={selectedLicense === licenseName}
                    className={cn(
                      'cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors',
                      selectedLicense === licenseName
                        ? 'border-[var(--pb-brand)] bg-[var(--pb-brand)] text-white'
                        : 'border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-muted)] hover:border-[var(--pb-border-strong)] hover:text-[var(--pb-ink)]'
                    )}
                  >
                    {licenseName} ({count})
                  </button>
                ))}
              </div>

              <span className="text-xs text-[var(--pb-muted-soft)]">
                Showing {filteredPackages.length} of {packages.length} notices
              </span>
            </div>
          </div>

          {/* Notices List */}
          {filteredPackages.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-6 py-12 text-center">
              <p className="font-display text-base font-semibold text-[var(--pb-ink)]">
                No matching packages found
              </p>
              <p className="mt-1.5 text-sm text-[var(--pb-muted)]">
                Clear the search term or license filter to view all bundled attribution notices.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex cursor-pointer items-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-4 py-2 text-xs font-semibold text-[var(--pb-ink)] transition-colors hover:bg-[var(--pb-surface)]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {filteredPackages.map((pkg) => {
                const isExpanded = expandedIds.has(pkg.id)
                const panelId = `license-panel-${toSafeDomId(pkg.id)}`
                const badgeVariant = LICENSE_BADGE_VARIANTS[pkg.license] || 'default'

                return (
                  <article
                    key={pkg.id}
                    className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-5 shadow-2xs transition-colors sm:p-6"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="font-display text-base font-bold text-[var(--pb-ink)] sm:text-lg">
                            {pkg.name}
                          </h2>
                          {pkg.version && (
                            <span className="rounded-md border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2 py-0.5 font-mono text-xs text-[var(--pb-muted)]">
                              v{pkg.version}
                            </span>
                          )}
                          <Badge variant={badgeVariant}>{pkg.license}</Badge>
                        </div>

                        {pkg.copyrights.length > 0 && (
                          <ul className="mt-2.5 space-y-1 text-sm text-[var(--pb-muted)]">
                            {pkg.copyrights.map((copyrightLine) => (
                              <li key={copyrightLine} className="break-words">
                                {copyrightLine}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => togglePackage(pkg.id)}
                        aria-expanded={isExpanded}
                        aria-controls={panelId}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
                      >
                        <span>{isExpanded ? 'Hide license text' : 'View license text'}</span>
                        <ChevronDown
                          className={cn(
                            'h-3.5 w-3.5 transition-transform duration-200',
                            isExpanded && 'rotate-180'
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    {isExpanded && (
                      <div id={panelId} className="mt-4 border-t border-[var(--pb-border)] pt-4">
                        <pre className="whitespace-pre-wrap break-words rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 font-mono text-xs leading-relaxed text-[var(--pb-muted)] sm:p-5">
                          {pkg.noticeText}
                        </pre>
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          )}

          {/* Legal Transparency Note & Navigation */}
          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-[var(--pb-border)] pt-8 sm:flex-row sm:items-center">
            <p className="text-xs leading-relaxed text-[var(--pb-muted)] sm:text-sm">
              Need the original plain-text archive?{' '}
              <a
                href="/THIRD-PARTY-LICENSES.txt"
                className="font-medium text-[var(--pb-brand-text)] underline underline-offset-4"
              >
                Open /THIRD-PARTY-LICENSES.txt
              </a>{' '}
              or read our{' '}
              <Link
                to="/privacy-policy/"
                className="font-medium text-[var(--pb-brand-text)] underline underline-offset-4"
              >
                Privacy Policy
              </Link>
              .
            </p>
            <Button to="/" variant="secondary" size="sm">
              Return to Home
            </Button>
          </div>
        </div>
      </section>
    </PageTransition>
  )
}
