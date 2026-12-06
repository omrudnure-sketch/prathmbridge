import { useId, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'framer-motion'
import { AlertCircle, ChevronDown, GraduationCap, RefreshCw, User } from 'lucide-react'
import { PLACEMENTS_CONTENT } from '../data/placements'
import { buildBreadcrumbSchema, buildFaqSchema } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { usePublishedPlacements } from '../hooks/usePublishedPlacements'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { SectionHeading } from '../components/ui/SectionHeading'
import { Reveal } from '../components/ui/Reveal'
import { ReadinessCarousel } from '../components/placements/ReadinessCarousel'
import { CtaBanner } from '../components/layout/CtaBanner'
import { cn } from '../utils/cn'

export default function Placements() {
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(
    () => [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Placements & Career Support', path: '/placements/' },
        ],
        siteUrl
      ),
      buildFaqSchema(PLACEMENTS_CONTENT.faqs),
    ],
    [siteUrl]
  )

  useDocumentMeta({
    exactTitle: 'Placements, Career & Technical Interview Prep | PrathmBridge',
    description:
      'Explore technical interview preparation, career preparation workflows, and student placement stories shared directly by PrathmBridge.',
    path: '/placements/',
    schemas,
  })

  const {
    placements,
    loading: placementsLoading,
    error: placementsError,
    refetch: refetchPlacements,
  } = usePublishedPlacements()

  const faqBaseId = useId()
  const prefersReducedMotion = useReducedMotion()
  const [openFaq, setOpenFaq] = useState(0)
  const timelineRef = useRef(null)
  const { scrollYProgress: timelineProgress } = useScroll({
    target: timelineRef,
    offset: ['start 75%', 'end 65%'],
  })

  const {
    eyebrow,
    title,
    intro,
    preparationProcess,
    supportPillars,
    faqs,
  } = PLACEMENTS_CONTENT

  return (
    <PageTransition>
      {/* Header */}
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <Badge variant="brand">{eyebrow}</Badge>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl lg:text-[2.6rem]">
              {title}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--pb-muted)] sm:text-lg">
              {intro}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Published Student Placements */}
      <section className="border-b border-[var(--pb-border)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Student Placements"
              title="Student Placement Stories"
              description="Verified placement outcomes shared directly by PrathmBridge."
            />
          </Reveal>

          {placementsLoading ? (
            <div
              className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
              aria-label="Loading placement stories"
            >
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="overflow-hidden rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)]"
                >
                  <div className="aspect-[4/3] w-full animate-pulse bg-[var(--pb-card-subtle)]" />
                  <div className="space-y-3 p-6">
                    <div className="h-5 w-1/2 animate-pulse rounded bg-[var(--pb-card-subtle)]" />
                    <div className="h-4 w-full animate-pulse rounded bg-[var(--pb-card-subtle)]" />
                    <div className="h-4 w-4/5 animate-pulse rounded bg-[var(--pb-card-subtle)]" />
                  </div>
                </div>
              ))}
            </div>
          ) : placementsError ? (
            <div className="mt-10 rounded-[24px] border border-rose-200 bg-rose-50/70 p-8 text-center">
              <AlertCircle className="mx-auto h-7 w-7 text-rose-600" aria-hidden="true" />
              <p className="mt-3 font-display text-base font-semibold text-[var(--pb-ink)]">
                Unable to load placement stories right now.
              </p>
              <p className="mt-1 text-sm text-[var(--pb-muted)]">{placementsError}</p>
              <button
                type="button"
                onClick={refetchPlacements}
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-4 py-2 text-xs font-semibold text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:text-[var(--pb-brand-text)] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>
          ) : placements.length === 0 ? (
            <div className="mt-10 rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] px-6 py-14 text-center shadow-xs">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-[var(--pb-brand-text)]">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-4 font-display text-lg font-semibold text-[var(--pb-ink)]">
                Placement stories will be shared here soon.
              </p>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {placements.map((placement, idx) => (
                <Reveal key={placement.id} delay={Math.min(idx * 0.05, 0.25)}>
                  <article
                    style={{ boxShadow: 'var(--pb-card-shadow)' }}
                    className="flex h-full flex-col overflow-hidden rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] transition-colors hover:border-[#94B3D8]"
                  >
                    <div className="aspect-[4/3] w-full overflow-hidden border-b border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                      {placement.photoUrl ? (
                        <img
                          src={placement.photoUrl}
                          alt={placement.name}
                          width={640}
                          height={480}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-[var(--pb-muted-soft)]">
                          <User className="h-12 w-12" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <h3 className="font-display text-lg font-bold tracking-tight text-[var(--pb-ink)]">
                        {placement.name}
                      </h3>
                      <p className="mt-2.5 text-sm leading-relaxed text-[var(--pb-muted)]">
                        {placement.description}
                      </p>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Interactive Career Readiness Carousel */}
      <section className="border-b border-[var(--pb-border)] py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Support Framework"
              title="Core Career Preparation Modules"
              description="Cycle through the four readiness stages built into our technical training."
            />
          </Reveal>

          <Reveal delay={0.08} className="mt-10">
            <ReadinessCarousel items={supportPillars} />
          </Reveal>
        </div>
      </section>

      {/* 5-Stage Preparation Process Timeline with scroll-drawn progress line */}
      <section className="border-b border-[var(--pb-border)] bg-[var(--pb-surface)]/45 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Step-by-Step Roadmap"
              title="The Placement Preparation Sequence"
              description="How technical skill is systematically translated into interview readiness."
            />
          </Reveal>

          <div ref={timelineRef} className="relative mt-10 pl-0 sm:pl-6">
            {/* Scroll-linked vertical progress rail */}
            <div
              aria-hidden="true"
              className="absolute top-6 bottom-6 left-0 hidden w-0.5 bg-[var(--pb-border)] sm:block"
            >
              <motion.div
                style={prefersReducedMotion ? undefined : { scaleY: timelineProgress }}
                className="h-full w-full origin-top bg-gradient-to-b from-[var(--pb-brand)] to-[#0D9488]"
              />
            </div>

            <div className="space-y-4">
              {preparationProcess.map((stage, idx) => (
                <Reveal key={stage.step} delay={idx * 0.05}>
                  <motion.div
                    whileHover={{ x: 4 }}
                    transition={{ duration: 0.18 }}
                    className="grid grid-cols-1 gap-4 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 transition-colors hover:border-[#94B3D8] md:grid-cols-12 md:items-center"
                  >
                    <div className="flex items-center gap-4 md:col-span-4">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#24324C] bg-[#141A24] font-display text-sm font-bold tabular-nums text-white">
                        {stage.step}
                      </span>
                      <h3 className="font-display text-lg font-bold text-[var(--pb-ink)]">{stage.title}</h3>
                    </div>
                    <p className="text-sm leading-relaxed text-[var(--pb-muted)] md:col-span-8 md:text-base">
                      {stage.description}
                    </p>
                  </motion.div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Career Support FAQs */}
      <section className="border-b border-[var(--pb-border)] bg-[var(--pb-surface)]/45 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Frequently Asked Questions"
              title="Clarity on Career & Placement Preparation"
              align="center"
            />
          </Reveal>

          <div className="mt-10 space-y-3">
            {faqs.map((faq, index) => {
              const isOpen = openFaq === index
              const faqPanelId = `${faqBaseId}-faq-${index}`
              return (
                <div
                  key={faq.question}
                  className={cn(
                    'overflow-hidden rounded-xl border bg-[var(--pb-card)] transition-colors',
                    isOpen ? 'border-[var(--pb-border-strong)]' : 'border-[var(--pb-border)]'
                  )}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={faqPanelId}
                    onClick={() => setOpenFaq(isOpen ? -1 : index)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-[var(--pb-canvas)] cursor-pointer"
                  >
                    <span className="font-display text-sm font-bold text-[var(--pb-ink)] sm:text-base">
                      {faq.question}
                    </span>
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
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22 }}
                        className="overflow-hidden"
                      >
                        <div id={faqPanelId} className="border-t border-[var(--pb-border)] px-6 py-4 text-sm leading-relaxed text-[var(--pb-muted)]">
                          {faq.answer}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
          <div className="mt-8 text-center">
            <Link
              to="/placement-assistance-policy/"
              className="inline-flex items-center text-xs font-semibold text-[var(--pb-brand-text)] underline underline-offset-4 hover:opacity-85 sm:text-sm"
            >
              Read our full Placement Assistance Policy
            </Link>
          </div>
        </div>
      </section>

      <CtaBanner
        eyebrow="Prepare With Purpose"
        title="Ready to Build Interview-Grade Projects and Skills?"
        description="Explore our programs or connect with our team to understand how technical training and career preparation work together."
      />
    </PageTransition>
  )
}
