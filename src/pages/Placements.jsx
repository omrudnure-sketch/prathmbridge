import { useId, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion, useScroll } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { PLACEMENTS_CONTENT } from '../data/placements'
import { buildBreadcrumbSchema, buildFaqSchema } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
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
          { name: 'Placements & Career Support', path: '/placements' },
        ],
        siteUrl
      ),
      buildFaqSchema(PLACEMENTS_CONTENT.faqs),
    ],
    [siteUrl]
  )

  useDocumentMeta({
    exactTitle: 'Career Preparation & Placement Support | PrathmBridge',
    description:
      'See how PrathmBridge prepares college students for engineering interviews via DSA drills, GitHub project reviews, and mock interviews.',
    path: '/placements',
    schemas,
  })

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
