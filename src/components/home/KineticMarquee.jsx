import { useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { SITE_CONTENT } from '../../data/siteContent'

export function KineticMarquee() {
  const sectionRef = useRef(null)
  const isInView = useInView(sectionRef, { amount: 0.05 })
  const prefersReducedMotion = useReducedMotion()
  const items = SITE_CONTENT.kineticMarquee

  return (
    <section ref={sectionRef} aria-label="Core industry disciplines" className="px-4 py-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="relative overflow-hidden rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-card)] py-7 sm:py-9"
        >
          {/* Edge fades */}
          <div
            aria-hidden="true"
            style={{ background: 'linear-gradient(to right, var(--pb-card), transparent)' }}
            className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-28"
          />
          <div
            aria-hidden="true"
            style={{ background: 'linear-gradient(to left, var(--pb-card), transparent)' }}
            className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-28"
          />

          {prefersReducedMotion ? (
            <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 px-6">
              {items.map((item) => (
                <span
                  key={item}
                  className="font-display text-2xl font-medium tracking-tight text-[var(--pb-ink)] sm:text-4xl"
                >
                  {item}
                </span>
              ))}
            </div>
          ) : (
            <motion.div
              className="flex w-max items-center gap-10"
              animate={isInView ? { x: ['0%', '-50%'] } : undefined}
              transition={{ duration: 28, ease: 'linear', repeat: Infinity }}
            >
              {[...items, ...items].map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="inline-flex shrink-0 items-center gap-10 font-display text-3xl font-medium tracking-tight text-[var(--pb-ink)] sm:text-5xl"
                >
                  <span>{item}</span>
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--pb-muted-soft)]/50" aria-hidden="true" />
                </span>
              ))}
            </motion.div>
          )}
        </div>
      </div>
    </section>
  )
}
