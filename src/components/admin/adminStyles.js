import { cn } from '../../utils/cn'

/**
 * Shared class builders matching the public EnquiryForm & Courses controls so all
 * admin forms, filters, and drawers share identical borders, focus rings, and themes.
 */
export function adminFieldClass(hasError = false, extra = '') {
  return cn(
    'mt-1.5 w-full min-w-0 rounded-xl border bg-[var(--pb-card-subtle)] px-3.5 py-2.5 text-sm text-[var(--pb-ink)] placeholder:text-[var(--pb-muted-soft)] caret-[var(--pb-brand-text)] transition-colors focus:bg-[var(--pb-card)] focus:ring-2',
    hasError
      ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/25'
      : 'border-[var(--pb-border-strong)] focus:border-[var(--pb-brand-text)] focus:ring-[var(--pb-brand-text)]/25',
    extra
  )
}

export function adminFilterClass(extra = '') {
  return cn(
    'min-w-0 rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card-subtle)] px-3 py-2 text-xs font-medium text-[var(--pb-ink)] placeholder:text-[var(--pb-muted-soft)] transition-colors focus:border-[var(--pb-brand-text)] focus:bg-[var(--pb-card)] focus:ring-2 focus:ring-[var(--pb-brand-text)]/25 sm:text-sm',
    extra
  )
}

export const ADMIN_LABEL_CLASS = 'block font-sans text-sm font-medium text-[var(--pb-ink)]'
export const ADMIN_SECTION_TITLE_CLASS =
  'font-display text-base font-semibold tracking-[-0.02em] text-[var(--pb-ink)] sm:text-lg'
export const ADMIN_EYEBROW_CLASS =
  'font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--pb-muted-soft)]'

export const ENQUIRY_STATUS_BADGE_CLASSES = {
  New: 'border-blue-200 bg-blue-50 text-blue-700',
  Contacted:
    'border-amber-200 bg-amber-50 text-amber-800',
  Converted:
    'border-emerald-200 bg-emerald-50 text-emerald-700',
  Rejected:
    'border-slate-200 bg-slate-100 text-slate-700',
}

export const COURSE_STATUS_BADGE_CLASSES = {
  published:
    'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
  draft:
    'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
}

export const NOTIFICATION_STATUS_BADGE_CLASSES = {
  sent: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pending: 'border-amber-200 bg-amber-50 text-amber-800',
  failed: 'border-rose-200 bg-rose-50 text-rose-700',
}
