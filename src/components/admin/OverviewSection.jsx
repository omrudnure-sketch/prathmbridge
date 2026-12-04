import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Inbox,
  MessageSquare,
  Plus,
  RefreshCw,
} from 'lucide-react'
import { fetchDashboardOverviewStats } from '../../services/coursesService'
import { resolveCourseImageUrl, resolveEventImageUrl } from '../../lib/supabaseClient'
import { formatEventDateRange } from '../../lib/eventMapper'
import { Button } from '../ui/Button'
import { EventStatusBadge } from '../events/EventStatusBadge'
import {
  AdminErrorState,
  AdminPanel,
} from './AdminPrimitives'
import {
  ADMIN_EYEBROW_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  COURSE_STATUS_BADGE_CLASSES,
  ENQUIRY_STATUS_BADGE_CLASSES,
} from './adminStyles'
import { cn } from '../../utils/cn'

function formatShortDate(iso) {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function OverviewSection({
  onNavigateCourses,
  onNavigateAddCourse,
  onNavigateEvents,
  onNavigateAddEvent,
  onNavigateEnquiries,
}) {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [stats, setStats] = useState(null)

  const loadStats = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchDashboardOverviewStats()
      setStats(data)
    } catch (err) {
      setError(err.message || 'Unable to load dashboard statistics.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchDashboardOverviewStats()
      .then((data) => {
        if (!cancelled) {
          setStats(data)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load dashboard statistics.')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)]" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)]"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-72 animate-pulse rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)]" />
          <div className="h-72 animate-pulse rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)]" />
        </div>
      </div>
    )
  }

  if (error && !stats) {
    return (
      <AdminErrorState
        title="Unable to Load Overview Data"
        message={error}
        onRetry={loadStats}
      />
    )
  }

  const courseStats = stats?.courseStats || { total: 0, published: 0, draft: 0 }
  const eventStats = stats?.eventStats || { total: 0, upcoming: 0, completed: 0, draft: 0 }
  const enquiryStats = stats?.enquiryStats || {
    total: 0,
    newCount: 0,
    contacted: 0,
    converted: 0,
  }
  const recentEnquiries = stats?.recentEnquiries || []
  const recentCourses = stats?.recentCourses || []
  const recentEvents = stats?.recentEvents || []

  const summaryGroups = [
    {
      id: 'courses',
      label: 'Courses',
      total: courseStats.total,
      icon: BookOpen,
      actionLabel: 'Manage Courses',
      onAction: onNavigateCourses,
      breakdown: [
        { label: 'Published', value: courseStats.published },
        { label: 'Drafts', value: courseStats.draft },
      ],
    },
    {
      id: 'events',
      label: 'Events & Hackathons',
      total: eventStats.total,
      icon: CalendarDays,
      actionLabel: 'Manage Events',
      onAction: onNavigateEvents,
      breakdown: [
        { label: 'Upcoming', value: eventStats.upcoming },
        { label: 'Completed', value: eventStats.completed },
        { label: 'Drafts', value: eventStats.draft },
      ],
    },
    {
      id: 'enquiries',
      label: 'Student Enquiries',
      total: enquiryStats.total,
      icon: MessageSquare,
      actionLabel: 'Open Inbox',
      onAction: () => onNavigateEnquiries('All'),
      breakdown: [
        { label: 'New', value: enquiryStats.newCount },
        { label: 'Contacted', value: enquiryStats.contacted },
        { label: 'Converted', value: enquiryStats.converted },
      ],
    },
  ]

  return (
    <div className="space-y-6">
      {/* Welcome & Quick Actions Header */}
      <AdminPanel className="p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div>
            <p className={ADMIN_EYEBROW_CLASS}>Live Database Summary</p>
            <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.025em] text-[var(--pb-ink)]">
              Welcome to PrathmBridge Operations
            </h2>
            <p className="mt-1 text-sm text-[var(--pb-muted)]">
              Track courses, manage upcoming events, and respond to incoming student enquiries from live Supabase data.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={loadStats}
              disabled={loading}
              variant="secondary"
              size="sm"
              className="rounded-full"
            >
              <RefreshCw
                className={cn('h-3.5 w-3.5', loading && 'animate-spin')}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </Button>

            {onNavigateAddEvent && (
              <Button
                type="button"
                onClick={onNavigateAddEvent}
                variant="secondary"
                size="sm"
                className="rounded-full"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create Event</span>
              </Button>
            )}

            <Button
              type="button"
              onClick={onNavigateAddCourse}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Course</span>
            </Button>
          </div>
        </div>
      </AdminPanel>

      {/* Consolidated Summary Statistics */}
      <section aria-label="Workspace summary statistics">
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {summaryGroups.map((group) => {
            const Icon = group.icon
            return (
              <AdminPanel key={group.id} className="flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2 text-sm font-medium text-[var(--pb-muted)]">
                      <Icon
                        className="h-4 w-4 text-[var(--pb-brand-text)]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      {group.label}
                    </span>
                    {group.onAction && (
                      <button
                        type="button"
                        onClick={group.onAction}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                      >
                        <span>{group.actionLabel}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <p className="mt-3 font-display text-3xl font-semibold tracking-[-0.03em] tabular-nums text-[var(--pb-ink)]">
                    {group.total}
                  </p>
                </div>

                <div
                  className={cn(
                    'mt-5 grid grid-cols-1 divide-y divide-[var(--pb-border)] border-t border-[var(--pb-border)] pt-4 sm:divide-x sm:divide-y-0',
                    group.breakdown.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
                  )}
                >
                  {group.breakdown.map((item) => (
                    <div key={item.label} className="py-2 first:pt-0 last:pb-0 sm:px-3 sm:py-0 sm:first:pl-0 sm:last:pr-0">
                      <p className="text-xs text-[var(--pb-muted-soft)]">{item.label}</p>
                      <p className="mt-0.5 font-display text-base font-semibold tabular-nums text-[var(--pb-ink)]">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </AdminPanel>
            )
          })}
        </div>
      </section>

      {/* Recent Student Enquiries */}
      <AdminPanel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pb-border)] px-5 py-4 sm:px-6">
          <div>
            <h2 className={ADMIN_SECTION_TITLE_CLASS}>Recent Student Enquiries</h2>
            <p className="text-xs text-[var(--pb-muted)]">
              Latest program enquiries and admissions questions
            </p>
          </div>
          <div className="flex items-center gap-3">
            {enquiryStats.newCount > 0 && (
              <Button
                type="button"
                onClick={() => onNavigateEnquiries('New')}
                variant="secondary"
                size="sm"
                className="rounded-full"
              >
                <Inbox className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                <span>Review New ({enquiryStats.newCount})</span>
              </Button>
            )}
            <button
              type="button"
              onClick={() => onNavigateEnquiries('All')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {recentEnquiries.length === 0 ? (
          <div className="p-8 text-center text-sm text-[var(--pb-muted)]">
            No student enquiries submitted yet.
          </div>
        ) : (
          <ul className="divide-y divide-[var(--pb-border)]">
            {recentEnquiries.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-2 px-5 py-3.5 transition-colors hover:bg-[var(--pb-card-subtle)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-[var(--pb-ink)]">
                    {item.full_name}
                  </p>
                  <p className="truncate text-xs text-[var(--pb-muted)]">
                    {item.course_name} · {item.email}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 sm:block sm:text-right">
                  <span
                    className={cn(
                      'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                      ENQUIRY_STATUS_BADGE_CLASSES[item.status] || ENQUIRY_STATUS_BADGE_CLASSES.New
                    )}
                  >
                    {item.status}
                  </span>
                  <p className="text-[11px] tabular-nums text-[var(--pb-muted-soft)] sm:mt-1">
                    {formatShortDate(item.created_at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </AdminPanel>

      {/* Recent Courses & Recent Events */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Recently Added Courses */}
        <AdminPanel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pb-border)] px-5 py-4 sm:px-6">
            <div>
              <h2 className={ADMIN_SECTION_TITLE_CLASS}>Recent Courses</h2>
              <p className="text-xs text-[var(--pb-muted)]">Latest technical tracks in catalogue</p>
            </div>
            <button
              type="button"
              onClick={onNavigateCourses}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
            >
              <span>Manage Courses</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentCourses.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--pb-muted)]">
              No courses found. Create your first course to get started.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--pb-border)]">
              {recentCourses.map((course) => {
                const imgUrl = resolveCourseImageUrl(course.course_image)
                return (
                  <li
                    key={course.id}
                    className="flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-[var(--pb-card-subtle)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                        {imgUrl ? (
                          <img src={imgUrl} alt="" decoding="async" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--pb-muted-soft)]">
                            <BookOpen className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold text-[var(--pb-ink)]">
                          {course.title}
                        </p>
                        <p className="truncate text-xs text-[var(--pb-muted)]">{course.category}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 sm:block sm:text-right">
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          course.status === 'published'
                            ? COURSE_STATUS_BADGE_CLASSES.published
                            : COURSE_STATUS_BADGE_CLASSES.draft
                        )}
                      >
                        {course.status === 'published' && (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        )}
                        {course.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      <p className="text-[11px] tabular-nums text-[var(--pb-muted-soft)] sm:mt-1">
                        {formatShortDate(course.created_at)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </AdminPanel>

        {/* Recent Events */}
        <AdminPanel className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pb-border)] px-5 py-4 sm:px-6">
            <div>
              <h2 className={ADMIN_SECTION_TITLE_CLASS}>Recent Events</h2>
              <p className="text-xs text-[var(--pb-muted)]">
                Latest hackathons, workshops &amp; challenges
              </p>
            </div>
            {onNavigateEvents && (
              <button
                type="button"
                onClick={onNavigateEvents}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
              >
                <span>Manage Events</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {recentEvents.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--pb-muted)]">
              No events created yet. Host a hackathon or workshop to showcase it here.
            </div>
          ) : (
            <ul className="divide-y divide-[var(--pb-border)]">
              {recentEvents.map((ev) => {
                const bannerUrl = resolveEventImageUrl(ev.banner_url)
                return (
                  <li
                    key={ev.id}
                    className="flex flex-col gap-2.5 px-5 py-3.5 transition-colors hover:bg-[var(--pb-card-subtle)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="h-10 w-16 shrink-0 overflow-hidden rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                        {bannerUrl ? (
                          <img src={bannerUrl} alt="" decoding="async" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[var(--pb-muted-soft)]">
                            <CalendarDays className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-display text-sm font-semibold text-[var(--pb-ink)]">
                          {ev.title}
                        </p>
                        <p className="truncate text-xs text-[var(--pb-muted)]">
                          {ev.category} · {formatEventDateRange(ev.start_date, ev.end_date)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5 sm:block sm:text-right">
                      <EventStatusBadge status={ev.status} />
                      <p className="text-[11px] tabular-nums text-[var(--pb-muted-soft)] sm:mt-1">
                        {formatShortDate(ev.created_at)}
                      </p>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </AdminPanel>
      </div>
    </div>
  )
}
