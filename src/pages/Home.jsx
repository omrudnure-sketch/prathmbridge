import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  ArrowRight,
  BookOpenCheck,
  BriefcaseBusiness,
  Code2,
  Compass,
  FolderGit2,
  Layers3,
  Sparkles,
  TerminalSquare,
} from 'lucide-react'
import { SITE_CONTENT } from '../data/siteContent'
import { buildHomeSchemas } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Button } from '../components/ui/Button'
import { SectionHeading } from '../components/ui/SectionHeading'
import { Reveal } from '../components/ui/Reveal'
import { PlatformShowcase } from '../components/home/PlatformShowcase'
import { KineticMarquee } from '../components/home/KineticMarquee'
import { ImpactBento } from '../components/home/ImpactBento'
import { SkillsShowcase } from '../components/home/SkillsShowcase'
import { FaqSection } from '../components/home/FaqSection'

const STAGE_ICONS = [BookOpenCheck, Code2, TerminalSquare, BriefcaseBusiness]

export default function Home() {
  const seoCollector = useSeoCollector()
  const homeSchemas = useMemo(() => buildHomeSchemas(seoCollector?.siteUrl), [seoCollector?.siteUrl])

  useDocumentMeta({
    exactTitle: 'PrathmBridge | Practical Tech & Engineering Skills',
    description:
      'Bridge campus learning and tech careers through applied projects in AI & ML, AI Agents, Software Development, Data Science, and Robotics.',
    path: '/',
    schemas: homeSchemas,
  })

  const prefersReducedMotion = useReducedMotion()
  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const smoothX = useSpring(mouseX, { stiffness: 160, damping: 24, mass: 0.6 })
  const smoothY = useSpring(mouseY, { stiffness: 160, damping: 24, mass: 0.6 })

  const ringX = useTransform(smoothX, [-0.5, 0.5], [-16, 16])
  const ringY = useTransform(smoothY, [-0.5, 0.5], [-12, 12])
  const pill1X = useTransform(smoothX, [-0.5, 0.5], [-7, 7])
  const pill1Y = useTransform(smoothY, [-0.5, 0.5], [-5, 5])
  const pill1Rotate = useTransform(smoothX, [-0.5, 0.5], [-4, 4])
  const pill2X = useTransform(smoothX, [-0.5, 0.5], [7, -7])
  const pill2Y = useTransform(smoothY, [-0.5, 0.5], [5, -5])
  const pill2Rotate = useTransform(smoothX, [-0.5, 0.5], [5, -5])

  const handleHeroPointerMove = (event) => {
    if (prefersReducedMotion || event.pointerType === 'touch') return
    const rect = event.currentTarget.getBoundingClientRect()
    mouseX.set((event.clientX - rect.left) / rect.width - 0.5)
    mouseY.set((event.clientY - rect.top) / rect.height - 0.5)
  }

  const handleHeroPointerLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
  }

  return (
    <PageTransition>
      {/* 1. CENTERED HERO SECTION (Reference 00:00 - 00:09) */}
      <section
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        className="bg-hero-wash relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24"
      >
        {/* Faint concentric architectural rings behind Hero headline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <motion.div
            style={prefersReducedMotion ? undefined : { x: ringX, y: ringY }}
            initial={prefersReducedMotion ? false : { opacity: 0.25, scale: 0.78 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="relative"
          >
            <div className="h-[340px] w-[340px] rounded-full border border-[var(--pb-border)] opacity-55 sm:h-[460px] sm:w-[460px]" />
            <div className="absolute inset-[-70px] rounded-full border border-[var(--pb-border)] opacity-35" />
          </motion.div>
        </div>

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          {/* Expressive Two-Line Display Headline with Inline Animated UI Pills */}
          <motion.h1
            initial={prefersReducedMotion ? false : { opacity: 1, y: 34, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.72, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="font-display text-[2.45rem] font-semibold tracking-[-0.04em] text-[var(--pb-ink)] leading-[1.08] sm:text-6xl lg:text-[4.85rem]"
          >
            <span className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:gap-x-4">
              <span>{SITE_CONTENT.hero.headlineLine1Start}</span>{' '}
              <motion.span
                aria-hidden="true"
                style={
                  prefersReducedMotion
                    ? undefined
                    : { x: pill1X, y: pill1Y, rotate: pill1Rotate }
                }
                initial={prefersReducedMotion ? false : { scale: 0.68, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.14 }}
                className="inline-flex h-10 w-20 items-center justify-center gap-1 rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 shadow-md sm:h-13 sm:w-28"
              >
                <span className="h-3 w-1.5 rounded-full bg-[#22D3EE]" />
                <span className="h-5 w-1.5 rounded-full bg-[#3B82F6]" />
                <span className="h-7 w-1.5 rounded-full bg-[#6366F1]" />
                <span className="h-4 w-1.5 rounded-full bg-[#0D9488]" />
                <span className="h-6 w-1.5 rounded-full bg-[#38BDF8]" />
              </motion.span>{' '}
              <span>{SITE_CONTENT.hero.headlineLine1End}</span>
            </span>{' '}

            <span className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 sm:mt-2 sm:gap-x-4">
              <span>{SITE_CONTENT.hero.headlineLine2Start}</span>{' '}
              <motion.span
                aria-hidden="true"
                style={
                  prefersReducedMotion
                    ? undefined
                    : { x: pill2X, y: pill2Y, rotate: pill2Rotate }
                }
                initial={prefersReducedMotion ? false : { scale: 0.68, rotate: 10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.22 }}
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#06B6D4] via-[#2563EB] to-[#6366F1] text-white shadow-lg sm:h-14 sm:w-14"
              >
                <Sparkles className="h-5 w-5 sm:h-6 sm:w-6" />
              </motion.span>{' '}
              <span>{SITE_CONTENT.hero.headlineLine2End}</span>
            </span>
          </motion.h1>

          <motion.p
            initial={prefersReducedMotion ? false : { opacity: 1, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.64, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[var(--pb-muted)] sm:text-lg"
          >
            {SITE_CONTENT.hero.subheadline}
          </motion.p>

          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 1, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="mt-8 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Button
              to={SITE_CONTENT.hero.primaryCta.to}
              variant="secondary"
              size="lg"
              className="rounded-full px-7"
            >
              {SITE_CONTENT.hero.primaryCta.label}
            </Button>
            <Button
              to={SITE_CONTENT.hero.secondaryCta.to}
              variant="primary"
              size="lg"
              className="group rounded-full px-7"
            >
              {SITE_CONTENT.hero.secondaryCta.label}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* 2. GRADIENT-FRAMED INTERACTIVE LEARNING WORKSPACE (Reference 00:10 - 00:12) */}
      <PlatformShowcase />

      {/* 3. INTRODUCTION / ABOUT US SECTION */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div
          style={{ boxShadow: 'var(--pb-card-shadow)' }}
          className="mx-auto max-w-7xl rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-10 lg:p-12"
        >
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <Reveal>
                <p className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-[var(--pb-muted-soft)]">
                  {SITE_CONTENT.trustIntro.eyebrow}
                </p>
                <h2 className="mt-2.5 font-display text-2xl font-semibold tracking-[-0.03em] text-[var(--pb-ink)] leading-[1.18] sm:text-3xl lg:text-[2.35rem]">
                  {SITE_CONTENT.trustIntro.title}
                </h2>
                <p className="mt-4 font-sans text-base leading-relaxed text-[var(--pb-muted)]">
                  {SITE_CONTENT.trustIntro.lead}
                </p>
              </Reveal>

              <div className="mt-7 divide-y divide-[var(--pb-border)] border-y border-[var(--pb-border)]">
                {SITE_CONTENT.trustIntro.highlights.map((item, idx) => (
                  <Reveal key={item.label} delay={idx * 0.04}>
                    <div className="grid grid-cols-1 gap-1.5 py-3.5 sm:grid-cols-12 sm:items-baseline sm:gap-4">
                      <span className="font-display text-sm font-semibold text-[var(--pb-ink)] sm:col-span-4">
                        {item.label}
                      </span>
                      <span className="font-sans text-sm leading-relaxed text-[var(--pb-muted)] sm:col-span-8">
                        {item.text}
                      </span>
                    </div>
                  </Reveal>
                ))}
              </div>

              <div className="mt-6">
                <Link
                  to="/about"
                  className="inline-flex items-center gap-1.5 font-sans text-sm font-semibold text-[var(--pb-ink)] transition-colors hover:underline"
                >
                  <span>Learn more about PrathmBridge</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <Reveal delay={0.08}>
                <div className="overflow-hidden rounded-[22px] border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]">
                  <div className="aspect-[16/10] w-full">
                    <img
                      src="/images/hero-student.jpg"
                      alt="College student confident and ready for industry engineering"
                      width={1024}
                      height={435}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-[48%_15%]"
                    />
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* 4. KINETIC TYPOGRAPHY MARQUEE STRIP */}
      <KineticMarquee />

      {/* 5. INTERACTIVE METRICS & STUDIO BENTO */}
      <ImpactBento />

      {/* 7. SKILLS & TECHNOLOGY SHOWCASE */}
      <SkillsShowcase />

      {/* 8. LEARNING METHODOLOGY & PROCESS */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <SectionHeading
              eyebrow={SITE_CONTENT.learningJourney.eyebrow}
              title={SITE_CONTENT.learningJourney.title}
              description={SITE_CONTENT.learningJourney.subtitle}
            />
          </Reveal>

          <div
            style={{ boxShadow: 'var(--pb-card-shadow)' }}
            className="mt-8 overflow-hidden rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-card)]"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4">
              {SITE_CONTENT.learningJourney.stages.map((stage, index) => {
                const Icon = STAGE_ICONS[index] || Code2
                const borderClasses =
                  index === 0
                    ? 'border-b border-[var(--pb-border)] md:border-r lg:border-b-0 lg:border-r'
                    : index === 1
                      ? 'border-b border-[var(--pb-border)] lg:border-b-0 lg:border-r'
                      : index === 2
                        ? 'border-b border-[var(--pb-border)] md:border-b-0 md:border-r lg:border-r'
                        : ''

                return (
                  <Reveal
                    key={stage.step}
                    delay={index * 0.04}
                    className={`p-6 transition-colors duration-200 hover:bg-[var(--pb-card-subtle)] sm:p-7 ${borderClasses}`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-xs font-semibold uppercase tracking-[0.14em] tabular-nums text-[var(--pb-muted-soft)]">
                        Step {stage.step}
                      </span>
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-black">
                        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="mt-5 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
                      {stage.name}
                    </h3>
                    <p className="mt-1 font-sans text-xs font-semibold text-[var(--pb-brand-text)]">
                      {stage.headline}
                    </p>
                    <p className="mt-3 font-sans text-sm leading-relaxed text-[var(--pb-muted)]">
                      {stage.description}
                    </p>
                  </Reveal>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 9. INDUSTRY-ORIENTED OPPORTUNITIES */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div
            style={{ boxShadow: 'var(--pb-card-shadow)' }}
            className="rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-10 lg:p-12"
          >
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
              <Reveal className="lg:col-span-5">
                <SectionHeading
                  eyebrow={SITE_CONTENT.whyChooseUs.eyebrow}
                  title={SITE_CONTENT.whyChooseUs.title}
                  description={SITE_CONTENT.whyChooseUs.subtitle}
                />
              </Reveal>

              <div className="divide-y divide-[var(--pb-border)] lg:col-span-7">
                {SITE_CONTENT.whyChooseUs.items.map((item, idx) => {
                  const icons = [Layers3, FolderGit2, Code2, Compass, BriefcaseBusiness]
                  const Icon = icons[idx] || Layers3

                  return (
                    <Reveal key={item.id} delay={idx * 0.04}>
                      <div className="flex items-start gap-4 py-4 first:pt-0 last:pb-0 sm:py-5">
                        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-black">
                          <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-display text-base font-semibold tracking-[-0.015em] text-[var(--pb-ink)] sm:text-lg">
                            {item.title}
                          </h3>
                          <p className="mt-1 font-sans text-sm leading-relaxed text-[var(--pb-muted)]">
                            {item.description}
                          </p>
                        </div>
                      </div>
                    </Reveal>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 10. FAQ SECTION */}
      <FaqSection />
    </PageTransition>
  )
}
