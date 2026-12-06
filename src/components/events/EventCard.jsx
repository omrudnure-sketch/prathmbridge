import { motion } from 'framer-motion'
import {
  ArrowRight,
  Calendar,
  Clock,
  Globe,
  Images,
  MapPin,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { EventStatusBadge } from './EventStatusBadge'
import {
  formatEventDateRange,
  formatEventDeadline,
  formatEventTimeRange,
} from '../../lib/eventMapper'
import { handleCursorSpotlight } from '../../utils/spotlight'
import { cn } from '../../utils/cn'

function EventBannerImage({ event, className }) {
  if (event.bannerUrl) {
    return (
      <img
        src={event.bannerUrl}
        alt={`${event.title} banner`}
        width={640}
        height={360}
        loading="lazy"
        className={cn(
          'h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]',
          className
        )}
      />
    )
  }

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0f172a] via-[#1e293b] to-[#0c4a6e] p-6 text-center text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, rgba(56,189,248,0.45), transparent 55%)',
        }}
      />
      <span className="relative z-10 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-display text-[11px] font-bold uppercase tracking-[0.12em]">
        {event.category}
      </span>
      <p className="relative z-10 mt-3 line-clamp-2 max-w-xs font-display text-base font-bold text-white/95">
        {event.title}
      </p>
    </div>
  )
}

