import { useMemo } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { AlertCircle, RefreshCw } from 'lucide-react'
import { usePublishedEventBySlug } from '../hooks/usePublishedEventBySlug'
import {
  buildBreadcrumbSchema,
  buildEventSchema,
  buildEventSeoDescription,
  buildEventSeoTitle,
} from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Button } from '../components/ui/Button'
import { NotFoundView } from '../components/ui/NotFoundView'
import { EventDetailContent } from '../components/events/EventDetailContent'

export default function EventDetail() {
  const { slug } = useParams()
  const location = useLocation()
  const initialEvent = location.state?.event || null

  const { event, loading, error, refetch } = usePublishedEventBySlug(slug, initialEvent)
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(() => {
    if (!event) return []
    return [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Events & Hackathons', path: '/events/' },
          { name: event.title, path: `/events/${event.slug}/` },
        ],
        siteUrl
      ),
      buildEventSchema(event, siteUrl),
    ]
  }, [event, siteUrl])

  useDocumentMeta({
    exactTitle: loading
      ? 'Loading Event Details | PrathmBridge'
      : buildEventSeoTitle(event),
    description: loading
      ? 'Explore hackathon schedules, workshop eligibility, registration details, and results at PrathmBridge.'
      : buildEventSeoDescription(event),
    path: event ? `/events/${event.slug}/` : `/events/${slug || 'not-found'}/`,
    noindex: !loading && !event,
    ogImage: event?.bannerUrl || undefined,
    ogImageAlt: event?.title ? `${event.title} banner` : undefined,
    schemas,
  })

  if (!loading && !error && !event) {
    return (
      <NotFoundView
        title="Event Not Found"
        description="This event may have moved, is still in draft review, or is no longer available."
      />
    )
  }

  return (
    <PageTransition>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {loading && !event && (
          <div className="space-y-6 animate-pulse">
            <div className="h-5 w-44 rounded bg-[var(--pb-surface)]" />
            <div className="h-12 w-2/3 rounded-xl bg-[var(--pb-surface)]" />
            <div className="h-72 w-full rounded-3xl bg-[var(--pb-surface)]" />
          </div>
        )}

        {error && !event && (
          <div className="rounded-3xl border border-rose-200 bg-rose-50/80 p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600" />
            <h1 className="mt-3 font-display text-xl font-bold text-[var(--pb-ink)]">
              Unable to load event details
            </h1>
            <p className="mx-auto mt-2 max-w-lg text-sm text-[var(--pb-muted)]">{error}</p>
            <div className="mt-5 flex justify-center gap-3">
              <Button onClick={refetch} variant="primary" size="sm" className="rounded-full">
                <RefreshCw className="h-4 w-4" />
                Retry
              </Button>
              <Button to="/events/" variant="secondary" size="sm" className="rounded-full">
                Back to Events
              </Button>
            </div>
          </div>
        )}

        {event && <EventDetailContent event={event} isAdminPreview={false} />}
      </div>
    </PageTransition>
  )
}
