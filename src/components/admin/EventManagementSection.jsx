import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import {
  EVENT_CATEGORIES,
  EVENT_STATUSES,
  UPCOMING_EVENT_STATUSES,
} from '../../constants/events'
import {
  clearEventDraft,
  formatSavedTimeLabel,
  readEventDraft,
} from '../../lib/eventDraftStorage'
import {
  formatEventDateRange,
  getSuggestedStatusFromDates,
} from '../../lib/eventMapper'
import { validateEventForm } from '../../lib/eventValidation'
import {
  deleteEventById,
  fetchAdminEventById,
  fetchAdminEvents,
  updateEventStatus,
} from '../../services/eventsService'
import { Button } from '../ui/Button'
import { EventStatusBadge } from '../events/EventStatusBadge'
import {
  AdminEmptyState,
  AdminLoadingState,
  AdminNotice,
  AdminPanel,
} from './AdminPrimitives'
import {
  ADMIN_EYEBROW_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  adminFilterClass,
} from './adminStyles'
import { ConfirmDialog } from './ConfirmDialog'
import { EventFormEditor } from './EventFormEditor'
import { EventPreviewModal } from './EventPreviewModal'
import { cn } from '../../utils/cn'

export function EventManagementSection({
  adminUserId = null,
  requestedMode = null,
  requestedEventId = null,
  onChangeEditorRoute,
}) {
  const [events, setEvents] = useState([])
  const [directEditEvent, setDirectEditEvent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateScopeFilter, setDateScopeFilter] = useState('All')
  const [todayIso] = useState(() => new Date().toISOString().slice(0, 10))

  const [previewEvent, setPreviewEvent] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [statusBusyId, setStatusBusyId] = useState(null)
  const [localNewDraftRefreshKey, setLocalNewDraftRefreshKey] = useState(0)
  const [discardBannerConfirm, setDiscardBannerConfirm] = useState(false)

  const localNewDraft = useMemo(() => {
    void localNewDraftRefreshKey
    return readEventDraft(adminUserId, 'new')
  }, [adminUserId, localNewDraftRefreshKey])

  const loadEvents = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [data, direct] = await Promise.all([
        fetchAdminEvents(),
        requestedMode === 'edit' && requestedEventId
          ? fetchAdminEventById(requestedEventId)
          : Promise.resolve(null),
      ])
      setEvents(data)
      if (direct) setDirectEditEvent(direct)
    } catch (err) {
      setError(err.message || 'Unable to load events.')
    } finally {
      setLoading(false)
    }
  }, [requestedMode, requestedEventId])

  useEffect(() => {
    let cancelled = false
    async function init() {
      try {
        const [data, direct] = await Promise.all([
          fetchAdminEvents(),
          requestedMode === 'edit' && requestedEventId
            ? fetchAdminEventById(requestedEventId)
            : Promise.resolve(null),
        ])
        if (!cancelled) {
          setEvents(data)
          if (direct) setDirectEditEvent(direct)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Unable to load events.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }
    init()
    return () => {
      cancelled = true
    }
  }, [requestedMode, requestedEventId])

  const editingTargetEvent = useMemo(() => {
    if (requestedMode !== 'edit' || !requestedEventId) return null
    return (
      events.find((e) => e.id === requestedEventId) ||
      (directEditEvent?.id === requestedEventId ? directEditEvent : null)
    )
  }, [requestedMode, requestedEventId, events, directEditEvent])

  const categoryOptions = useMemo(() => {
    const custom = events
      .map((e) => e.category)
      .filter((c) => c && !EVENT_CATEGORIES.includes(c))
    return ['All', ...EVENT_CATEGORIES, ...new Set(custom)]
  }, [events])

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()

    return events.filter((ev) => {
      if (q && !ev.title.toLowerCase().includes(q) && !ev.slug.toLowerCase().includes(q)) {
        return false
      }
      if (categoryFilter !== 'All' && ev.category !== categoryFilter) {
        return false
      }
      if (statusFilter !== 'All' && ev.status !== statusFilter) {
        return false
      }
      if (dateScopeFilter === 'upcoming_dates') {
        const effectiveEnd = ev.endDate || ev.startDate
        if (effectiveEnd && effectiveEnd < todayIso) return false
      } else if (dateScopeFilter === 'past_dates') {
        const effectiveEnd = ev.endDate || ev.startDate
        if (!effectiveEnd || effectiveEnd >= todayIso) return false
      }
      return true
    })
  }, [events, searchQuery, categoryFilter, statusFilter, dateScopeFilter, todayIso])

  const stats = useMemo(
    () => ({
      total: events.length,
      upcoming: events.filter((e) => UPCOMING_EVENT_STATUSES.includes(e.status)).length,
      drafts: events.filter((e) => e.status === 'Draft').length,
      completed: events.filter((e) => e.status === 'Completed').length,
    }),
    [events]
  )

  const handleStatusChange = async (ev, nextStatus) => {
    if (nextStatus !== 'Draft') {
      const check = validateEventForm({
        title: ev.title,
        slug: ev.slug,
        short_description: ev.shortDescription,
        description: ev.description,
        category: ev.category,
        event_mode: ev.eventMode,
        status: nextStatus,
        start_date: ev.startDate,
        end_date: ev.endDate,
        start_time: ev.startTime,
        end_time: ev.endTime,
        registration_deadline: ev.registrationDeadline,
        registration_url: ev.rawRegistrationUrl,
        venue: ev.venue,
        online_details: ev.onlineDetails,
        organiser: ev.organiser,
        contact_information: ev.contactInformation,
        eligibility: ev.eligibility,
        team_size: ev.teamSize,
        rules: ev.rules,
        schedule: ev.schedule,
        faqs: ev.faqs,
        results: ev.results,
        resource_links: ev.outcomes?.resourceLinks || [],
      })
      if (!check.valid) {
        setError(
          `Draft "${ev.title}" is missing required fields (e.g., start date or description). Opening editor so you can complete them before publishing.`
        )
        onChangeEditorRoute('edit', ev.id)
        return
      }
    }

    setStatusBusyId(ev.id)
    setError('')
    setFeedback('')
    try {
      const updated = await updateEventStatus(ev.id, nextStatus)
      setEvents((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      setFeedback(`Updated "${updated.title}" status to ${updated.status}.`)
    } catch (err) {
      setError(err.message || 'Failed to update status.')
    } finally {
      setStatusBusyId(null)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setDeleteError('')
    setError('')
    setFeedback('')
    try {
      await deleteEventById(deleteTarget)
      clearEventDraft(adminUserId, deleteTarget.id)
      setEvents((prev) => prev.filter((item) => item.id !== deleteTarget.id))
      setFeedback(`Deleted event "${deleteTarget.title}".`)
      setDeleteTarget(null)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete event.')
    } finally {
      setDeleting(false)
    }
  }

  const handleDraftSaved = useCallback(
    (savedEvent, wasAlreadyInDb) => {
      setEvents((prev) => {
        const exists = prev.some((item) => item.id === savedEvent.id)
        if (exists) {
          return prev.map((item) => (item.id === savedEvent.id ? savedEvent : item))
        }
        return [savedEvent, ...prev]
      })
      setDirectEditEvent(savedEvent)
      setLocalNewDraftRefreshKey((k) => k + 1)

      if (!wasAlreadyInDb && requestedMode === 'create' && savedEvent?.id) {
        onChangeEditorRoute('edit', savedEvent.id, { replace: true })
      }
    },
    [onChangeEditorRoute, requestedMode]
  )

  const handlePublishedOrSavedAndExit = useCallback(
    (savedEvent, wasEditing) => {
      setEvents((prev) => {
        const exists = prev.some((item) => item.id === savedEvent.id)
        if (exists) {
          return prev.map((item) => (item.id === savedEvent.id ? savedEvent : item))
        }
        return [savedEvent, ...prev]
      })
      setLocalNewDraftRefreshKey((k) => k + 1)
      onChangeEditorRoute(null, null, { replace: true })
      setFeedback(
        savedEvent.status === 'Draft'
          ? `Saved draft "${savedEvent.title}".`
          : wasEditing
            ? `Published updates for "${savedEvent.title}".`
            : `Published event "${savedEvent.title}".`
      )
    },
    [onChangeEditorRoute]
  )

  const handleDraftDiscarded = useCallback(
    (deletedEventId = null, discardedTitle = '') => {
      if (deletedEventId) {
        setEvents((prev) => prev.filter((item) => item.id !== deletedEventId))
      }
      setLocalNewDraftRefreshKey((k) => k + 1)
      onChangeEditorRoute(null, null, { replace: true })
      setFeedback(
        discardedTitle ? `Discarded draft "${discardedTitle}".` : 'Draft discarded.'
      )
    },
    [onChangeEditorRoute]
  )

  const handleBackFromEditor = useCallback(() => {
    setLocalNewDraftRefreshKey((k) => k + 1)
    onChangeEditorRoute(null, null, { replace: true })
  }, [onChangeEditorRoute])

  if (requestedMode === 'create') {
    return (
      <EventFormEditor
        key="create-event"
        event={null}
        adminUserId={adminUserId}
        onDraftSaved={handleDraftSaved}
        onSaved={handlePublishedOrSavedAndExit}
        onDiscarded={handleDraftDiscarded}
        onCancel={handleBackFromEditor}
      />
    )
  }

  if (requestedMode === 'edit' && requestedEventId) {
    if (loading && !editingTargetEvent) {
      return <AdminLoadingState label="Loading saved draft & event data..." />
    }

    if (!editingTargetEvent) {
      return (
        <AdminPanel className="p-8 text-center">
          <AlertCircle className="mx-auto h-7 w-7 text-amber-600" />
          <h3 className="mt-3 font-display text-base font-semibold text-[var(--pb-ink)]">
            Draft or event not found
          </h3>
          <p className="mt-1 text-sm text-[var(--pb-muted)]">
            This event may have been deleted or discarded.
          </p>
          <div className="mt-5">
            <Button
              type="button"
              onClick={handleBackFromEditor}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              Back to Events
            </Button>
          </div>
        </AdminPanel>
      )
    }

    return (
      <EventFormEditor
        key={`edit-event-${editingTargetEvent.id}`}
        event={editingTargetEvent}
        adminUserId={adminUserId}
        onDraftSaved={handleDraftSaved}
        onSaved={handlePublishedOrSavedAndExit}
        onDiscarded={handleDraftDiscarded}
        onCancel={handleBackFromEditor}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Unified Header, Segmented Stats & Search Controls */}
      <AdminPanel className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--pb-border)] p-6">
          <div>
            <p className={ADMIN_EYEBROW_CLASS}>Events &amp; Hackathons</p>
            <h2 className={cn(ADMIN_SECTION_TITLE_CLASS, 'mt-1')}>
              Publish Workshops, Hackathons &amp; Challenges
            </h2>
            <p className="mt-0.5 text-sm text-[var(--pb-muted)]">
              Manage schedules, registration links, winners, and photo galleries across cohorts.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={loadEvents}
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

            <Button
              type="button"
              onClick={() => onChangeEditorRoute('create')}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create Event</span>
            </Button>
          </div>
        </div>

        {/* Integrated 4-Column Metric Strip */}
        <div className="grid grid-cols-2 border-b border-[var(--pb-border)] sm:grid-cols-4">
          {[
            { label: 'Total Events', value: stats.total },
            { label: 'Active & Upcoming', value: stats.upcoming },
            { label: 'Drafts', value: stats.drafts },
            { label: 'Completed Recaps', value: stats.completed },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className={cn(
                'px-4 py-4 sm:px-6',
                idx === 0 && 'border-r border-b border-[var(--pb-border)] sm:border-b-0 sm:border-r',
                idx === 1 && 'border-b border-[var(--pb-border)] sm:border-b-0 sm:border-r',
                idx === 2 && 'border-r border-[var(--pb-border)] sm:border-r'
              )}
            >
              <p className="text-xs font-medium text-[var(--pb-muted-soft)]">{stat.label}</p>
              <p className="mt-1 font-display text-2xl font-semibold tracking-[-0.025em] tabular-nums text-[var(--pb-ink)]">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Search & Filters */}
        <div className="bg-[var(--pb-card-subtle)] p-4 sm:px-6">
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
            <div className="relative min-w-0">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events by title..."
                aria-label="Search events"
                className={adminFilterClass('w-full bg-[var(--pb-card)] pl-10')}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className={adminFilterClass('w-full min-w-0 bg-[var(--pb-card)]')}
            >
              {categoryOptions.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'All' ? 'All Categories' : cat}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className={adminFilterClass('w-full min-w-0 bg-[var(--pb-card)]')}
            >
              <option value="All">All Statuses</option>
              {EVENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              value={dateScopeFilter}
              onChange={(e) => setDateScopeFilter(e.target.value)}
              aria-label="Filter by date range"
              className={adminFilterClass('w-full min-w-0 bg-[var(--pb-card)]')}
            >
              <option value="All">All Dates</option>
              <option value="upcoming_dates">Current &amp; Future Dates</option>
              <option value="past_dates">Past Dates</option>
            </select>
          </div>
        </div>
      </AdminPanel>

      {/* Unsaved Local Draft Resume Banner */}
      {localNewDraft && (
        <AdminNotice
          type="info"
          message={
            <span>
              <strong className="inline-flex items-center gap-1.5 font-semibold">
                <FileEdit className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                Saved Draft in Progress:
              </strong>{' '}
              {localNewDraft.values?.title?.trim() || 'Untitled New Event'}
              {localNewDraft.savedAt
                ? ` (auto-saved at ${formatSavedTimeLabel(localNewDraft.savedAt)})`
                : ''}
            </span>
          }
          action={
            <div className="flex items-center gap-2">
              <Button
                type="button"
                onClick={() => onChangeEditorRoute('create')}
                variant="primary"
                size="sm"
                className="rounded-full"
              >
                Resume Draft
              </Button>
              <Button
                type="button"
                onClick={() => setDiscardBannerConfirm(true)}
                variant="secondary"
                size="sm"
                className="rounded-full"
              >
                Discard
              </Button>
            </div>
          }
        />
      )}

      <AdminNotice type="success" message={feedback} onDismiss={() => setFeedback('')} />
      <AdminNotice
        type="error"
        message={error}
        action={
          error ? (
            <Button
              type="button"
              onClick={loadEvents}
              variant="secondary"
              size="sm"
              className="rounded-full"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </Button>
          ) : null
        }
      />

      {/* Table / Responsive Mobile Cards / Empty State */}
      {loading && events.length === 0 ? (
        <AdminLoadingState label="Loading events..." />
      ) : filteredEvents.length === 0 ? (
        <AdminEmptyState
          icon={CalendarDays}
          title={events.length === 0 ? 'No events created yet' : 'No matching events found'}
          description={
            events.length === 0
              ? 'Create your first hackathon, workshop, or webinar to publish on the public site.'
              : 'Adjust your search query or filters to view other events.'
          }
          action={
            events.length === 0 ? (
              <Button
                type="button"
                onClick={() => onChangeEditorRoute('create')}
                variant="primary"
                size="sm"
                className="rounded-full"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Create First Event</span>
              </Button>
            ) : null
          }
        />
      ) : (
        <AdminPanel className="overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pb-muted-soft)]">
                <tr>
                  <th className="px-6 py-3.5">Event</th>
                  <th className="px-4 py-3.5">Category &amp; Mode</th>
                  <th className="px-4 py-3.5">Schedule</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pb-border)]">
                {filteredEvents.map((ev) => {
                  const advisory = getSuggestedStatusFromDates(ev)
                  const isBusy = statusBusyId === ev.id
                  const isDraft = ev.status === 'Draft'

                  return (
                    <tr
                      key={ev.id}
                      className="transition-colors hover:bg-[var(--pb-card-subtle)]"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3.5">
                          {ev.bannerUrl ? (
                            <img
                              src={ev.bannerUrl}
                              alt=""
                              className="h-11 w-16 shrink-0 rounded-lg border border-[var(--pb-border)] object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-muted-soft)]">
                              <CalendarDays className="h-4 w-4" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-display font-semibold text-[var(--pb-ink)]">
                                {ev.title}
                              </p>
                              {ev.isFeatured && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] px-2 py-0.5 text-[10px] font-semibold text-[var(--pb-brand-text)]">
                                  <Sparkles className="h-2.5 w-2.5" />
                                  Featured
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-[var(--pb-muted-soft)]">
                              /events/{ev.slug}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-4 text-xs">
                        <p className="font-semibold text-[var(--pb-ink)]">{ev.category}</p>
                        <p className="mt-0.5 text-[var(--pb-muted)]">{ev.eventMode}</p>
                      </td>

                      <td className="px-4 py-4 text-xs">
                        <p className="font-medium tabular-nums text-[var(--pb-ink)]">
                          {formatEventDateRange(ev.startDate, ev.endDate)}
                        </p>
                        {ev.results.length > 0 || ev.gallery.length > 0 ? (
                          <p className="mt-0.5 text-[11px] tabular-nums text-[var(--pb-muted)]">
                            {ev.results.length} winners · {ev.gallery.length} photos
                          </p>
                        ) : null}
                      </td>

                      <td className="px-4 py-4">
                        <div className="space-y-1.5">
                          <EventStatusBadge status={ev.status} />
                          {advisory && (
                            <p className="text-[11px] text-[var(--pb-brand-text)]">
                              Hint: {advisory.suggestedStatus}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewEvent(ev)}
                            title="Preview event"
                            className="inline-flex items-center gap-1 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" />
                            <span>Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onChangeEditorRoute('edit', ev.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>{isDraft ? 'Resume Draft' : 'Edit'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleStatusChange(ev, isDraft ? 'Upcoming' : 'Draft')
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--pb-eyebrow)] transition-colors hover:bg-[var(--pb-card-subtle)] disabled:opacity-50 cursor-pointer"
                          >
                            {isDraft ? (
                              <>
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Publish</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="h-3.5 w-3.5 text-amber-600" />
                                <span>Unpublish</span>
                              </>
                            )}
                          </button>

                          {ev.status !== 'Draft' &&
                            ev.status !== 'Completed' &&
                            ev.status !== 'Cancelled' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStatusChange(ev, 'Completed')}
                                className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--pb-eyebrow)] transition-colors hover:bg-[var(--pb-card-subtle)] disabled:opacity-50 cursor-pointer"
                              >
                                Mark Completed
                              </button>
                            )}

                          {!isDraft && (
                            <a
                              href={`/events/${ev.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open public page"
                              aria-label={`Open public page for ${ev.title}`}
                              className="inline-flex items-center rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 text-[var(--pb-muted)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError('')
                              setDeleteTarget(ev)
                            }}
                            aria-label={`Delete ${ev.title}`}
                            className="inline-flex items-center rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 text-[#DC2626] transition-colors hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Card View */}
          <div className="divide-y divide-[var(--pb-border)] xl:hidden">
            {filteredEvents.map((ev) => {
              const isDraft = ev.status === 'Draft'
              const isBusy = statusBusyId === ev.id
              return (
                <div key={ev.id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    {ev.bannerUrl ? (
                      <img
                        src={ev.bannerUrl}
                        alt=""
                        decoding="async"
                        className="h-14 w-20 shrink-0 rounded-lg border border-[var(--pb-border)] object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-muted-soft)]">
                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-display text-sm font-semibold text-[var(--pb-ink)]">
                        {ev.title}
                      </p>
                      <p className="text-xs text-[var(--pb-muted)]">
                        {ev.category} · {ev.eventMode}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <EventStatusBadge status={ev.status} />
                        <span className="text-[11px] tabular-nums text-[var(--pb-muted-soft)]">
                          {formatEventDateRange(ev.startDate, ev.endDate)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeEditorRoute('edit', ev.id)}
                      className="min-w-[110px] flex-1 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-2 text-xs font-semibold text-[var(--pb-ink)] cursor-pointer"
                    >
                      {isDraft ? 'Resume Draft' : 'Edit Event'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewEvent(ev)}
                      className="rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--pb-ink)] cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleStatusChange(ev, isDraft ? 'Upcoming' : 'Draft')}
                      className="rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--pb-muted)] disabled:opacity-50 cursor-pointer"
                    >
                      {isDraft ? 'Publish' : 'Unpublish'}
                    </button>
                    {ev.status !== 'Draft' &&
                      ev.status !== 'Completed' &&
                      ev.status !== 'Cancelled' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleStatusChange(ev, 'Completed')}
                          className="rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--pb-muted)] disabled:opacity-50 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      )}
                    {!isDraft && (
                      <a
                        href={`/events/${ev.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open public page for ${ev.title}`}
                        className="inline-flex items-center justify-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] p-2 text-[var(--pb-muted)] hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError('')
                        setDeleteTarget(ev)
                      }}
                      aria-label={`Delete ${ev.title}`}
                      className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-[#DC2626] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </AdminPanel>
      )}

      <EventPreviewModal
        open={Boolean(previewEvent)}
        event={previewEvent}
        onClose={() => setPreviewEvent(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Event Permanently?"
        description={
          deleteTarget
            ? `Deleting "${deleteTarget.title}" will remove the event along with its schedule, winners, highlights, and uploaded images.`
            : ''
        }
        errorMessage={deleteError}
        confirmLabel="Delete Event"
        variant="danger"
        isProcessing={deleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setDeleteError('')
          setDeleteTarget(null)
        }}
      />

      <ConfirmDialog
        open={discardBannerConfirm}
        title="Discard Unsaved New Event Draft?"
        description="This removes your saved temporary local draft from this browser permanently."
        confirmLabel="Discard Draft"
        variant="danger"
        onConfirm={() => {
          clearEventDraft(adminUserId, 'new')
          setLocalNewDraftRefreshKey((k) => k + 1)
          setDiscardBannerConfirm(false)
        }}
        onCancel={() => setDiscardBannerConfirm(false)}
      />
    </div>
  )
}
