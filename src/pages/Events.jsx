import { useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import {
  AlertCircle,
  ArrowDown,
  CalendarDays,
  History,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  EVENT_CATEGORIES,
  UPCOMING_EVENT_STATUSES,
} from '../constants/events'
import { splitEventsForPublicView } from '../lib/eventMapper'
import { usePublishedEvents } from '../hooks/usePublishedEvents'
import { buildEventsCollectionSchemas } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { EventCard } from '../components/events/EventCard'
import { CtaBanner } from '../components/layout/CtaBanner'
import { resolvePublicAssetUrl } from '../utils/assets'
import { cn } from '../utils/cn'

export default function Events() {
  const prefersReducedMotion = useReducedMotion()
  const { events, loading, error, refetch } = usePublishedEvents()
  const seoCollector = useSeoCollector()

  const { featuredEvents, upcomingEvents, pastEvents } = useMemo(
    () => splitEventsForPublicView(events),
    [events]
  )

  const schemas = useMemo(
    () => buildEventsCollectionSchemas(seoCollector?.siteUrl, upcomingEvents),
    [seoCollector?.siteUrl, upcomingEvents]
  )

  useDocumentMeta({
    exactTitle: 'Events, Hackathons & Technical Workshops | PrathmBridge',
    description:
      'Discover upcoming college hackathons, coding workshops, tech talks, webinars, and hands-on engineering challenges hosted by PrathmBridge.',
    path: '/events',
    schemas,
  })

  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStatus, setSelectedStatus] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')

  const categoryOptions = useMemo(() => {
    const customCategories = events
      .map((ev) => ev.category)
      .filter((cat) => cat && !EVENT_CATEGORIES.includes(cat))
    return ['All', ...EVENT_CATEGORIES, ...new Set(customCategories)]
  }, [events])

  const filteredUpcomingEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return upcomingEvents.filter((event) => {
      const matchesCategory =
        selectedCategory === 'All' || event.category === selectedCategory
      const matchesStatus =
        selectedStatus === 'All' || event.status === selectedStatus
      if (!matchesCategory || !matchesStatus) return false
      if (!q) return true
      return (
        event.title.toLowerCase().includes(q) ||
        event.shortDescription.toLowerCase().includes(q) ||
        event.category.toLowerCase().includes(q) ||
        event.technologies.some((t) => t.toLowerCase().includes(q))
      )
    })
  }, [upcomingEvents, selectedCategory, selectedStatus, searchQuery])

  const hasActiveFilters =
    selectedCategory !== 'All' || selectedStatus !== 'All' || searchQuery.trim() !== ''

  const resetFilters = () => {
    setSelectedCategory('All')
    setSelectedStatus('All')
    setSearchQuery('')
  }

  const scrollToUpcoming = () => {
    const target = document.getElementById('upcoming-events')
    if (target) {
      target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' })
    }
  }

  return (
    <PageTransition>
      {/* Hero Section */}
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <Reveal className="lg:col-span-7">
              <Badge variant="brand">
                <CalendarDays className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                Events &amp; Hackathons
              </Badge>

              <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl lg:text-[2.6rem]">
                Discover. Build. Compete.
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--pb-muted)] sm:text-lg">
                Participate in hands-on hackathons, technical workshops, coding competitions,
                webinars, and industry-led innovation challenges designed to bridge academic learning
                with real-world engineering.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button
                  type="button"
                  onClick={scrollToUpcoming}
                  variant="primary"
                  size="lg"
                  className="rounded-full"
                >
                  Explore Upcoming Events
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </Button>

                {pastEvents.length > 0 && (
                  <Button
                    to="#past-events"
                    onClick={(e) => {
                      e.preventDefault()
                      document
                        .getElementById('past-events')
                        ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' })
                    }}
                    variant="secondary"
                    size="lg"
                    className="rounded-full"
                  >
                    Past Event Recaps
                  </Button>
                )}
              </div>
            </Reveal>

            <Reveal delay={0.08} className="lg:col-span-5">
              <div
                style={{ boxShadow: 'var(--pb-card-shadow)' }}
                className="overflow-hidden rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 sm:p-2.5"
              >
                <div className="aspect-[16/9] w-full overflow-hidden rounded-[18px] bg-[var(--pb-surface)]">
                  <img
                    src={resolvePublicAssetUrl('images/events-hackathons-hero-sm.webp')}
                    srcSet={`${resolvePublicAssetUrl('images/events-hackathons-hero-sm.webp')} 640w, ${resolvePublicAssetUrl('images/events-hackathons-hero.webp')} 1024w`}
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    alt="Hackathons & Events banner inside a student collaboration and coding space"
                    width={1024}
                    height={576}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="h-full w-full object-cover object-center"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        {loading && events.length === 0 && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-96 animate-pulse motion-reduce:animate-none rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-5"
              >
                <div className="aspect-[16/9] w-full rounded-2xl bg-[var(--pb-surface)]" />
                <div className="mt-4 h-4 w-24 rounded bg-[var(--pb-surface)]" />
                <div className="mt-3 h-6 w-3/4 rounded bg-[var(--pb-surface)]" />
                <div className="mt-2 h-4 w-full rounded bg-[var(--pb-surface)]" />
                <div className="mt-6 h-10 w-full rounded-full bg-[var(--pb-surface)]" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && events.length === 0 && (
          <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" aria-hidden="true" />
            <h2 className="mt-3 font-display text-xl font-bold text-[var(--pb-ink)]">
              Unable to load events
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[var(--pb-muted)]">{error}</p>
            <Button onClick={refetch} variant="primary" size="sm" className="mt-5 rounded-full">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try Again
            </Button>
          </div>
        )}

        {!loading && error && events.length > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
          >
            <span>Showing cached event schedules. Live refresh is temporarily unavailable.</span>
            <button
              type="button"
              onClick={refetch}
              className="font-semibold underline hover:text-amber-950 cursor-pointer"
            >
              Retry refresh
            </button>
          </div>
        )}

        {/* Featured Events */}
        {!(loading && events.length === 0) && !(error && events.length === 0) && featuredEvents.length > 0 && (
          <section aria-labelledby="featured-events-heading" className="space-y-6">
            <Reveal>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--pb-brand-text)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    Spotlight
                  </span>
                  <h2
                    id="featured-events-heading"
                    className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--pb-ink)] sm:text-3xl"
                  >
                    Featured Events &amp; Hackathons
                  </h2>
                </div>
              </div>
            </Reveal>

            <div className="space-y-6">
              {featuredEvents.map((event) => (
                <EventCard key={event.id} event={event} variant="featured" />
              ))}
            </div>
          </section>
        )}

        {/* Upcoming Events */}
        {!(loading && events.length === 0) && !(error && events.length === 0) && (
          <section id="upcoming-events" aria-labelledby="upcoming-events-heading" className="scroll-mt-24 space-y-6">
            <div className="flex flex-col gap-4 border-b border-[var(--pb-border)] pb-6 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <span className="font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--pb-eyebrow)]">
                  Calendar
                </span>
                <h2
                  id="upcoming-events-heading"
                  className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--pb-ink)] sm:text-3xl"
                >
                  Upcoming Events
                </h2>
                <p className="mt-1.5 text-sm text-[var(--pb-muted)]">
                  Filter by event format or registration status to find your next challenge.
                </p>
              </div>

              {upcomingEvents.length > 0 && (
                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="relative min-w-0 flex-1 sm:min-w-[220px] sm:flex-initial">
                    <Search
                      className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted)]"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search events or tech..."
                      aria-label="Search upcoming events"
                      className="w-full rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] py-2 pr-10 pl-10 text-sm text-[var(--pb-ink)] placeholder:text-[var(--pb-muted)] focus:border-[var(--pb-brand-text)]"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[var(--pb-muted)] hover:text-[var(--pb-ink)] cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <select
                    value={selectedStatus}
                    onChange={(e) => setSelectedStatus(e.target.value)}
                    aria-label="Filter by status"
                    className="w-full rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] px-4 py-2 text-sm font-medium text-[var(--pb-ink)] focus:border-[var(--pb-brand-text)] sm:w-auto"
                  >
                    <option value="All">All Statuses</option>
                    {UPCOMING_EVENT_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {upcomingEvents.length > 0 && (
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by event category">
                {categoryOptions.map((category) => {
                  const active = selectedCategory === category
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      className={cn(
                        'rounded-full border px-4 py-1.5 font-display text-xs font-semibold transition-all',
                        active
                          ? 'border-[var(--pb-btn-dark-bg)] bg-[var(--pb-btn-dark-bg)] text-white'
                          : 'border-[var(--pb-border)] bg-[var(--pb-card)] text-[var(--pb-muted)] hover:border-[var(--pb-brand-border)] hover:text-[var(--pb-ink)]'
                      )}
                    >
                      {category}
                    </button>
                  )
                })}
              </div>
            )}

            {upcomingEvents.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-6 py-14 text-center"
              >
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-brand-text)]">
                  <CalendarDays className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-[var(--pb-ink)]">
                  No upcoming events at the moment. Stay connected for future announcements.
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--pb-muted)]">
                  New hackathons, technical workshops, and webinars published by our team will appear
                  here automatically.
                </p>
              </motion.div>
            ) : filteredUpcomingEvents.length === 0 ? (
              <div className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-6 py-12 text-center">
                <p className="font-display text-base font-semibold text-[var(--pb-ink)]">
                  No upcoming events match your current filter selection.
                </p>
                {hasActiveFilters && (
                  <Button
                    type="button"
                    onClick={resetFilters}
                    variant="secondary"
                    size="sm"
                    className="mt-4 rounded-full"
                  >
                    Reset Filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredUpcomingEvents.map((event) => (
                  <EventCard key={event.id} event={event} variant="upcoming" />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Past Events */}
        {!(loading && events.length === 0) && !(error && events.length === 0) && (
          <section id="past-events" aria-labelledby="past-events-heading" className="scroll-mt-24 space-y-6">
            <div className="border-b border-[var(--pb-border)] pb-5">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.14em] text-[var(--pb-eyebrow)]">
                <History className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
                Archive &amp; Highlights
              </span>
              <h2
                id="past-events-heading"
                className="mt-1.5 font-display text-2xl font-bold tracking-tight text-[var(--pb-ink)] sm:text-3xl"
              >
                Past Events
              </h2>
              <p className="mt-1.5 text-sm text-[var(--pb-muted)]">
                Completed hackathons, workshops, and competitions with published results and event galleries.
              </p>
            </div>

            {pastEvents.length === 0 ? (
              <div className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-6 py-12 text-center">
                <p className="font-display text-base font-semibold text-[var(--pb-ink)]">
                  No completed past events archived yet.
                </p>
                <p className="mx-auto mt-1.5 max-w-md text-sm text-[var(--pb-muted)]">
                  Highlights, winner announcements, and galleries from concluded events will appear
                  here once published.
                </p>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {pastEvents.map((event) => (
                  <EventCard key={event.id} event={event} variant="past" />
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      <CtaBanner />
    </PageTransition>
  )
}
