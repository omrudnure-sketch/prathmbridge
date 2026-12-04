import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowUpRight, Bot, BrainCircuit, Code2, Cpu, Database, Layers } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SITE_CONTENT } from '../../data/siteContent'
import { cn } from '../../utils/cn'

const TAB_ICONS = {
  'ai-ml': BrainCircuit,
  'ai-agents': Bot,
  software: Code2,
  'data-science': Database,
  robotics: Cpu,
}

function buildPolylinePath(points) {
  const width = 420
  const height = 110
  const stepX = width / (points.length - 1)
  return points
    .map((val, idx) => {
      const x = Math.round(idx * stepX)
      const y = Math.round(height - (val / 100) * (height - 16) - 8)
      return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`
    })
    .join(' ')
}

export function PlatformShowcase() {
  const prefersReducedMotion = useReducedMotion()
  const [activeTabId, setActiveTabId] = useState(SITE_CONTENT.platformShowcase.tabs[0].id)
  const containerRef = useRef(null)

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start 85%', 'end 60%'],
  })

  const dashY = useTransform(scrollYProgress, [0, 1], [36, 0])
  const dashScale = useTransform(scrollYProgress, [0, 1], [0.96, 1])

  const activeTab =
    SITE_CONTENT.platformShowcase.tabs.find((t) => t.id === activeTabId) ||
    SITE_CONTENT.platformShowcase.tabs[0]

  const pathD = buildPolylinePath(activeTab.points)

  return (
    <section ref={containerRef} className="px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Lush Cyan-Blue-Indigo Gradient Container matching reference frame 00:10-00:12 */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 1, y: 40, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            prefersReducedMotion ? { duration: 0 } : { duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }
          }
          className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#22D3EE] via-[#3B82F6] to-[#6366F1] p-4 shadow-[0_28px_70px_-28px_rgba(37,99,235,0.45)] sm:rounded-[34px] sm:p-8 lg:p-12"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_15%,rgba(255,255,255,0.35),transparent_48%)]"
          />

          {/* Interactive Dashboard Mockup */}
          <motion.div
            style={prefersReducedMotion ? undefined : { y: dashY, scale: dashScale }}
            className="relative mx-auto overflow-hidden rounded-[22px] border border-white/40 bg-[var(--pb-card)] shadow-[0_28px_80px_-20px_rgba(15,23,42,0.35)] sm:rounded-[26px]"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Obsidian Sidebar */}
              <div className="bg-[#111318] p-5 text-white lg:col-span-3 lg:p-6">
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB] text-white">
                      <Layers className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="font-display text-sm font-bold tracking-tight">
                      Learning Hub
                    </span>
                  </div>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-display text-[10px] font-semibold tracking-wide tabular-nums text-cyan-300">
                    v2.0
                  </span>
                </div>

                <p className="mt-5 font-display text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Select Skill Track
                </p>

                <div className="mt-3 flex flex-wrap gap-1.5 lg:flex-col">
                  {SITE_CONTENT.platformShowcase.tabs.map((tab) => {
                    const Icon = TAB_ICONS[tab.id] || Code2
                    const isSelected = tab.id === activeTabId
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTabId(tab.id)}
                        className={cn(
                          'relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors cursor-pointer sm:text-sm',
                          isSelected
                            ? 'bg-white text-[#111318]'
                            : 'text-slate-300 hover:bg-white/10 hover:text-white'
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{tab.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Main Workspace Area */}
              <div className="p-5 sm:p-7 lg:col-span-9 lg:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pb-border)] pb-5">
                  <div>
                    <p className="font-display text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--pb-muted-soft)]">
                      Curriculum Workspace
                    </p>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--pb-ink)] sm:text-2xl">
                      {activeTab.label} Skill Progression
                    </h2>
                  </div>

                  <Link
                    to="/courses"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#111318] px-4 py-2 text-xs font-semibold text-white transition-transform hover:-translate-y-0.5"
                  >
                    <span>Explore Courses</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeTab.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="mt-6 space-y-5"
                  >
                    {/* Top 3 Structural Metric Cards */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4">
                        <p className="text-xs text-[var(--pb-muted-soft)]">{activeTab.metricLabel}</p>
                        <p className="mt-1.5 font-display text-xl font-bold tabular-nums text-[var(--pb-ink)]">
                          {activeTab.metricValue}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4">
                        <p className="text-xs text-[var(--pb-muted-soft)]">Core Focus</p>
                        <p className="mt-1.5 font-display text-sm font-semibold text-[var(--pb-ink)] sm:text-base">
                          {activeTab.focusLabel}
                        </p>
                      </div>
                      <div className="rounded-2xl border border-[#C7D2FE] bg-gradient-to-br from-[#2563EB] to-[#6366F1] p-4 text-white">
                        <p className="text-xs font-medium text-white/90">Applied Capstone</p>
                        <p className="mt-1.5 font-display text-sm font-semibold leading-snug">
                          {activeTab.activeBuild}
                        </p>
                      </div>
                    </div>

                    {/* Skill Curve Visualization + Stack Chips */}
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                      <div className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 sm:p-5 lg:col-span-8">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[var(--pb-ink)]">
                            Campus Theory → Production Execution Curve
                          </span>
                          <span className="shrink-0 rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-0.5 font-display text-[10px] font-bold text-[var(--pb-eyebrow)]">
                            Guided Labs
                          </span>
                        </div>
                        <div className="mt-4 h-28 w-full">
                          <svg
                            viewBox="0 0 420 110"
                            className="h-full w-full overflow-visible"
                            aria-hidden="true"
                          >
                            <defs>
                              <linearGradient id="curveGrad" x1="0" y1="0" x2="1" y2="0">
                                <stop offset="0%" stopColor="#06B6D4" />
                                <stop offset="50%" stopColor="#3B82F6" />
                                <stop offset="100%" stopColor="#6366F1" />
                              </linearGradient>
                            </defs>
                            <line x1="0" y1="90" x2="420" y2="90" stroke="var(--pb-border)" strokeDasharray="4 4" />
                            <line x1="0" y1="50" x2="420" y2="50" stroke="var(--pb-border)" strokeDasharray="4 4" />
                            <motion.path
                              d={pathD}
                              fill="none"
                              stroke="url(#curveGrad)"
                              strokeWidth="3.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                            />
                          </svg>
                        </div>
                      </div>

                      <div className="flex flex-col justify-between rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-4 sm:p-5 lg:col-span-4">
                        <div>
                          <p className="text-xs font-semibold text-[var(--pb-ink)]">
                            Key Technologies
                          </p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {activeTab.stack.map((tech) => (
                              <span
                                key={tech}
                                className="rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--pb-ink)]"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        </div>
                        <p className="mt-4 text-[11px] text-[var(--pb-muted-soft)]">
                          Structured practical modules &amp; reviews.
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
