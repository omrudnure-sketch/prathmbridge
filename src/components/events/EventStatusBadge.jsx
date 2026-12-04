import { cn } from '../../utils/cn'

const STATUS_BADGE_MAP = {
  Draft:
    'border-slate-300 bg-slate-100 text-slate-700',
  Upcoming:
    'border-blue-200 bg-blue-50 text-blue-700',
  'Registration Open':
    'border-emerald-200 bg-emerald-50 text-emerald-700',
  'Registration Closed':
    'border-amber-200 bg-amber-50 text-amber-800',
  Ongoing:
    'border-cyan-200 bg-cyan-50 text-cyan-800',
  Completed:
    'border-slate-200 bg-slate-100 text-slate-700',
  Cancelled:
    'border-rose-200 bg-rose-50 text-rose-700',
}

export function EventStatusBadge({ status, className }) {
  const safeStatus = String(status || 'Upcoming')
  const showDot = safeStatus === 'Registration Open' || safeStatus === 'Ongoing'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-display text-[11px] font-semibold tracking-wide whitespace-nowrap',
        STATUS_BADGE_MAP[safeStatus] || STATUS_BADGE_MAP.Upcoming,
        className
      )}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            safeStatus === 'Ongoing'
              ? 'animate-pulse motion-reduce:animate-none bg-cyan-500'
              : 'bg-emerald-500'
          )}
        />
      )}
      {safeStatus}
    </span>
  )
}
