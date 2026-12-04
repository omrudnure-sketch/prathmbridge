import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BookOpen,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react'
import { buildCourseCategoriesList } from '../../lib/courseMapper'
import {
  deleteCourseById,
  fetchAdminCourses,
  updateCourseStatus,
} from '../../services/coursesService'
import { Button } from '../ui/Button'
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
import { ConfirmDialog } from './ConfirmDialog'
import { CourseFormEditor } from './CourseFormEditor'
import { cn } from '../../utils/cn'

export function CourseManagementSection({
  startInCreateMode = false,
  onExitCreateMode = null,
}) {
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bannerNotice, setBannerNotice] = useState({ type: 'idle', message: '' })

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'published' | 'draft'
  const [categoryFilter, setCategoryFilter] = useState('All Programs')

  const [editorMode, setEditorMode] = useState(() => (startInCreateMode ? 'create' : 'list')) // 'list' | 'create' | 'edit'
  const [editingCourse, setEditingCourse] = useState(null)
  const [prevStartInCreateMode, setPrevStartInCreateMode] = useState(startInCreateMode)

  if (startInCreateMode !== prevStartInCreateMode) {
    setPrevStartInCreateMode(startInCreateMode)
    if (startInCreateMode) {
      setEditingCourse(null)
      setEditorMode('create')
    }
  }

  const [togglingId, setTogglingId] = useState('')
  const [courseToDelete, setCourseToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadCourses = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchAdminCourses()
      setCourses(data)
    } catch (err) {
      setError(err.message || 'Unable to load courses from Supabase.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAdminCourses()
      .then((data) => {
        if (!cancelled) {
          setCourses(data)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to load courses from Supabase.')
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

  const categories = useMemo(() => buildCourseCategoriesList(courses), [courses])

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return courses.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false
      if (categoryFilter !== 'All Programs' && c.category !== categoryFilter) return false
      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      )
    })
  }, [courses, searchQuery, statusFilter, categoryFilter])

  const nextDisplayOrder = useMemo(() => {
    if (courses.length === 0) return 1
    return Math.max(...courses.map((c) => c.displayOrder || 0)) + 1
  }, [courses])

  const handleToggleStatus = async (course) => {
    const nextStatus = course.status === 'published' ? 'draft' : 'published'
    setTogglingId(course.id)
    setBannerNotice({ type: 'idle', message: '' })
    try {
      const updated = await updateCourseStatus(course.id, nextStatus)
      setCourses((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
      setBannerNotice({
        type: 'success',
        message: `"${updated.title}" is now ${updated.status === 'published' ? 'Published' : 'Draft'}.`,
      })
    } catch (err) {
      setBannerNotice({ type: 'error', message: err.message || 'Failed to update course status.' })
    } finally {
      setTogglingId('')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!courseToDelete) return
    setDeleting(true)
    setBannerNotice({ type: 'idle', message: '' })
    try {
      await deleteCourseById(courseToDelete)
      setCourses((prev) => prev.filter((c) => c.id !== courseToDelete.id))
      setBannerNotice({
        type: 'success',
        message: `Course "${courseToDelete.title}" and its modules were deleted. Linked enquiries remain preserved.`,
      })
      setCourseToDelete(null)
    } catch (err) {
      setBannerNotice({ type: 'error', message: err.message || 'Failed to delete course.' })
      setCourseToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  if (editorMode === 'create' || editorMode === 'edit') {
    return (
      <CourseFormEditor
        course={editorMode === 'edit' ? editingCourse : null}
        nextDisplayOrder={nextDisplayOrder}
        onCancel={() => {
          setEditorMode('list')
          setEditingCourse(null)
          onExitCreateMode?.()
        }}
        onSaved={(savedCourse, status) => {
          setCourses((prev) => {
            const exists = prev.some((c) => c.id === savedCourse.id)
            const next = exists
              ? prev.map((c) => (c.id === savedCourse.id ? savedCourse : c))
              : [...prev, savedCourse]
            return next.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0))
          })
          setBannerNotice({
            type: 'success',
            message:
              status === 'published'
                ? `"${savedCourse.title}" has been saved and published.`
                : `"${savedCourse.title}" has been saved as a draft.`,
          })
          setEditorMode('list')
          setEditingCourse(null)
          onExitCreateMode?.()
        }}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Unified Header + Search/Filter Surface */}
      <AdminPanel className="overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--pb-border)] p-6 sm:flex-row sm:items-center">
          <div>
            <p className={ADMIN_EYEBROW_CLASS}>Course Catalogue</p>
            <h2 className={cn(ADMIN_SECTION_TITLE_CLASS, 'mt-1')}>Manage Courses &amp; Modules</h2>
            <p className="mt-0.5 text-sm text-[var(--pb-muted)]">
              Published courses appear immediately on the public PrathmBridge catalogue.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={loadCourses}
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
                setEditingCourse(null)
                setEditorMode('create')
              }}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Add Course</span>
            </Button>
          </div>
        </div>

        {/* Search & Filters Bar */}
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
              placeholder="Search by title, slug, or category..."
              aria-label="Search admin courses"
              className={adminFilterClass('w-full bg-[var(--pb-card)] pl-10')}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter courses by status"
              className={adminFilterClass('bg-[var(--pb-card)]')}
            >
              <option value="all">All Statuses</option>
              <option value="published">Published Only</option>
              <option value="draft">Drafts Only</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter courses by category"
              className={adminFilterClass('w-full max-w-full min-w-0 bg-[var(--pb-card)] sm:w-auto')}
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <span className="text-xs font-medium tabular-nums text-[var(--pb-muted-soft)]">
              {filteredCourses.length} of {courses.length}
            </span>
          </div>
        </div>
      </AdminPanel>

      <AdminNotice
        type={bannerNotice.type}
        message={bannerNotice.message}
        onDismiss={() => setBannerNotice({ type: 'idle', message: '' })}
      />

      {/* Loading / Error / Empty / Data Table */}
      {loading && courses.length === 0 ? (
        <AdminLoadingState label="Loading courses..." />
      ) : error && courses.length === 0 ? (
        <AdminErrorState title="Unable to Load Courses" message={error} onRetry={loadCourses} />
      ) : (
        <>
          {error && (
            <AdminNotice
              type="error"
              message={`Live refresh failed: ${error}`}
              onDismiss={() => setError('')}
            />
          )}
          {filteredCourses.length === 0 ? (
            <AdminEmptyState
              icon={BookOpen}
              title="No courses match your filters"
              description={
                courses.length === 0
                  ? 'Get started by adding your first course.'
                  : 'Try adjusting your search or filter selections.'
              }
              action={
                courses.length === 0 ? (
                  <Button
                    type="button"
                    onClick={() => {
                      setEditingCourse(null)
                      setEditorMode('create')
                    }}
                    variant="primary"
                    size="sm"
                    className="rounded-full"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Add Course</span>
                  </Button>
                ) : null
              }
            />
          ) : (
            <AdminPanel className="overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto xl:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pb-muted-soft)]">
                  <th className="px-6 py-3.5">Course</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Modules</th>
                  <th className="px-4 py-3.5">Order</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pb-border)]">
                {filteredCourses.map((course) => (
                  <tr
                    key={course.id}
                    className="transition-colors hover:bg-[var(--pb-card-subtle)]"
                  >
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-3.5">
                        <div className="h-11 w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                          <img
                            src={course.bannerImage}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-display font-semibold text-[var(--pb-ink)]">
                            {course.title}
                          </p>
                          <p className="truncate text-xs text-[var(--pb-muted-soft)]">
                            /courses/{course.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--pb-muted)]">
                      {course.category}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium tabular-nums text-[var(--pb-ink)]">
                      {course.moduleCount} modules
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium tabular-nums text-[var(--pb-muted)]">
                      #{course.displayOrder}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        disabled={togglingId === course.id}
                        onClick={() => handleToggleStatus(course)}
                        title="Click to toggle Published / Draft"
                        className={cn(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50',
                          course.status === 'published'
                            ? COURSE_STATUS_BADGE_CLASSES.published
                            : COURSE_STATUS_BADGE_CLASSES.draft
                        )}
                      >
                        {togglingId === course.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : course.status === 'published' ? (
                          <Eye className="h-3 w-3" />
                        ) : (
                          <EyeOff className="h-3 w-3" />
                        )}
                        {course.status === 'published' ? 'Published' : 'Draft'}
                      </button>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {course.status === 'published' && (
                          <a
                            href={`/courses/${course.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`View ${course.title} live page`}
                            className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 text-[var(--pb-muted)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCourse(course)
                            setEditorMode('edit')
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCourseToDelete(course)}
                          aria-label={`Delete ${course.title}`}
                          className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-2 text-[#DC2626] transition-colors hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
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
            {filteredCourses.map((course) => (
              <div key={course.id} className="space-y-3 p-4">
                <div className="flex items-start gap-3">
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                    <img
                      src={course.bannerImage}
                      alt=""
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-display text-sm font-semibold text-[var(--pb-ink)]">
                      {course.title}
                    </p>
                    <p className="text-xs text-[var(--pb-muted)]">
                      {course.category} · {course.moduleCount} modules
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                          course.status === 'published'
                            ? COURSE_STATUS_BADGE_CLASSES.published
                            : COURSE_STATUS_BADGE_CLASSES.draft
                        )}
                      >
                        {course.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                      <span className="text-[11px] tabular-nums text-[var(--pb-muted-soft)]">
                        Order #{course.displayOrder}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCourse(course)
                      setEditorMode('edit')
                    }}
                    className="min-w-[110px] flex-1 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-2 text-xs font-semibold text-[var(--pb-ink)] cursor-pointer"
                  >
                    Edit Course
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === course.id}
                    onClick={() => handleToggleStatus(course)}
                    className="rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--pb-muted)] disabled:opacity-50 cursor-pointer"
                  >
                    {togglingId === course.id
                      ? 'Updating...'
                      : course.status === 'published'
                        ? 'Unpublish'
                        : 'Publish'}
                  </button>
                  {course.status === 'published' && (
                    <a
                      href={`/courses/${course.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${course.title} live page`}
                      className="inline-flex items-center justify-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] p-2 text-[var(--pb-muted)] hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)]"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setCourseToDelete(course)}
                    aria-label={`Delete ${course.title}`}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-[#DC2626] cursor-pointer"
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
        open={Boolean(courseToDelete)}
        title="Delete Course?"
        description={
          courseToDelete
            ? `Deleting "${courseToDelete.title}" will permanently remove the course and its modules. Any student enquiries associated with this course will remain preserved.`
            : ''
        }
        confirmLabel="Delete Course"
        isProcessing={deleting}
        onCancel={() => setCourseToDelete(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