export function EventCard({ event, variant = 'standard' }) {
  const dateLabel = formatEventDateRange(event.startDate, event.endDate)
  const timeLabel = formatEventTimeRange(event.startTime, event.endTime)
  const deadlineLabel = formatEventDeadline(event.registrationDeadline)
  const locationLabel =
    event.eventMode === 'Online'
      ? 'Online Event'
      : event.venue || (event.eventMode === 'Hybrid' ? 'Hybrid (Venue TBA)' : 'Venue TBA')

  const isFeaturedCard = variant === 'featured'
  const isPastCard = variant === 'past'
  const galleryCount = Array.isArray(event.gallery) ? event.gallery.length : 0
  const resultsCount = Array.isArray(event.results) ? event.results.length : 0

  if (isFeaturedCard) {
    return (
      <motion.article
        onPointerMove={handleCursorSpotlight}
        whileHover={{ y: -4 }}
        transition={{ type: 'spring', stiffness: 360, damping: 26 }}
        style={{ boxShadow: 'var(--pb-card-shadow)' }}
        className="cursor-spotlight-card group relative overflow-hidden rounded-3xl border border-[var(--pb-brand-border)] bg-[var(--pb-card)] p-5 sm:p-6 transition-all duration-300"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 left-0 h-[3px] bg-gradient-to-r from-[#2563EB] via-[#38BDF8] to-[#06B6D4]"
        />

        <div className="grid gap-6 lg:grid-cols-[1.05fr_1.35fr] lg:items-center">
          <Link
            to={`/events/${event.slug}/`}
            state={{ event }}
            className="block overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]"
            aria-label={`View details for ${event.title}`}
          >
            <div className="aspect-[16/10] w-full overflow-hidden">
              <EventBannerImage event={event} />
            </div>
          </Link>

          <div className="flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-2.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--pb-brand-text)]">
                <Sparkles className="h-3 w-3" />
                Featured
              </span>
              <span className="rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-0.5 font-display text-[11px] font-semibold text-[var(--pb-eyebrow)]">
                {event.category}
              </span>
              <EventStatusBadge status={event.status} />
            </div>

            <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-[var(--pb-ink)] transition-colors group-hover:text-[var(--pb-brand-text)]">
              <Link to={`/events/${event.slug}/`} state={{ event }}>
                {event.title}
              </Link>
            </h3>

            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[var(--pb-muted)]">
              {event.shortDescription}
            </p>

            <div className="mt-4 grid gap-2 text-xs text-[var(--pb-muted)] sm:grid-cols-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" />
                <span className="font-medium text-[var(--pb-ink)]">{dateLabel}</span>
              </div>
              <div className="flex items-center gap-2">
                {event.eventMode === 'Online' ? (
                  <Globe className="h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" />
                ) : (
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" />
                )}
                <span className="truncate">
                  {event.eventMode} · {locationLabel}
                </span>
              </div>
              {deadlineLabel && (
                <div className="flex items-center gap-2 sm:col-span-2">
                  <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Reg. deadline:{' '}
                    <strong className="font-semibold text-[var(--pb-ink)]">{deadlineLabel}</strong>
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Button
                to={`/events/${event.slug}/`}
                state={{ event }}
                variant="primary"
                size="sm"
                className="rounded-full group/btn"
              >
                View Details
                <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
              </Button>
            </div>
          </div>
        </div>
      </motion.article>
    )
  }

  return (
    <motion.article
      onPointerMove={handleCursorSpotlight}
      whileHover={{ y: -5 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      style={{ boxShadow: 'var(--pb-card-shadow)' }}
      className="cursor-spotlight-card group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-5 transition-all duration-300 hover:border-[var(--pb-brand-border)]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 left-0 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-[#0284C7] via-[#38BDF8] to-[#14B8A6] transition-transform duration-300 ease-out group-hover:scale-x-100"
      />

      <Link
        to={`/events/${event.slug}/`}
        state={{ event }}
        className="block overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]"
        aria-label={`View details for ${event.title}`}
      >
        <div className="aspect-[16/9] w-full overflow-hidden">
          <EventBannerImage event={event} />
        </div>
      </Link>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-0.5 font-display text-[10.5px] font-bold uppercase tracking-[0.11em] text-[var(--pb-eyebrow)]">
            {event.category}
          </span>
          <EventStatusBadge status={event.status} />
        </div>

        <h3 className="mt-3 font-display text-lg font-bold tracking-tight text-[var(--pb-ink)] transition-colors group-hover:text-[var(--pb-brand-text)]">
          <Link to={`/events/${event.slug}/`} state={{ event }}>
            {event.title}
          </Link>
        </h3>

        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--pb-muted)]">
          {event.shortDescription}
        </p>

        <div className="mt-4 space-y-1.5 border-t border-[var(--pb-border)] pt-3.5 text-xs text-[var(--pb-muted)]">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
            <span className="font-medium text-[var(--pb-ink)]">
              {dateLabel}
              {timeLabel ? ` · ${timeLabel}` : ''}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {event.eventMode === 'Online' ? (
              <Globe className="h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
            )}
            <span className="truncate">
              {event.eventMode}
              {locationLabel && event.eventMode !== 'Online' ? ` · ${locationLabel}` : ''}
            </span>
          </div>

          {!isPastCard && event.teamSize && (
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]" />
              <span className="truncate">Team: {event.teamSize}</span>
            </div>
          )}

          {!isPastCard && deadlineLabel && (
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
              <span className="truncate">Apply by {deadlineLabel}</span>
            </div>
          )}

          {isPastCard && (resultsCount > 0 || galleryCount > 0) && (
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              {resultsCount > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <Trophy className="h-3.5 w-3.5" />
                  {resultsCount} Winner{resultsCount === 1 ? '' : 's'}
                </span>
              )}
              {galleryCount > 0 && (
                <span className="inline-flex items-center gap-1 font-medium text-[var(--pb-brand-text)]">
                  <Images className="h-3.5 w-3.5" />
                  {galleryCount} Photo{galleryCount === 1 ? '' : 's'}
                </span>
              )}
            </div>
          )}
        </div>

        {event.technologies.length > 0 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            {event.technologies.slice(0, 3).map((tech) => (
              <span
                key={tech}
                className="rounded-md border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--pb-muted)]"
              >
                {tech}
              </span>
            ))}
            {event.technologies.length > 3 && (
              <span className="rounded-md px-1.5 py-0.5 text-[11px] font-medium text-[var(--pb-muted)]">
                +{event.technologies.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="mt-5 pt-2">
        <Button
          to={`/events/${event.slug}/`}
          state={{ event }}
          variant="secondary"
          size="sm"
          className="w-full rounded-full group/btn"
        >
          {isPastCard ? 'View Recap & Details' : 'View Details'}
          <ArrowRight className="h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
        </Button>
      </div>
    </motion.article>
  )
}
