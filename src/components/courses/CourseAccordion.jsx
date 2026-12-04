import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, ChevronDown, FolderGit2, Wrench } from 'lucide-react'
import { cn } from '../../utils/cn'

export function CourseAccordion({ modules = [], isPlaceholder = false }) {
  const safeModules = Array.isArray(modules) ? modules : []
  const [openIds, setOpenIds] = useState(() => (safeModules[0] ? [safeModules[0].id] : []))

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
      <div className="rounded-2xl border border-dashed border-[var(--pb-border-strong)] bg-[var(--pb-card)] p-6 text-sm text-[var(--pb-muted)]">
        Module details for this program are being finalized and will be shared during onboarding.
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[var(--pb-ink)] sm:text-xl">
            Structured Curriculum Modules
          </h2>
          {isPlaceholder && (
            <p className="mt-1 text-xs text-[var(--pb-muted)]">
              Program syllabus outline shown below — final module pacing and schedules are confirmed prior to cohort start.
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-muted)] transition-colors hover:bg-[var(--pb-surface)] hover:text-[var(--pb-ink)] cursor-pointer"
        >
          {allExpanded ? 'Collapse All Modules' : 'Expand All Modules'}
        </button>
      </div>

      <div className="space-y-3">
        {safeModules.map((mod) => {
          const isOpen = openIds.includes(mod.id)
          const panelId = `panel-${mod.id}`
          const buttonId = `button-${mod.id}`
          const projectItems =
            Array.isArray(mod.projects) && mod.projects.length > 0
              ? mod.projects
              : mod.project
                ? [mod.project]
                : []

          return (
            <div
              key={mod.id}
              className={cn(
                'overflow-hidden rounded-xl border bg-[var(--pb-card)] transition-colors',
                isOpen ? 'border-[var(--pb-brand-border)]' : 'border-[var(--pb-border)]'
              )}
            >
              <button
                id={buttonId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleModule(mod.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--pb-canvas)] cursor-pointer"
              >
                <div className="flex items-center gap-3.5">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] font-display text-xs font-bold tabular-nums text-[var(--pb-eyebrow)]">
                    {mod.code}
                  </span>
                  <div>
                    <span className="block font-display text-sm font-semibold text-[var(--pb-ink)] sm:text-base">
                      {mod.title}
                    </span>
                    {mod.isPlaceholder && (
                      <span className="mt-0.5 inline-block font-display text-[11px] font-medium text-[var(--pb-muted-soft)]">
                        Core Module Outline
                      </span>
                    )}
                  </div>
                </div>

                <ChevronDown
                  className={cn(
                    'h-5 w-5 shrink-0 text-[var(--pb-muted)] transition-transform duration-200',
                    isOpen && 'rotate-180 text-[var(--pb-brand-text)]'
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
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="border-t border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-5 py-5">
                      {mod.description && (
                        <p className="mb-4 text-sm leading-relaxed text-[var(--pb-muted)]">
                          {mod.description}
                        </p>
                      )}

                      {Array.isArray(mod.topics) && mod.topics.length > 0 && (
                        <>
                          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pb-muted)]">
                            Topics Covered
                          </p>
                          <ul className="mt-2.5 space-y-2">
                            {mod.topics.map((topic) => (
                              <li
                                key={topic}
                                className="flex items-start gap-2.5 text-sm text-[var(--pb-muted)]"
                              >
                                <CheckCircle2
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                                  aria-hidden="true"
                                />
                                <span>{topic}</span>
                              </li>
                            ))}
                          </ul>
                        </>
                      )}

                      {(mod.assignment || projectItems.length > 0) && (
                        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {mod.assignment && (
                            <div className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] p-3.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pb-ink)]">
                                <Wrench className="h-3.5 w-3.5 text-[var(--pb-brand-text)]" aria-hidden="true" />
                                <span>Practical Assignment</span>
                              </div>
                              <p className="mt-1.5 text-xs leading-relaxed text-[var(--pb-muted)]">
                                {mod.assignment}
                              </p>
                            </div>
                          )}

                          {projectItems.length > 0 && (
                            <div className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] p-3.5">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--pb-ink)]">
                                <FolderGit2 className="h-3.5 w-3.5 text-[#0D9488]" aria-hidden="true" />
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
