import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  GraduationCap,
  Layers,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { usePublishedCourseBySlug } from '../hooks/usePublishedCourseBySlug'
import { usePublishedCourses } from '../hooks/usePublishedCourses'
import {
  buildBreadcrumbSchema,
  buildCourseSchema,
  buildCourseSeoDescription,
  buildCourseSeoTitle,
} from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { NotFoundView } from '../components/ui/NotFoundView'
import { CourseAccordion } from '../components/courses/CourseAccordion'
import { CourseCard } from '../components/courses/CourseCard'

export default function CourseDetail() {
  const { slug } = useParams()
  const { course, loading, error, refetch } = usePublishedCourseBySlug(slug)
  const { courses: allPublishedCourses } = usePublishedCourses()

  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(() => {
    if (!course) return []
    return [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Courses', path: '/courses' },
          { name: course.title, path: `/courses/${course.slug}` },
        ],
        siteUrl
      ),
      buildCourseSchema(course, siteUrl),
    ]
  }, [course, siteUrl])

  useDocumentMeta({
    exactTitle: loading
      ? 'Loading Program Details | PrathmBridge'
      : buildCourseSeoTitle(course),
    description: loading
      ? 'Explore practical technical curriculum details, modules, and applied engineering projects at PrathmBridge.'
      : buildCourseSeoDescription(course),
    path: course ? `/courses/${course.slug}` : `/courses/${slug || 'not-found'}`,
    noindex: !loading && !course,
    schemas,
  })

  if (loading && !course) {
    return (
      <PageTransition>
        <section className="bg-hero-wash border-b border-[var(--pb-border)] py-12 sm:py-16">
          <div className="mx-auto max-w-7xl space-y-4 px-4 sm:px-6 lg:px-8">
            <div className="h-4 w-48 animate-pulse motion-reduce:animate-none rounded bg-[var(--pb-surface)]" />
            <div className="h-6 w-32 animate-pulse motion-reduce:animate-none rounded-full bg-[var(--pb-surface)]" />
            <div className="h-10 w-2/3 animate-pulse motion-reduce:animate-none rounded-xl bg-[var(--pb-surface)]" />
            <div className="h-14 w-3/4 animate-pulse motion-reduce:animate-none rounded-xl bg-[var(--pb-surface)]" />
          </div>
        </section>
        <section className="py-12 sm:py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="space-y-6 lg:col-span-8">
              <div className="h-36 animate-pulse motion-reduce:animate-none rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)]" />
              <div className="h-64 animate-pulse motion-reduce:animate-none rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)]" />
            </div>
            <div className="lg:col-span-4">
              <div className="h-96 animate-pulse motion-reduce:animate-none rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)]" />
            </div>
          </div>
        </section>
      </PageTransition>
    )
  }

  if (error && !course) {
    return (
      <PageTransition>
        <section className="py-20">
          <div className="mx-auto max-w-xl px-4 text-center">
            <div
              role="alert"
              className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-8"
            >
              <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" aria-hidden="true" />
              <h1 className="mt-3 font-display text-xl font-bold text-[var(--pb-ink)]">
                Unable to load course details
              </h1>
              <p className="mt-2 text-sm text-[var(--pb-muted)]">{error}</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={refetch}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--pb-brand)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--pb-brand-hover)] cursor-pointer"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Retry
                </button>
                <Button to="/courses" variant="secondary" size="md">
                  Back to All Courses
                </Button>
              </div>
            </div>
          </div>
        </section>
      </PageTransition>
    )
  }

  if (!course) {
    return (
      <PageTransition>
        <NotFoundView
          badge="404 · Course Unavailable"
          title="We could not find that course."
          description="The link may be outdated or unpublished, or you can browse our full course catalogue."
          primaryCta={{ label: 'Browse All Courses', to: '/courses' }}
          secondaryCta={{ label: 'Contact Us', to: '/contact' }}
        />
      </PageTransition>
    )
  }

  const sameCategory = allPublishedCourses.filter((item) => item.category === course.category)
  const selfIdx = Math.max(
    0,
    sameCategory.findIndex((item) => item.slug === course.slug)
  )
  const peers = sameCategory.filter((item) => item.slug !== course.slug)
  const rotatedPeers = peers.map((_, idx) => peers[(selfIdx + idx) % peers.length])
  const crossPool = allPublishedCourses.filter(
    (item) => item.category !== course.category && item.slug !== course.slug
  )
  const globalIdx = Math.max(
    0,
    allPublishedCourses.findIndex((item) => item.slug === course.slug)
  )
  const fallbackFill =
    crossPool.length > 0
      ? [
          crossPool[globalIdx % crossPool.length],
          crossPool[(globalIdx + 5) % crossPool.length],
        ].filter((item, idx, arr) => item && arr.findIndex((x) => x.slug === item.slug) === idx)
      : []

  const relatedCourses = [...rotatedPeers, ...fallbackFill].slice(0, 3)

  return (
    <PageTransition>
      {/* Course Hero Header */}
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--pb-muted)]"
          >
            <Link
              to="/courses"
              className="inline-flex items-center gap-1 hover:text-[var(--pb-brand-text)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              All Courses
            </Link>
            <span aria-hidden="true">/</span>
            <span>{course.category}</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-[var(--pb-ink)]">{course.title}</span>
          </nav>

          <Reveal>
            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="brand">{course.category}</Badge>
              {course.skillLevel && <Badge variant="teal">{course.skillLevel}</Badge>}
            </div>

            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl lg:text-[2.6rem]">
              {course.title}
            </h1>
            <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--pb-muted)] sm:text-lg">
              {course.overview}
            </p>
          </Reveal>
        </div>
      </section>

      {/* Main Content + Sticky Enquiry Sidebar */}
      <section className="border-b border-[var(--pb-border)] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            {/* Left Main Curriculum Content */}
            <div className="space-y-10 lg:col-span-8">
              {/* Technologies Covered */}
              {course.technologies.length > 0 && (
                <Reveal>
                  <div className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[var(--pb-ink)]">
                      <Layers className="h-4 w-4 text-[var(--pb-brand-text)]" aria-hidden="true" />
                      <span>Important Technologies &amp; Concepts Covered</span>
                    </div>
                    <div className="mt-3.5 flex flex-wrap gap-2">
                      {course.technologies.map((tech, idx) => (
                        <span
                          key={`${tech}-${idx}`}
                          className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--pb-ink)]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}

              {/* Learning Objectives */}
              {course.learningObjectives.length > 0 && (
                <Reveal>
                  <div>
                    <h2 className="font-display text-xl font-bold text-[var(--pb-ink)] sm:text-2xl">
                      Learning Objectives
                    </h2>
                    <ul className="mt-4 space-y-3">
                      {course.learningObjectives.map((obj, idx) => (
                        <li
                          key={`${obj}-${idx}`}
                          className="flex items-start gap-3 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-4 text-sm text-[var(--pb-muted)]"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#0D9488]"
                            aria-hidden="true"
                          />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              )}

              {/* Curriculum Accordion */}
              <Reveal>
                <CourseAccordion modules={course.curriculum} isPlaceholder={false} />
              </Reveal>

              {/* Skills Gained */}
              {course.skillsGained.length > 0 && (
                <Reveal>
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles
                        className="h-4 w-4 text-[var(--pb-brand-text)]"
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                        Skills Students Gain
                      </h2>
                    </div>
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {course.skillsGained.map((skill, idx) => (
                        <div
                          key={`${skill}-${idx}`}
                          className="flex items-center gap-2.5 rounded-xl border border-[var(--pb-teal-border)] bg-[var(--pb-teal-tint)]/60 px-4 py-3 text-sm font-medium text-[var(--pb-teal-ink)]"
                        >
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#0D9488]"
                            aria-hidden="true"
                          />
                          <span>{skill}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </Reveal>
              )}
            </div>

            {/* Right Sticky Program Summary & Apply Box */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-5 sm:p-6">
                <div className="mb-5 overflow-hidden rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)]">
                  <div className="aspect-[16/9] w-full">
                    <img
                      src={course.bannerImage}
                      alt={course.bannerAlt}
                      width={640}
                      height={360}
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>

                <p className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                  Program Snapshot
                </p>
                <p className="mt-2 font-display text-xl font-bold text-[var(--pb-ink)]">
                  {course.title}
                </p>

                <dl className="mt-5 space-y-4 border-t border-[var(--pb-border)] pt-5 text-sm">
                  <div className="flex items-start gap-3">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-muted)]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <dt className="font-medium text-[var(--pb-ink)]">Course Duration</dt>
                      <dd className="break-words text-[var(--pb-muted)]">
                        {course.duration || course.durationDisplay}
                      </dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Award
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-muted)]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <dt className="font-medium text-[var(--pb-ink)]">Skill Level</dt>
                      <dd className="break-words text-[var(--pb-muted)]">{course.skillLevel}</dd>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <GraduationCap
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--pb-muted)]"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <dt className="font-medium text-[var(--pb-ink)]">Eligibility</dt>
                      <dd className="break-words text-[var(--pb-muted)]">{course.eligibility}</dd>
                    </div>
                  </div>
                </dl>

                <div className="mt-6 space-y-2.5">
                  <Button
                    to={`/contact?course=${encodeURIComponent(course.title)}`}
                    variant="primary"
                    size="md"
                    className="w-full whitespace-normal text-center sm:px-6 sm:py-3 sm:text-base group"
                  >
                    <span>Apply Now for This Course</span>
                    <ArrowRight
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Button>
                  <Button to="/courses" variant="secondary" size="md" className="w-full">
                    Compare All Courses
                  </Button>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[var(--pb-muted-soft)]">
                  Pre-selects <strong>{course.title}</strong> in your enquiry.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Related Courses */}
      {relatedCourses.length > 0 && (
        <section className="bg-[var(--pb-surface)]/45 py-14 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl font-bold text-[var(--pb-ink)]">
              More in {course.category}
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedCourses.map((rel) => (
                <CourseCard key={rel.slug} course={rel} />
              ))}
            </div>
          </div>
        </section>
      )}
    </PageTransition>
  )
}
