import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { AlertCircle, ArrowRight, BookOpen, LayoutGrid, List, RefreshCw, Search, X } from 'lucide-react'
import { DEFAULT_COURSE_CATEGORIES } from '../constants/courses'
import { buildCourseCategoriesList } from '../lib/courseMapper'
import { usePublishedCourses } from '../hooks/usePublishedCourses'
import { buildCoursesCollectionSchemas } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Reveal } from '../components/ui/Reveal'
import { CourseCard } from '../components/courses/CourseCard'
import { CtaBanner } from '../components/layout/CtaBanner'
import { cn } from '../utils/cn'

export default function Courses() {
  const { courses, loading, error, refetch } = usePublishedCourses()
  const seoCollector = useSeoCollector()

  const categories = useMemo(
    () =>
      courses.length > 0
        ? buildCourseCategoriesList(courses)
        : ['All Programs', ...DEFAULT_COURSE_CATEGORIES],
    [courses]
  )

  const schemas = useMemo(
    () => buildCoursesCollectionSchemas(seoCollector?.siteUrl, courses),
    [seoCollector?.siteUrl, courses]
  )

  useDocumentMeta({
    exactTitle:
      courses.length > 0
        ? `${courses.length} Technical Courses & Career Tracks | PrathmBridge`
        : 'Technical Courses & Career Tracks | PrathmBridge',
    description:
      'Explore industry-focused programs across FullStack, Frontend, Mobile, Basic CS, AI, Data Science, DevOps, Cyber Security, and UI/UX.',
    path: '/courses',
    schemas,
  })

  const [searchParams, setSearchParams] = useSearchParams()
  const categoryFromUrl = searchParams.get('category')
  const activeCategory = categories.includes(categoryFromUrl) ? categoryFromUrl : 'All Programs'

  const [hoveredCategory, setHoveredCategory] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState('grid')

  const handleCategoryChange = (category) => {
    if (category === 'All Programs') {
      setSearchParams({}, { replace: true })
    } else {
      setSearchParams({ category }, { replace: true })
    }
  }

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return courses.filter((course) => {
      const matchesCategory =
        activeCategory === 'All Programs' || course.category === activeCategory
      if (!matchesCategory) return false
      if (!q) return true
      return (
        course.title.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.shortDescription.toLowerCase().includes(q) ||
        course.technologies.some((tech) => tech.toLowerCase().includes(q))
      )
    })
  }, [courses, activeCategory, searchQuery])

  const domainCount = Math.max(categories.length - 1, 0)

  return (
    <PageTransition>
      {/* Header */}
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <Badge variant="brand">
              {courses.length > 0
                ? `${courses.length} Structured Programs · ${domainCount} Domains`
                : 'Structured Engineering Programs'}
            </Badge>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl lg:text-[2.6rem]">
              Technical Courses Built for Industry Readiness
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--pb-muted)]">
              Filter by domain or search by technology, then click <strong>Enroll Now</strong> or{' '}
              <strong>Explore Now</strong>.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Filter & Search Bar + Course Grid/List */}
      <section className="border-b border-[var(--pb-border)] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="sr-only">Filter and Browse All Courses</h2>
          <div className="space-y-5">
            {/* Glassmorphism cursor-tracking category pills */}
            <div
              role="group"
              aria-label="Filter courses by category"
              onMouseLeave={() => setHoveredCategory(null)}
              className="glass-pill-track inline-flex w-fit max-w-full flex-wrap gap-1 rounded-2xl p-1.5"
            >
              {categories.map((category) => {
                const active = activeCategory === category
                const hasGlassPill = (hoveredCategory || activeCategory) === category
                return (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={active}
                    onMouseEnter={() => setHoveredCategory(category)}
                    onClick={() => handleCategoryChange(category)}
                    className={cn(
                      'relative z-10 whitespace-nowrap rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer sm:text-[13px] lg:rounded-full',
                      active || hoveredCategory === category
                        ? 'text-[var(--pb-brand-text)]'
                        : 'text-[var(--pb-muted)] hover:text-[var(--pb-ink)]'
                    )}
                  >
                    {hasGlassPill && (
                      <motion.span
                        layoutId="course-category-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.78 }}
                        className="glass-pill-capsule absolute inset-0 -z-10 rounded-xl lg:rounded-full"
                      />
                    )}
                    <span>{category}</span>
                  </button>
                )
              })}
            </div>

            {/* Course count + Search input + Grid/List switcher */}
            <div className="flex flex-col gap-3.5 border-b border-[var(--pb-border)] pb-5 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[var(--pb-muted)] tabular-nums">
                {loading && courses.length === 0 ? (
                  'Loading programs...'
                ) : (
                  <>
                    Showing <strong className="text-[var(--pb-ink)]">{filteredCourses.length}</strong>{' '}
                    of {courses.length} courses
                  </>
                )}
              </span>

              <div className="flex items-center gap-2.5">
                <div className="relative min-w-0 flex-1 sm:w-64 lg:w-72">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--pb-muted-soft)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search course or tech..."
                    aria-label="Search courses or technologies"
                    className="w-full rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] py-2 pr-10 pl-10 text-sm text-[var(--pb-ink)] placeholder:text-[var(--pb-muted-soft)] focus:border-[var(--pb-brand)]"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear course search"
                      className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--pb-muted-soft)] hover:text-[var(--pb-ink)] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div
                  role="group"
                  aria-label="Course view layout"
                  className="inline-flex shrink-0 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-surface)] p-1"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    aria-label="Grid card view"
                    className={cn(
                      'rounded-lg p-2 transition-colors cursor-pointer',
                      viewMode === 'grid'
                        ? 'bg-[var(--pb-card)] text-[var(--pb-brand-text)] shadow-2xs'
                        : 'text-[var(--pb-muted)] hover:text-[var(--pb-ink)]'
                    )}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    aria-label="Compact list view"
                    className={cn(
                      'rounded-lg p-2 transition-colors cursor-pointer',
                      viewMode === 'list'
                        ? 'bg-[var(--pb-card)] text-[var(--pb-brand-text)] shadow-2xs'
                        : 'text-[var(--pb-muted)] hover:text-[var(--pb-ink)]'
                    )}
                  >
                    <List className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Courses Grid / Compact List / Loading / Error / Empty */}
          {loading && courses.length === 0 ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-[390px] animate-pulse motion-reduce:animate-none rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-5"
                >
                  <div className="aspect-[16/9] w-full rounded-2xl bg-[var(--pb-surface)]" />
                  <div className="mx-auto mt-5 h-5 w-28 rounded-full bg-[var(--pb-surface)]" />
                  <div className="mx-auto mt-3 h-6 w-3/4 rounded-lg bg-[var(--pb-surface)]" />
                  <div className="mx-auto mt-3 h-10 w-full rounded-lg bg-[var(--pb-surface)]" />
                </div>
              ))}
            </div>
          ) : error && courses.length === 0 ? (
            <div
              role="alert"
              className="mt-10 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-10 text-center"
            >
              <AlertCircle className="mx-auto h-8 w-8 text-[#DC2626]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-bold text-[var(--pb-ink)]">
                Unable to load courses right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-[var(--pb-muted)]">{error}</p>
              <button
                type="button"
                onClick={refetch}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--pb-brand)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--pb-brand-hover)] cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Retry Loading Courses
              </button>
            </div>
          ) : courses.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-[var(--pb-border-strong)] bg-[var(--pb-canvas)] p-12 text-center">
              <BookOpen className="mx-auto h-8 w-8 text-[var(--pb-muted-soft)]" aria-hidden="true" />
              <h2 className="mt-3 font-display text-lg font-bold text-[var(--pb-ink)]">
                Courses are being updated
              </h2>
              <p className="mt-2 text-sm text-[var(--pb-muted)]">
                No published courses are currently available. Please check back shortly or contact our
                admissions desk for batch guidance.
              </p>
              <Button to="/contact" variant="primary" size="md" className="mt-5 rounded-full">
                Contact Admissions
              </Button>
            </div>
          ) : filteredCourses.length > 0 ? (
            viewMode === 'grid' ? (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredCourses.map((course) => (
                  <div key={course.slug}>
                    <CourseCard course={course} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-8 space-y-3">
                {filteredCourses.map((course) => (
                  <article
                    key={course.slug}
                    className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-4 transition-colors hover:border-[var(--pb-border-strong)] sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 items-center gap-4">
                      <Link
                        to={`/courses/${course.slug}`}
                        className="hidden h-16 w-28 shrink-0 overflow-hidden rounded-lg border border-[var(--pb-border)] sm:block"
                      >
                        <img
                          src={course.bannerImage}
                          alt={course.bannerAlt}
                          width={640}
                          height={360}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                      </Link>
                      <div className="min-w-0">
                        <span className="font-display text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
                          {course.category}
                        </span>
                        <h3 className="font-display text-lg font-bold text-[var(--pb-ink)]">
                          <Link
                            to={`/courses/${course.slug}`}
                            className="hover:text-[var(--pb-brand-text)]"
                          >
                            {course.title}
                          </Link>
                        </h3>
                        <p className="mt-0.5 text-sm text-[var(--pb-muted)]">
                          {course.shortDescription}
                        </p>
                      </div>
                    </div>

                    <div className="flex w-full shrink-0 flex-wrap items-center gap-2.5 sm:w-auto">
                      <Button
                        to={`/contact?course=${encodeURIComponent(course.title)}`}
                        variant="primary"
                        size="sm"
                        className="min-w-[116px] flex-1 rounded-full sm:flex-initial"
                      >
                        Enroll Now
                      </Button>
                      <Button
                        to={`/courses/${course.slug}`}
                        variant="secondary"
                        size="sm"
                        className="min-w-[126px] flex-1 rounded-full sm:flex-initial"
                      >
                        <span>Explore Now</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-10 rounded-2xl border border-dashed border-[var(--pb-border-strong)] bg-[var(--pb-canvas)] p-12 text-center"
            >
              <h2 className="font-display text-lg font-bold text-[var(--pb-ink)]">
                No matching courses found
              </h2>
              <p className="mt-2 text-sm text-[var(--pb-muted)]">
                Try clearing your search term or switching back to all program categories.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  handleCategoryChange('All Programs')
                }}
                className="mt-5 rounded-lg bg-[var(--pb-brand)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--pb-brand-hover)] cursor-pointer"
              >
                Reset Filters
              </button>
            </motion.div>
          )}
        </div>
      </section>

      <CtaBanner
        eyebrow="Need Program Guidance?"
        title="Unsure Which Track Matches Your Current Semester or Goal?"
        description="Tell us your academic background and target role—we will help you pick the right starting track."
        primaryCta={{ label: 'Request Counselling', to: '/contact' }}
        secondaryCta={{ label: 'View Placement Support', to: '/placements' }}
      />
    </PageTransition>
  )
}
