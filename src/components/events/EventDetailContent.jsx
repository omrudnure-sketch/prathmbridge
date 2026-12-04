import { useEffect, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Globe,
  HelpCircle,
  Images,
  Info,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { EventStatusBadge } from './EventStatusBadge'
import { Button } from '../ui/Button'
import { useDialogA11y } from '../../hooks/useDialogA11y'
import {
  formatEventDateRange,
  formatEventDeadline,
  formatEventTimeRange,
  getRegistrationAvailability,
} from '../../lib/eventMapper'
import { cn } from '../../utils/cn'

function TextParagraphs({ text, className }) {
  const blocks = String(text || '')
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)

  if (blocks.length === 0) return null

  return (
    <div className={cn('space-y-3', className)}>
      {blocks.map((block, index) => (
        <p key={index} className="whitespace-pre-line text-sm leading-relaxed text-[var(--pb-muted)] sm:text-[15px]">
          {block}
        </p>
      ))}
    </div>
  )
}

export function EventDetailContent({ event, isAdminPreview = false }) {
  const faqBaseId = useId()
  const lightboxRef = useRef(null)
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const [lightboxIndex, setLightboxIndex] = useState(null)

  const gallery = isAdminPreview
    ? event.gallery || []
    : (event.gallery || []).filter((g) => g.isPublished)

  const results = isAdminPreview
    ? event.results || []
    : (event.results || []).filter((r) => r.isPublished)

  const showOutcomes = isAdminPreview || Boolean(event.outcomes?.isPublished)
  const highlights = showOutcomes ? event.outcomes?.highlights || [] : []
  const resultsSummary = showOutcomes ? event.outcomes?.resultsSummary || '' : ''
  const resourceLinks = showOutcomes ? event.outcomes?.resourceLinks || [] : []

  const hasOutcomesBlock =
    highlights.length > 0 ||
    Boolean(resultsSummary) ||
    results.length > 0 ||
    resourceLinks.length > 0

  const dateLabel = formatEventDateRange(event.startDate, event.endDate)
  const timeLabel = formatEventTimeRange(event.startTime, event.endTime)
  const deadlineLabel = formatEventDeadline(event.registrationDeadline)
  const regState = getRegistrationAvailability(event)

  const isLightboxOpen = lightboxIndex !== null && Boolean(gallery[lightboxIndex])

  useDialogA11y({
    isOpen: isLightboxOpen,
    containerRef: lightboxRef,
    onClose: () => setLightboxIndex(null),
  })

  useEffect(() => {
    if (!isLightboxOpen || gallery.length <= 1) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % gallery.length))
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + gallery.length) % gallery.length
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isLightboxOpen, gallery.length])

  return (
    <div className="space-y-10">
      {isAdminPreview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-blue-900">
          <div className="flex items-center gap-2 font-medium">
            <Info className="h-4 w-4 shrink-0 text-blue-600" />
            <span>
              <strong>Admin Preview Mode:</strong> Showing current draft fields, unpublished items,
              and public layout preview before publishing.
            </span>
          </div>
          <EventStatusBadge status={event.status} />
        </div>
      )}

      {/* Hero Header */}
      <div className="space-y-6">
        {!isAdminPreview && (
          <Link
            to="/events"
            className="inline-flex items-center gap-2 text-sm font-medium text-[var(--pb-muted)] transition-colors hover:text-[var(--pb-ink)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Events &amp; Hackathons
          </Link>
        )}

        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.85fr] lg:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3 py-1 font-display text-xs font-bold uppercase tracking-[0.1em] text-[var(--pb-eyebrow)]">
                {event.category}
              </span>
              <span className="rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1 font-display text-xs font-semibold text-[var(--pb-ink)]">
                {event.eventMode}
              </span>
              <EventStatusBadge status={event.status} />
              {event.isFeatured && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-2.5 py-0.5 font-display text-xs font-semibold text-[var(--pb-brand-text)]">
                  <Sparkles className="h-3 w-3" />
                  Featured
                </span>
              )}
            </div>

            <h1 className="mt-4 break-words font-display text-3xl font-bold tracking-tight text-[var(--pb-ink)] sm:text-4xl">
              {event.title}
            </h1>

            <p className="mt-3 text-base leading-relaxed text-[var(--pb-muted)]">
              {event.shortDescription}
            </p>

            {/* Primary CTA */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {regState.isOpen ? (
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#111318] px-6 py-3 font-display text-sm font-semibold text-white shadow-sm transition hover:bg-[#262b36]"
                >
                  Register Now
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-5 py-2.5 font-display text-sm font-semibold text-[var(--pb-muted)]">
                  {regState.label}
                </span>
              )}

              {deadlineLabel && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
                  <Clock className="h-3.5 w-3.5" />
                  Registration deadline: {deadlineLabel}
                </span>
              )}
            </div>

            {event.technologies?.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {event.technologies.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--pb-ink)]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right Key Details Card */}
          <div
            style={{ boxShadow: 'var(--pb-card-shadow)' }}
            className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-5 sm:p-6"
          >
            {event.bannerUrl && (
              <div className="mb-5 overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                <img
                  src={event.bannerUrl}
                  alt={`${event.title} banner`}
                  decoding="async"
                  className="aspect-[16/9] w-full object-cover"
                />
              </div>
            )}

            <h2 className="font-display text-sm font-bold uppercase tracking-[0.1em] text-[var(--pb-eyebrow)]">
              Event Snapshot
            </h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <dt className="text-xs text-[var(--pb-muted)]">Dates</dt>
                  <dd className="break-words font-medium text-[var(--pb-ink)]">{dateLabel}</dd>
                </div>
              </div>

              {timeLabel && (
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Schedule Time</dt>
                    <dd className="break-words font-medium text-[var(--pb-ink)]">{timeLabel}</dd>
                  </div>
                </div>
              )}

              {(event.venue || event.eventMode !== 'Online') && (
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Venue</dt>
                    <dd className="break-words font-medium text-[var(--pb-ink)]">
                      {event.venue || 'To be announced'}
                    </dd>
                  </div>
                </div>
              )}

              {event.onlineDetails && (
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Online / Access Details</dt>
                    <dd className="break-all font-medium text-[var(--pb-ink)]">
                      {event.onlineDetails}
                    </dd>
                  </div>
                </div>
              )}

              {event.eligibility && (
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Eligibility</dt>
                    <dd className="break-words font-medium text-[var(--pb-ink)]">{event.eligibility}</dd>
                  </div>
                </div>
              )}

              {event.teamSize && (
                <div className="flex items-start gap-3">
                  <Users className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Team Size</dt>
                    <dd className="break-words font-medium text-[var(--pb-ink)]">{event.teamSize}</dd>
                  </div>
                </div>
              )}

              {event.organiser && (
                <div className="flex items-start gap-3">
                  <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Organiser</dt>
                    <dd className="break-words font-medium text-[var(--pb-ink)]">{event.organiser}</dd>
                  </div>
                </div>
              )}

              {event.contactInformation && (
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <dt className="text-xs text-[var(--pb-muted)]">Contact</dt>
                    <dd className="break-all font-medium text-[var(--pb-ink)]">
                      {event.contactInformation}
                    </dd>
                  </div>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>

      {/* Main Content Sections */}
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Overview */}
          <section className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
              About This Event
            </h2>
            <TextParagraphs text={event.description} className="mt-4" />
          </section>

          {/* Schedule */}
          {event.schedule?.length > 0 && (
            <section className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                Event Schedule
              </h2>
              <ol className="mt-5 space-y-4">
                {event.schedule.map((item, idx) => (
                  <li
                    key={item.id || idx}
                    className="relative rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--pb-brand-text)]">
                      {item.day && (
                        <span className="rounded-full border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-2.5 py-0.5">
                          {item.day}
                        </span>
                      )}
                      {item.time && (
                        <span className="font-mono text-[var(--pb-muted)]">{item.time}</span>
                      )}
                    </div>
                    <h3 className="mt-2 font-display text-base font-bold text-[var(--pb-ink)]">
                      {item.title}
                    </h3>
                    {item.description && (
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--pb-muted)]">
                        {item.description}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Rules & Guidelines */}
          {event.rules && (
            <section className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
              <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                Rules &amp; Guidelines
              </h2>
              <TextParagraphs text={event.rules} className="mt-4" />
            </section>
          )}

          {/* Post-Event Outcomes, Winners & Resources */}
          {hasOutcomesBlock && (
            <section className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Trophy className="h-5 w-5 text-amber-500" />
                  <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                    Highlights, Results &amp; Outcomes
                  </h2>
                </div>
                {isAdminPreview && !event.outcomes?.isPublished && (
                  <span className="rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Outcomes Unpublished
                  </span>
                )}
              </div>

              {resultsSummary && <TextParagraphs text={resultsSummary} className="mt-4" />}

              {highlights.length > 0 && (
                <div className="mt-5">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--pb-eyebrow)]">
                    Key Highlights
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {highlights.map((highlight, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-sm text-[var(--pb-muted)]">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {results.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--pb-eyebrow)]">
                    Winners &amp; Recognitions
                  </h3>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {results.map((res, idx) => (
                      <div
                        key={res.id || idx}
                        className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                            <Award className="h-3.5 w-3.5" />
                            {res.position}
                          </span>
                          {isAdminPreview && !res.isPublished && (
                            <span className="text-[10px] font-semibold uppercase text-amber-700">
                              Draft Result
                            </span>
                          )}
                        </div>
                        <p className="mt-2 font-display text-base font-bold text-[var(--pb-ink)]">
                          {res.winnerName}
                        </p>
                        {res.description && (
                          <p className="mt-1 text-xs leading-relaxed text-[var(--pb-muted)]">
                            {res.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {resourceLinks.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--pb-eyebrow)]">
                    Resources &amp; Certificates
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {resourceLinks.map((resLink, idx) => (
                      <a
                        key={resLink.id || idx}
                        href={resLink.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-4 py-2 text-xs font-semibold text-[var(--pb-brand-text)] transition hover:opacity-90"
                      >
                        {resLink.label}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Gallery */}
          {gallery.length > 0 && (
            <section className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <Images className="h-5 w-5 text-[var(--pb-brand-text)]" />
                <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                  Event Gallery
                </h2>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                {gallery.map((item, idx) => (
                  <button
                    key={item.id || idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="group relative overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden">
                      <img
                        src={item.imageUrl}
                        alt={item.caption || `${event.title} photo ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                    {isAdminPreview && !item.isPublished && (
                      <span className="absolute top-2.5 right-2.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 shadow">
                        Unpublished Photo
                      </span>
                    )}
                    {item.caption && (
                      <p className="border-t border-[var(--pb-border)] px-3.5 py-2.5 text-xs text-[var(--pb-muted)]">
                        {item.caption}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* FAQs */}
          {event.faqs?.length > 0 && (
            <section className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
              <div className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5 text-[var(--pb-brand-text)]" />
                <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="mt-5 space-y-3">
                {event.faqs.map((faq, idx) => {
                  const isOpen = openFaqIndex === idx
                  const answerId = `${faqBaseId}-faq-${idx}`
                  return (
                    <div
                      key={faq.id || idx}
                      className="overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={answerId}
                        onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
                      >
                        <span className="font-display text-sm font-bold text-[var(--pb-ink)]">
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={cn(
                            'h-4 w-4 shrink-0 text-[var(--pb-muted)] transition-transform duration-200',
                            isOpen && 'rotate-180'
                          )}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div
                          id={answerId}
                          className="border-t border-[var(--pb-border)] px-4 py-3 text-sm leading-relaxed text-[var(--pb-muted)]"
                        >
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Sticky Registration & Important Info Rail */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <div className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6">
            <h2 className="font-display text-base font-bold text-[var(--pb-ink)]">
              Important Participation Details
            </h2>
            <ul className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--pb-muted)]">
              <li className="flex items-start gap-2.5">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" />
                <span>
                  <strong className="text-[var(--pb-ink)]">Dates:</strong> {dateLabel}
                </span>
              </li>
              {deadlineLabel && (
                <li className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    <strong className="text-[var(--pb-ink)]">Deadline:</strong> {deadlineLabel}
                  </span>
                </li>
              )}
              <li className="flex items-start gap-2.5">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" />
                <span>
                  <strong className="text-[var(--pb-ink)]">Format:</strong> {event.eventMode}
                </span>
              </li>
              {event.eligibility && (
                <li className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-brand-text)]" />
                  <span>
                    <strong className="text-[var(--pb-ink)]">Eligibility:</strong>{' '}
                    {event.eligibility}
                  </span>
                </li>
              )}
            </ul>

            <div className="mt-5">
              {regState.isOpen ? (
                <a
                  href={event.registrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#111318] px-5 py-3 font-display text-sm font-semibold text-white transition hover:bg-[#262b36]"
                >
                  Register Now
                  <ExternalLink className="h-4 w-4" />
                </a>
              ) : (
                <Button disabled variant="secondary" className="w-full rounded-full opacity-80">
                  {regState.label}
                </Button>
              )}
            </div>
          </div>

          {!isAdminPreview && (
            <div className="rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-6">
              <p className="font-display text-sm font-bold text-[var(--pb-ink)]">
                Need help or team clarifications?
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--pb-muted)]">
                {event.contactInformation
                  ? `Reach the event team directly: ${event.contactInformation}`
                  : 'Questions about participation? Connect with our student team.'}
              </p>
              <Button to="/contact" variant="secondary" size="sm" className="mt-4 w-full rounded-full">
                Contact PrathmBridge
              </Button>
            </div>
          )}
        </aside>
      </div>

      {/* Lightbox Modal */}
      {isLightboxOpen && (
        <div
          ref={lightboxRef}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label="Gallery image viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-sm"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close gallery viewer"
              className="absolute top-3 right-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-950/80 text-white hover:bg-slate-900 cursor-pointer"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <img
              src={gallery[lightboxIndex].imageUrl}
              alt={gallery[lightboxIndex].caption || `${event.title} photo`}
              decoding="async"
              className="max-h-[78vh] w-full object-contain"
            />

            <div className="flex items-center justify-between gap-4 border-t border-white/10 px-4 py-3 text-xs text-slate-200">
              <span className="truncate">
                {gallery[lightboxIndex].caption || `Image ${lightboxIndex + 1} of ${gallery.length}`}
              </span>
              {gallery.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) => (prev - 1 + gallery.length) % gallery.length)
                    }
                    aria-label="Previous image"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setLightboxIndex((prev) => (prev + 1) % gallery.length)}
                    aria-label="Next image"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 hover:bg-white/10 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
