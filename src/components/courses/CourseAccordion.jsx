import { useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronDown, FolderGit2, Wrench } from 'lucide-react'
import { cn } from '../../utils/cn'

export function CourseAccordion({ modules = [], isPlaceholder = false }) {
  const safeModules = Array.isArray(modules) ? modules : []
  const [openIds, setOpenIds] = useState(() => (safeModules[0] ? [safeModules[0].id] : []))
  const prefersReducedMotion = useReducedMotion()

  const toggleModule = (id) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const allExpanded = safeModules.length > 0 && openIds.length === safeModules.length

  const toggleAll = () => {
    setOpenIds(allExpanded ? [] : safeModules.map((mod) => mod.id))
  }

  if (safeModules.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-[var(--pb-border-strong)] bg-[var(--pb-card)] p-6 text-sm text-[var(--pb-muted)]">
        Module details for this program are being finalized and will be shared during onboarding.
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold tracking-[-0.015em] text-[var(--pb-ink)] sm:text-xl">
            Course Syllabus
          </h2>
          {isPlaceholder && (
            <p className="mt-1 text-xs text-[var(--pb-muted)]">
              Program syllabus outline — final module pacing is confirmed before cohort start.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-muted)] transition-colors hover:bg-[var(--pb-card-subtle)] hover:text-[var(--pb-ink)] cursor-pointer"
        >
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </button>
      </div>

      <div
        style={{ boxShadow: 'var(--pb-card-shadow)' }}
        className="divide-y divide-[var(--pb-border)] overflow-hidden rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)]"
      >
        {safeModules.map((mod, idx) => {
          const isOpen = openIds.includes(mod.id)
          const panelId = `panel-${mod.id}`
          const buttonId = `button-${mod.id}`
          const projectItems =
            Array.isArray(mod.projects) && mod.projects.length > 0
              ? mod.projects
              : mod.project
                ? [mod.project]
                : []
          const moduleNumber = mod.code || String(idx + 1).padStart(2, '0')

          return (
            <div key={mod.id}>
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleModule(mod.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--pb-card-subtle)] sm:px-6 sm:py-4.5 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-4">
                  <span className="shrink-0 font-display text-xs font-semibold tracking-wider tabular-nums text-[var(--pb-muted-soft)]">
                    {moduleNumber}
                  </span>
                  <span className="min-w-0 font-display text-sm font-semibold text-[var(--pb-ink)] sm:text-[15px]">
                    {mod.title}
                  </span>
                </div>

                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 text-[var(--pb-muted)] transition-transform duration-200',
                    isOpen && 'rotate-180 text-[var(--pb-ink)]'
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={prefersReducedMotion ? false : { height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { height: 0, opacity: 0 }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                    }
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--pb-border)] bg-[var(--pb-card-subtle)]/70 px-5 py-5 sm:px-6">
                      {mod.description && (
                        <p className="mb-4 text-sm leading-relaxed text-[var(--pb-muted)]">
                          {mod.description}
                        </p>
                      )}

                      {Array.isArray(mod.topics) && mod.topics.length > 0 && (
                        <div>
                          <p className="font-display text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--pb-muted-soft)]">
                            Topics Covered
                          </p>
                          <ul className="mt-2.5 space-y-2">
                            {mod.topics.map((topic) => (
                              <li
                                key={topic}
                                className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--pb-ink)]/85"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--pb-muted-soft)]"
                                />
                                <span className="min-w-0 flex-1">{topic}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {(mod.assignment || projectItems.length > 0) && (
                        <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[var(--pb-border)] pt-4 sm:grid-cols-2">
                          {mod.assignment && (
                            <div className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-3.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pb-ink)]">
                                <Wrench className="h-3.5 w-3.5 text-[var(--pb-muted)]" aria-hidden="true" />
                                <span>Practical Assignment</span>
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--pb-muted)]">
                                {mod.assignment}
                              </p>
                            </div>
                          )}

                          {projectItems.length > 0 && (
                            <div className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-3.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pb-ink)]">
                                <FolderGit2 className="h-3.5 w-3.5 text-[var(--pb-muted)]" aria-hidden="true" />
                                <span>
                                  {projectItems.length > 1 ? 'Applied Projects' : 'Applied Project'}
                                </span>
                              </div>
                              {projectItems.length === 1 ? (
                                <p className="mt-1.5 text-xs leading-relaxed text-[var(--pb-muted)]">
                                  {projectItems[0]}
                                </p>
                              ) : (
                                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--pb-muted)]">
                                  {projectItems.map((proj) => (
                                    <li key={proj}>{proj}</li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </div>
  )
}
