import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react'
import { SITE_CONTENT } from '../../data/siteContent'
import { usePublishedCourses } from '../../hooks/usePublishedCourses'
import { AnimatedCounter } from '../ui/AnimatedCounter'
import { resolvePublicAssetUrl } from '../../utils/assets'
import { handleCursorSpotlight } from '../../utils/spotlight'

export function ImpactBento() {
  const prefersReducedMotion = useReducedMotion()
  const { courses } = usePublishedCourses()
  const slides = useMemo(() => {
    return SITE_CONTENT.impactShowcase.slides.map((slide, idx) =>
      idx === 0 && courses.length > 0 ? { ...slide, value: courses.length } : slide
    )
  }, [courses.length])
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    if (prefersReducedMotion || paused || slides.length <= 1) return
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length)
    }, 4400)
    return () => clearInterval(timer)
  }, [prefersReducedMotion, paused, slides.length])

  const current = slides[index]
  const progressPct = ((index + 1) / slides.length) * 100

  return (
    <section aria-label="Platform highlights" className="px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Deep Navy-to-Cyan Counter Card matching frame 00:18-00:21 */}
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[30px] bg-gradient-to-br from-[#070B19] via-[#0F2A6B] to-[#38BDF8] p-7 text-white shadow-[0_24px_60px_-24px_rgba(15,42,107,0.5)] sm:min-h-[390px] sm:p-10 lg:col-span-7"
        >
          <div className="flex items-start justify-between gap-4">
            <p className="max-w-xs text-sm font-medium text-slate-200 sm:text-base">
              Curriculum numbers that define our structure
            </p>
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/12 backdrop-blur-md">
              <Layers className="h-5 w-5 text-white" aria-hidden="true" />
            </span>
          </div>

          <div className="my-6 min-h-[155px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.label}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              >
                <p className="text-sm font-semibold text-cyan-200 sm:text-base">
                  {current.label}
                </p>
                <div className="mt-1 bg-gradient-to-b from-white via-white/90 to-white/20 bg-clip-text font-display text-7xl font-bold tracking-tighter text-transparent sm:text-8xl">
                  <AnimatedCounter value={current.value} suffix={current.suffix} />
                </div>
                <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-200/90 sm:text-sm">
                  {current.caption}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Bottom Progress Line & Arrows */}
          <div className="flex items-center justify-between gap-5">
            <div className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-white/20">
              <motion.div
                className="h-full rounded-full bg-white"
                animate={{ width: `${progressPct}%` }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev - 1 + slides.length) % slides.length)}
                aria-label="Previous metric"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => (prev + 1) % slides.length)}
                aria-label="Next metric"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Visual Engineering Showcase Card */}
        <motion.div
          onPointerMove={handleCursorSpotlight}
          whileHover={{ y: -4 }}
          transition={{ type: 'spring', stiffness: 320, damping: 24 }}
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="cursor-spotlight-card group relative overflow-hidden rounded-[30px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-3 lg:col-span-5"
        >
          <div className="relative h-full min-h-[280px] w-full overflow-hidden rounded-[22px] bg-[var(--pb-card-subtle)]">
            <img
              src={resolvePublicAssetUrl('images/engineering-studio-sm.webp')}
              srcSet={`${resolvePublicAssetUrl('images/engineering-studio-sm.webp')} 640w, ${resolvePublicAssetUrl('images/engineering-studio.webp')} 1024w`}
              sizes="(max-width: 1024px) 100vw, 42vw"
              alt="College engineering students collaborating on software and robotics builds in the studio"
              width={1024}
              height={576}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-x-4 bottom-4 rounded-2xl border border-white/40 bg-white/90 px-4 py-3 backdrop-blur-md">
              <p className="font-display text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                Applied Engineering Studio
              </p>
              <p className="mt-0.5 font-display text-sm font-bold text-[var(--pb-ink)]">
                Built around real workflows, code reviews &amp; capstones
              </p>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
