import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../../utils/cn'

export function ReadinessCarousel({ items }) {
  const baseId = useId()
  const prefersReducedMotion = useReducedMotion()
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const tabRefs = useRef([])

  useEffect(() => {
    if (prefersReducedMotion || paused || items.length <= 1) return
    const timer = setInterval(() => {
      setActive((prev) => (prev + 1) % items.length)
    }, 4500)
    return () => clearInterval(timer)
  }, [prefersReducedMotion, paused, items.length])

  const current = items[active] || items[0]

  const handleTabKeyDown = (event, idx) => {
    if (items.length <= 1) return
    let nextIndex = null
    if (event.key === 'ArrowRight') {
      nextIndex = (idx + 1) % items.length
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (idx - 1 + items.length) % items.length
    } else if (event.key === 'Home') {
      nextIndex = 0
    } else if (event.key === 'End') {
      nextIndex = items.length - 1
    }

    if (nextIndex !== null) {
      event.preventDefault()
      setActive(nextIndex)
      tabRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{ boxShadow: 'var(--pb-card-shadow)' }}
      className="rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8 lg:p-10"
    >
      {/* Interactive step pills */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--pb-border)] pb-5">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Career readiness pillars">
          {items.map((item, idx) => {
            const selected = idx === active
            const tabId = `${baseId}-tab-${item.id}`
            const panelId = `${baseId}-panel-${item.id}`
            return (
              <button
                key={item.id}
                ref={(el) => {
                  tabRefs.current[idx] = el
                }}
                id={tabId}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(idx)}
                onKeyDown={(event) => handleTabKeyDown(event, idx)}
                className={cn(
                  'relative rounded-full border px-3.5 py-2 font-sans text-xs font-medium transition-colors cursor-pointer',
                  selected
                    ? 'border-[var(--pb-ink)] text-white'
                    : 'border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-muted)] hover:border-[var(--pb-border-strong)] hover:text-[var(--pb-ink)]'
                )}
              >
                {selected && (
                  <motion.span
                    layoutId="readiness-carousel-pill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 -z-0 rounded-full bg-[var(--pb-ink)]"
                  />
                )}
                <span className="relative z-10 tabular-nums">
                  0{idx + 1} · {item.title}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActive((prev) => (prev - 1 + items.length) % items.length)}
            aria-label="Previous readiness module"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-border-strong)] hover:bg-[var(--pb-surface)] cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setActive((prev) => (prev + 1) % items.length)}
            aria-label="Next readiness module"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-border-strong)] hover:bg-[var(--pb-surface)] cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Active module details */}
      <div className="pt-7">
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id}
            id={`${baseId}-panel-${current.id}`}
            role="tabpanel"
            aria-labelledby={`${baseId}-tab-${current.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8"
          >
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-md border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-1 font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                  {current.status}
                </span>
                <span className="font-display text-xs font-medium tabular-nums text-[var(--pb-muted-soft)]">
                  Module 0{active + 1} of 0{items.length}
                </span>
              </div>
              <h3 className="mt-4 font-display text-xl font-semibold tracking-[-0.02em] text-[var(--pb-ink)] sm:text-2xl">
                {current.title}
              </h3>
              <p className="mt-2.5 font-sans text-sm leading-relaxed text-[var(--pb-muted)] sm:text-base">
                {current.description}
              </p>
            </div>

            <div
              aria-hidden="true"
              className="hidden shrink-0 font-display text-4xl font-semibold tracking-tight tabular-nums text-[var(--pb-border-strong)] sm:block"
            >
              0{active + 1}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  )
}
