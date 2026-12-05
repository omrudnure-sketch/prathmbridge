import { useCallback, useEffect, useMemo, useState } from 'react'
import { Edit3, ExternalLink, GraduationCap, Plus, RefreshCw, Search, Trash2, User } from 'lucide-react'
import {
  deletePlacementById,
  fetchAdminPlacements,
  updatePlacementStatus,
} from '../../services/placementsService'
import { Button } from '../ui/Button'
import { cn } from '../../utils/cn'
import { PlacementFormEditor } from './PlacementFormEditor'
import { ConfirmDialog } from './ConfirmDialog'
import {
  AdminEmptyState,
  AdminErrorState,
  AdminLoadingState,
  AdminNotice,
  AdminPanel,
} from './AdminPrimitives'
import {
  ADMIN_EYEBROW_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  COURSE_STATUS_BADGE_CLASSES,
  adminFilterClass,
} from './adminStyles'

export function PlacementManagementSection({ initialCreateMode = false, onExitCreateMode }) {
  const [placements, setPlacements] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [editorMode, setEditorMode] = useState(() => (initialCreateMode ? 'create' : 'list'))
  const [editingPlacement, setEditingPlacement] = useState(null)
  const [togglingId, setTogglingId] = useState('')

  const [placementToDelete, setPlacementToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [bannerNotice, setBannerNotice] = useState({ type: 'idle', message: '' })

  const loadPlacements = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminPlacements()
      setPlacements(data)
    } catch (err) {
      setError(err.message || 'Unable to load placement records.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAdminPlacements()
      .then((data) => {
        if (!cancelled) {
          setPlacements(data)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load placement records.')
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

  const filteredPlacements = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    return placements.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false
      if (query) {
        const hay = `${item.name} ${item.description}`.toLowerCase()
        if (!hay.includes(query)) return false
      }
      return true
    })
  }, [placements, searchQuery, statusFilter])

  async function handleToggleStatus(placement) {
    const nextStatus = placement.status === 'published' ? 'draft' : 'published'
    if (nextStatus === 'published' && !placement.photoPath) {
      setBannerNotice({
        type: 'error',
        message: `Please edit "${placement.name}" and upload a student photo before publishing.`,
      })
      return
    }

    setTogglingId(placement.id)
    setBannerNotice({ type: 'idle', message: '' })
    try {
      const updated = await updatePlacementStatus(placement.id, nextStatus)
      setPlacements((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
      setBannerNotice({
        type: 'success',
        message:
          nextStatus === 'published'
            ? `"${updated.name}" is now published and visible on the public Placements page.`
            : `"${updated.name}" has been unpublished and returned to Drafts.`,
      })
    } catch (err) {
      setBannerNotice({
        type: 'error',
        message: err.message || 'Unable to update placement status.',
      })
    } finally {
      setTogglingId('')
    }
  }

  async function confirmDeletePlacement() {
    if (!placementToDelete || deleting) return
    setDeleting(true)
    setDeleteError('')
    try {
      const deletedTarget = placementToDelete
      await deletePlacementById(deletedTarget)
      setPlacements((prev) => prev.filter((p) => p.id !== deletedTarget.id))
      setPlacementToDelete(null)
      setBannerNotice({
        type: 'success',
        message: `"${deletedTarget.name}" has been permanently deleted.`,
      })
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete placement record.')
    } finally {
      setDeleting(false)
    }
  }

  if (editorMode === 'create' || editorMode === 'edit') {
    return (
      <PlacementFormEditor
        key={editingPlacement?.id || editorMode}
        placement={editorMode === 'edit' ? editingPlacement : null}
        onCancel={() => {
          setEditorMode('list')
          setEditingPlacement(null)
          onExitCreateMode?.()
        }}
        onSaved={(savedPlacement, status) => {
          setPlacements((prev) => {
            const exists = prev.some((p) => p.id === savedPlacement.id)
            return exists
              ? prev.map((p) => (p.id === savedPlacement.id ? savedPlacement : p))
              : [savedPlacement, ...prev]
          })
          setBannerNotice({
            type: 'success',
            message:
              status === 'published'
                ? `"${savedPlacement.name}" has been saved and published.`
                : `"${savedPlacement.name}" has been saved as a draft.`,
          })
          setEditorMode('list')
          setEditingPlacement(null)
          onExitCreateMode?.()
        }}
      />
    )
  }

  return (
    <div className="space-y-6">
      <AdminPanel className="overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--pb-border)] p-6 sm:flex-row sm:items-center">
          <div>
            <p className={ADMIN_EYEBROW_CLASS}>Student Placements</p>
            <h2 className={cn(ADMIN_SECTION_TITLE_CLASS, 'mt-1')}>Manage Placement Stories</h2>
            <p className="mt-0.5 text-sm text-[var(--pb-muted)]">
              Published placement records appear on the public PrathmBridge Placements page.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={loadPlacements}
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
              onClick={() => {
                setEditingPlacement(null)
                setEditorMode('create')
              }}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Placement</span>
            </Button>
          </div>
        </div>

        {/* Search & Status Filter */}
        <div className="flex flex-col gap-3 bg-[var(--pb-card-subtle)] p-4 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 md:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by student name or description..."
              aria-label="Search admin placements"
              className={adminFilterClass('w-full bg-[var(--pb-card)] pl-10')}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter placements by status"
              className={adminFilterClass('bg-[var(--pb-card)]')}
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>

            <span className="text-xs font-medium tabular-nums text-[var(--pb-muted-soft)]">
              {filteredPlacements.length} of {placements.length}
            </span>
          </div>
        </div>
      </AdminPanel>

      <AdminNotice
        type={bannerNotice.type}
        message={bannerNotice.message}
        onDismiss={() => setBannerNotice({ type: 'idle', message: '' })}
      />

      {loading && placements.length === 0 ? (
        <AdminLoadingState label="Loading placements..." />
      ) : error && placements.length === 0 ? (
        <AdminErrorState
          title="Unable to Load Placements"
          message={error}
          onRetry={loadPlacements}
        />
      ) : (
        <>
          {error && (
            <AdminNotice
              type="error"
              message={`Live refresh failed: ${error}`}
              onDismiss={() => setError('')}
            />
          )}

          {filteredPlacements.length === 0 ? (
            <AdminEmptyState
              icon={GraduationCap}
              title={
                placements.length === 0
                  ? 'No placements added yet'
                  : 'No placements match your filters'
              }
              description={
                placements.length === 0
                  ? 'Add verified student placement stories as drafts or publish them live.'
                  : 'Try adjusting your search query or status filter.'
              }
              action={
                placements.length === 0 ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setEditingPlacement(null)
                      setEditorMode('create')
                    }}
                    variant="primary"
                    size="sm"
                    className="rounded-full"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add First Placement</span>
                  </Button>
                ) : null
              }
            />
          ) : (
            <AdminPanel className="overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead className="border-b border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-xs font-semibold uppercase tracking-[0.12em] text-[var(--pb-muted-soft)]">
                    <tr>
                      <th className="px-6 py-3.5">Student</th>
                      <th className="px-4 py-3.5">Description</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-6 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--pb-border)]">
                    {filteredPlacements.map((placement) => (
                      <tr
                        key={placement.id}
                        className="transition-colors hover:bg-[var(--pb-card-subtle)]/70"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3.5">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                              {placement.photoUrl ? (
                                <img
                                  src={placement.photoUrl}
                                  alt={placement.name}
                                  decoding="async"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <User
                                  className="h-5 w-5 text-[var(--pb-muted-soft)]"
                                  aria-hidden="true"
                                />
                              )}
                            </div>
                            <span className="font-display font-semibold text-[var(--pb-ink)]">
                              {placement.name}
                            </span>
                          </div>
                        </td>
                        <td className="max-w-md px-4 py-4">
                          <p className="line-clamp-2 text-sm text-[var(--pb-muted)]">
                            {placement.description}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            disabled={togglingId === placement.id}
                            onClick={() => handleToggleStatus(placement)}
                            title={
                              placement.status === 'published'
                                ? 'Click to unpublish and return to draft'
                                : 'Click to publish live'
                            }
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer',
                              placement.status === 'published'
                                ? COURSE_STATUS_BADGE_CLASSES.published
                                : COURSE_STATUS_BADGE_CLASSES.draft
                            )}
                          >
                            <span>
                              {togglingId === placement.id
                                ? 'Updating...'
                                : placement.status === 'published'
                                  ? 'Published'
                                  : 'Draft'}
                            </span>
                          </button>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {placement.status === 'published' && (
                              <a
                                href="/placements"
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label="View public Placements page"
                                className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 text-[var(--pb-muted)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
                              >
                                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                              </a>
                            )}
                            <button
                              type="button"
                              disabled={togglingId === placement.id}
                              onClick={() => handleToggleStatus(placement)}
                              className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-muted)] transition-colors hover:border-[var(--pb-border-strong)] hover:text-[var(--pb-ink)] disabled:opacity-50 cursor-pointer"
                            >
                              {placement.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPlacement(placement)
                                setEditorMode('edit')
                              }}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError('')
                                setPlacementToDelete(placement)
                              }}
                              aria-label={`Delete ${placement.name}`}
                              className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 text-[#DC2626] transition-colors hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile & Tablet Card View */}
              <div className="divide-y divide-[var(--pb-border)] xl:hidden">
                {filteredPlacements.map((placement) => (
                  <div key={placement.id} className="space-y-3 p-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                        {placement.photoUrl ? (
                          <img
                            src={placement.photoUrl}
                            alt={placement.name}
                            decoding="async"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User
                            className="h-5 w-5 text-[var(--pb-muted-soft)]"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="break-words font-display text-sm font-semibold text-[var(--pb-ink)]">
                            {placement.name}
                          </p>
                          <span
                            className={cn(
                              'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                              placement.status === 'published'
                                ? COURSE_STATUS_BADGE_CLASSES.published
                                : COURSE_STATUS_BADGE_CLASSES.draft
                            )}
                          >
                            {placement.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                        </div>
                        <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-[var(--pb-muted)]">
                          {placement.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPlacement(placement)
                          setEditorMode('edit')
                        }}
                        className="min-w-[110px] flex-1 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-2 text-xs font-semibold text-[var(--pb-ink)] cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === placement.id}
                        onClick={() => handleToggleStatus(placement)}
                        className="rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--pb-muted)] disabled:opacity-50 cursor-pointer"
                      >
                        {togglingId === placement.id
                          ? 'Updating...'
                          : placement.status === 'published'
                            ? 'Unpublish'
                            : 'Publish'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError('')
                          setPlacementToDelete(placement)
                        }}
                        aria-label={`Delete ${placement.name}`}
                        className="inline-flex items-center justify-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] p-2 text-[#DC2626] hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </AdminPanel>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(placementToDelete)}
        title="Delete Placement Record?"
        description={
          placementToDelete
            ? `Permanently delete "${placementToDelete.name}"? This also removes its uploaded student photo from Supabase Storage and cannot be undone.`
            : ''
        }
        errorMessage={deleteError}
        confirmLabel="Delete Placement"
        variant="danger"
        isProcessing={deleting}
        onConfirm={confirmDeletePlacement}
        onCancel={() => {
          if (!deleting) {
            setDeleteError('')
            setPlacementToDelete(null)
          }
        }}
      />
    </div>
  )
}
