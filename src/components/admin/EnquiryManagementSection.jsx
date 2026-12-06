import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Loader2,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { ENQUIRY_STATUS_OPTIONS } from '../../constants/courses'
import {
  buildEnquiriesCsvString,
  deleteAdminEnquiry,
  fetchAdminEnquiries,
  fetchAllEnquiriesForCsv,
  fetchEnquiryCourseOptions,
  updateAdminEnquiry,
} from '../../services/enquiriesService'
import { useDialogA11y } from '../../hooks/useDialogA11y'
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
  ADMIN_LABEL_CLASS,
  ADMIN_SECTION_TITLE_CLASS,
  ENQUIRY_STATUS_BADGE_CLASSES,
  NOTIFICATION_STATUS_BADGE_CLASSES,
  adminFieldClass,
  adminFilterClass,
} from './adminStyles'
import { ConfirmDialog } from './ConfirmDialog'
import { cn } from '../../utils/cn'

const PAGE_SIZE = 15

const NOTIFICATION_STATUS_LABELS = {
  sent: 'Sent',
  pending: 'Pending',
  failed: 'Failed',
}

function formatDateTime(iso) {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function EnquiryManagementSection({ initialStatusFilter = 'All' }) {
  const prefersReducedMotion = useReducedMotion()
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState(() => initialStatusFilter || 'All')
  const [courseFilter, setCourseFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(1)

  const [courseOptions, setCourseOptions] = useState([])
  const [items, setItems] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [bannerNotice, setBannerNotice] = useState({ type: 'idle', message: '' })

  const [selectedEnquiry, setSelectedEnquiry] = useState(null)
  const [editStatus, setEditStatus] = useState('New')
  const [editNotes, setEditNotes] = useState('')
  const [savingDetail, setSavingDetail] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detailSuccess, setDetailSuccess] = useState('')

  const drawerRef = useRef(null)

  const [enquiryToDelete, setEnquiryToDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [exportingCsv, setExportingCsv] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput)
      setPage(1)
    }, 280)
    return () => clearTimeout(timer)
  }, [searchInput])

  const loadCourseOptions = useCallback(async () => {
    try {
      const opts = await fetchEnquiryCourseOptions()
      setCourseOptions(opts)
    } catch {
      // Non-fatal: filter list stays clean
    }
  }, [])

  const loadEnquiries = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetchAdminEnquiries({
        search: debouncedSearch,
        status: statusFilter,
        courseFilter,
        dateFrom,
        dateTo,
        page,
        pageSize: PAGE_SIZE,
      })
      setItems(res.items)
      setTotalCount(res.totalCount)
    } catch (err) {
      setError(err.message || 'Unable to fetch enquiries.')
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, statusFilter, courseFilter, dateFrom, dateTo, page])

  useEffect(() => {
    let cancelled = false
    fetchEnquiryCourseOptions()
      .then((opts) => {
        if (!cancelled) setCourseOptions(opts)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    fetchAdminEnquiries({
      search: debouncedSearch,
      status: statusFilter,
      courseFilter,
      dateFrom,
      dateTo,
      page,
      pageSize: PAGE_SIZE,
    })
      .then((res) => {
        if (!cancelled) {
          setItems(res.items)
          setTotalCount(res.totalCount)
          setError('')
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message || 'Unable to fetch enquiries.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [debouncedSearch, statusFilter, courseFilter, dateFrom, dateTo, page])

  useDialogA11y({
    isOpen: Boolean(selectedEnquiry) && !enquiryToDelete,
    containerRef: drawerRef,
    onClose: () => {
      if (!savingDetail) setSelectedEnquiry(null)
    },
  })

  const openEnquiryDetail = (enquiry) => {
    setSelectedEnquiry(enquiry)
    setEditStatus(enquiry.status)
    setEditNotes(enquiry.admin_notes || '')
    setDetailError('')
    setDetailSuccess('')
  }

  const handleSaveEnquiryDetail = async (event) => {
    event.preventDefault()
    if (!selectedEnquiry) return
    setSavingDetail(true)
    setDetailError('')
    setDetailSuccess('')
    try {
      const updated = await updateAdminEnquiry(selectedEnquiry.id, {
        status: editStatus,
        adminNotes: editNotes,
      })
      setItems((prev) => prev.map((item) => (item.id === updated.id ? updated : item)))
      setSelectedEnquiry(updated)
      setDetailSuccess(`Saved changes (${updated.status}).`)
      setBannerNotice({
        type: 'success',
        message: `Updated enquiry for ${updated.full_name} (${updated.status}).`,
      })
    } catch (err) {
      setDetailError(err.message || 'Failed to save enquiry changes.')
    } finally {
      setSavingDetail(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!enquiryToDelete) return
    setDeleting(true)
    setBannerNotice({ type: 'idle', message: '' })
    try {
      const deletingLastOnPage = items.length <= 1 && page > 1
      await deleteAdminEnquiry(enquiryToDelete.id)
      if (selectedEnquiry?.id === enquiryToDelete.id) {
        setSelectedEnquiry(null)
      }
      setBannerNotice({
        type: 'success',
        message: `Deleted enquiry from ${enquiryToDelete.full_name}.`,
      })
      setEnquiryToDelete(null)
      if (deletingLastOnPage) {
        setPage((p) => Math.max(1, p - 1))
      } else {
        await loadEnquiries()
      }
      await loadCourseOptions()
    } catch (err) {
      setBannerNotice({ type: 'error', message: err.message || 'Failed to delete enquiry.' })
      setEnquiryToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  const handleExportCsv = async () => {
    setExportingCsv(true)
    setBannerNotice({ type: 'idle', message: '' })
    try {
      const rows = await fetchAllEnquiriesForCsv({
        search: debouncedSearch,
        status: statusFilter,
        courseFilter,
        dateFrom,
        dateTo,
      })
      if (rows.length === 0) {
        setBannerNotice({ type: 'error', message: 'No matching enquiries available to export.' })
        return
      }
      const csv = buildEnquiriesCsvString(rows)
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      const stamp = new Date().toISOString().split('T')[0]
      link.href = url
      link.download = `prathambridge-enquiries-${stamp}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      setBannerNotice({
        type: 'success',
        message: `Exported ${rows.length} enquiry record${rows.length === 1 ? '' : 's'} to CSV.`,
      })
    } catch (err) {
      setBannerNotice({ type: 'error', message: err.message || 'CSV export failed.' })
    } finally {
      setExportingCsv(false)
    }
  }

  const resetFilters = () => {
    setSearchInput('')
    setDebouncedSearch('')
    setStatusFilter('All')
    setCourseFilter('All')
    setDateFrom('')
    setDateTo('')
    setPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const startRecord = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const endRecord = Math.min(page * PAGE_SIZE, totalCount)

  return (
    <div className="space-y-6">
      {/* Unified Header + Search & Filters */}
      <AdminPanel className="overflow-hidden">
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--pb-border)] p-6 sm:flex-row sm:items-center">
          <div>
            <p className={ADMIN_EYEBROW_CLASS}>Admissions Pipeline</p>
            <h2 className={cn(ADMIN_SECTION_TITLE_CLASS, 'mt-1')}>Student Enquiries Inbox</h2>
            <p className="mt-0.5 text-sm text-[var(--pb-muted)]">
              Review student applications, update pipeline status, and keep private advisor notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              onClick={loadEnquiries}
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
              onClick={handleExportCsv}
              disabled={exportingCsv || loading}
              variant="primary"
              size="sm"
              className="rounded-full"
            >
              {exportingCsv ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>Export CSV</span>
            </Button>
          </div>
        </div>

        {/* Search, Status, Course & Date Filters */}
        <div className="space-y-3 bg-[var(--pb-card-subtle)] p-4 sm:px-6">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name, email, or phone..."
                aria-label="Search enquiries by name, email, or phone"
                className={adminFilterClass('w-full bg-[var(--pb-card)] pl-10')}
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter enquiries by status"
                className={adminFilterClass('w-full bg-[var(--pb-card)]')}
              >
                <option value="All">All Statuses</option>
                {ENQUIRY_STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-4">
              <select
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value)
                  setPage(1)
                }}
                aria-label="Filter enquiries by course"
                className={adminFilterClass('w-full bg-[var(--pb-card)]')}
              >
                <option value="All">All Courses &amp; Counselling</option>
                {courseOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pb-border)] pt-3">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-[var(--pb-muted)]">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" /> Date range:
              </span>
              <input
                type="date"
                value={dateFrom}
                max={dateTo || undefined}
                onChange={(e) => {
                  const nextFrom = e.target.value
                  setDateFrom(nextFrom)
                  if (dateTo && nextFrom && nextFrom > dateTo) {
                    setDateTo(nextFrom)
                  }
                  setPage(1)
                }}
                aria-label="Filter from date"
                className={adminFilterClass('w-full min-w-0 bg-[var(--pb-card)] px-2.5 py-1 text-xs sm:w-auto')}
              />
              <span className="text-[var(--pb-muted-soft)]">to</span>
              <input
                type="date"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => {
                  const nextTo = e.target.value
                  setDateTo(nextTo)
                  if (dateFrom && nextTo && nextTo < dateFrom) {
                    setDateFrom(nextTo)
                  }
                  setPage(1)
                }}
                aria-label="Filter to date"
                className={adminFilterClass('w-full min-w-0 bg-[var(--pb-card)] px-2.5 py-1 text-xs sm:w-auto')}
              />
            </div>

            <div className="flex items-center gap-3 text-xs">
              {(searchInput || statusFilter !== 'All' || courseFilter !== 'All' || dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-semibold text-[var(--pb-brand-text)] hover:underline cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              <span className="tabular-nums text-[var(--pb-muted-soft)]">
                {totalCount > 0 ? `Showing ${startRecord}–${endRecord} of ${totalCount}` : '0 results'}
              </span>
            </div>
          </div>
        </div>
      </AdminPanel>

      <AdminNotice
        type={bannerNotice.type}
        message={bannerNotice.message}
        onDismiss={() => setBannerNotice({ type: 'idle', message: '' })}
      />

      {/* Enquiries Table / Loading / Error / Empty */}
      {loading && items.length === 0 ? (
        <AdminLoadingState label="Loading student enquiries..." />
      ) : error && items.length === 0 ? (
        <AdminErrorState title="Unable to Load Enquiries" message={error} onRetry={loadEnquiries} />
      ) : (
        <>
          {error && (
            <AdminNotice
              type="error"
              message={`Live refresh failed: ${error}`}
              onDismiss={() => setError('')}
            />
          )}
          {items.length === 0 ? (
            <AdminEmptyState
              icon={MessageSquare}
              title="No enquiries found"
              description="Try clearing active search or date filters to view all submissions."
            />
          ) : (
            <AdminPanel className="overflow-hidden">
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto xl:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-xs font-semibold uppercase tracking-[0.08em] text-[var(--pb-muted-soft)]">
                  <th className="px-6 py-3.5">Student</th>
                  <th className="px-4 py-3.5">Contact</th>
                  <th className="px-4 py-3.5">Program</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--pb-border)]">
                {items.map((row) => (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-[var(--pb-card-subtle)]"
                  >
                    <td className="px-6 py-3.5">
                      <p className="font-display font-semibold text-[var(--pb-ink)]">
                        {row.full_name}
                      </p>
                      <p className="max-w-[200px] truncate text-xs text-[var(--pb-muted-soft)]">
                        {row.college}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <p className="max-w-[220px] truncate text-[var(--pb-ink)]">{row.email}</p>
                      <p className="mt-0.5 text-[var(--pb-muted)]">{row.phone}</p>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-[var(--pb-ink)]">
                      <span className="line-clamp-2 max-w-[200px]">{row.course_name}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span
                          className={cn(
                            'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                            ENQUIRY_STATUS_BADGE_CLASSES[row.status] || ENQUIRY_STATUS_BADGE_CLASSES.New
                          )}
                        >
                          {row.status}
                        </span>
                        {row.notification_status && (
                          <span
                            title={
                              row.notification_status === 'failed' && row.notification_error
                                ? row.notification_error
                                : undefined
                            }
                            className={cn(
                              'inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium',
                              NOTIFICATION_STATUS_BADGE_CLASSES[row.notification_status] ||
                                NOTIFICATION_STATUS_BADGE_CLASSES.pending
                            )}
                          >
                            Alert: {NOTIFICATION_STATUS_LABELS[row.notification_status] || 'Pending'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--pb-muted)]">
                      {formatDateTime(row.created_at)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEnquiryDetail(row)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>View</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEnquiryToDelete(row)}
                          aria-label={`Delete enquiry from ${row.full_name}`}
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

          {/* Mobile & Tablet Card List */}
          <div className="divide-y divide-[var(--pb-border)] xl:hidden">
            {items.map((row) => (
              <div key={row.id} className="space-y-2.5 p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-display text-sm font-semibold text-[var(--pb-ink)]">
                      {row.full_name}
                    </p>
                    <p className="truncate text-xs text-[var(--pb-muted)]">{row.course_name}</p>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      ENQUIRY_STATUS_BADGE_CLASSES[row.status] || ENQUIRY_STATUS_BADGE_CLASSES.New
                    )}
                  >
                    {row.status}
                  </span>
                </div>
                <p className="break-all text-xs text-[var(--pb-muted)]">
                  {row.email} · {row.phone}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEnquiryDetail(row)}
                    className="flex-1 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] py-2 text-xs font-semibold text-[var(--pb-ink)] cursor-pointer"
                  >
                    View &amp; Manage
                  </button>
                  <button
                    type="button"
                    onClick={() => setEnquiryToDelete(row)}
                    aria-label={`Delete enquiry from ${row.full_name}`}
                    className="rounded-xl border border-rose-200 bg-rose-50 p-2 text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-6 py-3.5 text-xs">
              <span className="font-medium tabular-nums text-[var(--pb-muted)]">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-1.5 font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] disabled:opacity-45 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-1.5 font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] disabled:opacity-45 cursor-pointer"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </AdminPanel>
          )}
        </>
      )}

      {/* Enquiry Detail Slide-over Drawer */}
      <AnimatePresence>
        {selectedEnquiry && (
          <div
            className="fixed inset-0 z-50 flex justify-end"
            role="dialog"
            aria-modal="true"
            aria-labelledby="enquiry-detail-title"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => !savingDetail && setSelectedEnquiry(null)}
              className="fixed inset-0 bg-[#111318]/45 backdrop-blur-xs"
            />

            <motion.div
              ref={drawerRef}
              tabIndex={-1}
              initial={prefersReducedMotion ? false : { x: '100%' }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
              }
              className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[var(--pb-border)] bg-[var(--pb-card)] shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[var(--pb-border)] px-5 py-4 sm:px-6">
                <div className="min-w-0">
                  <p className={ADMIN_EYEBROW_CLASS}>Enquiry Details</p>
                  <h2
                    id="enquiry-detail-title"
                    className="mt-0.5 break-words font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]"
                  >
                    {selectedEnquiry.full_name}
                  </h2>
                </div>
                <button
                  type="button"
                  disabled={savingDetail}
                  onClick={() => setSelectedEnquiry(null)}
                  aria-label="Close enquiry drawer"
                  className="shrink-0 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-2 text-[var(--pb-muted)] transition-colors hover:text-[var(--pb-ink)] cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
                {/* Student Contact Summary */}
                <div className="space-y-3 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--pb-muted-soft)]">
                      Interested Course
                    </span>
                    <span className="min-w-0 break-words font-semibold text-[var(--pb-ink)]">
                      {selectedEnquiry.course_name}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--pb-muted-soft)]">College</span>
                    <span className="min-w-0 break-words text-right text-[var(--pb-ink)]">{selectedEnquiry.college}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--pb-muted-soft)]">Email</span>
                    <a
                      href={`mailto:${selectedEnquiry.email}`}
                      className="inline-flex min-w-0 items-center gap-1.5 break-all font-medium text-[var(--pb-brand-text)] hover:underline"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{selectedEnquiry.email}</span>
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[var(--pb-muted-soft)]">Phone</span>
                    <a
                      href={`tel:${selectedEnquiry.phone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[var(--pb-brand-text)] hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{selectedEnquiry.phone}</span>
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pb-border)] pt-2.5 text-xs tabular-nums text-[var(--pb-muted-soft)]">
                    <span>Submitted: {formatDateTime(selectedEnquiry.created_at)}</span>
                    <span className="min-w-0 break-all">Source: {selectedEnquiry.source_page || '/'}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pb-border)] pt-2.5 text-xs">
                    <span className="font-medium text-[var(--pb-muted-soft)]">Email Alert</span>
                    <div className="flex flex-col items-end gap-1 text-right">
                      <span
                        className={cn(
                          'inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
                          NOTIFICATION_STATUS_BADGE_CLASSES[selectedEnquiry.notification_status || 'pending']
                        )}
                      >
                        {NOTIFICATION_STATUS_LABELS[selectedEnquiry.notification_status || 'pending'] ||
                          'Pending'}
                      </span>
                      {selectedEnquiry.notification_status === 'sent' &&
                        selectedEnquiry.notification_sent_at && (
                          <span className="text-[11px] tabular-nums text-[var(--pb-muted-soft)]">
                            Sent {formatDateTime(selectedEnquiry.notification_sent_at)}
                          </span>
                        )}
                      {selectedEnquiry.notification_status === 'failed' &&
                        selectedEnquiry.notification_error && (
                          <span className="max-w-xs break-words text-[11px] text-rose-600">
                            {selectedEnquiry.notification_error}
                          </span>
                        )}
                    </div>
                  </div>
                </div>

                {/* Student Message */}
                <div>
                  <p className={ADMIN_EYEBROW_CLASS}>Student Message</p>
                  <div className="mt-2 whitespace-pre-wrap break-words rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 text-sm leading-relaxed text-[var(--pb-ink)]">
                    {selectedEnquiry.message}
                  </div>
                </div>

                {/* Admin Workflow Controls */}
                <form
                  onSubmit={handleSaveEnquiryDetail}
                  className="space-y-4 border-t border-[var(--pb-border)] pt-5"
                >
                  <AdminNotice
                    type="error"
                    message={detailError}
                    onDismiss={() => setDetailError('')}
                  />
                  <AdminNotice
                    type="success"
                    message={detailSuccess}
                    onDismiss={() => setDetailSuccess('')}
                  />

                  <div>
                    <label htmlFor="detail-status" className={ADMIN_LABEL_CLASS}>
                      Pipeline Status
                    </label>
                    <select
                      id="detail-status"
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value)}
                      className={adminFieldClass(false, 'font-medium')}
                    >
                      {ENQUIRY_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="detail-admin-notes" className={ADMIN_LABEL_CLASS}>
                      Internal Admin Notes (Private)
                    </label>
                    <textarea
                      id="detail-admin-notes"
                      rows={4}
                      maxLength={4000}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      placeholder="Add internal follow-up remarks, counselling call outcomes, or batch notes (never shown to students)..."
                      className={adminFieldClass(false)}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={savingDetail}
                      onClick={() => setEnquiryToDelete(selectedEnquiry)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>

                    <Button
                      type="submit"
                      disabled={savingDetail}
                      variant="primary"
                      size="sm"
                      className="rounded-full"
                    >
                      {savingDetail ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>Save Changes</span>
                    </Button>
                  </div>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(enquiryToDelete)}
        title="Delete Student Enquiry?"
        description={
          enquiryToDelete
            ? `Permanently delete the enquiry from "${enquiryToDelete.full_name}" (${enquiryToDelete.email})? This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Enquiry"
        isProcessing={deleting}
        onCancel={() => setEnquiryToDelete(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
