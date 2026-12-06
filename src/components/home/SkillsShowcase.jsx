import { useMemo } from 'react'
import { ArrowRight, Compass, Layers, LayoutTemplate, Smartphone, Terminal } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SITE_CONTENT } from '../../data/siteContent'
import { usePublishedCourses } from '../../hooks/usePublishedCourses'
import { SectionHeading } from '../ui/SectionHeading'
import { Reveal } from '../ui/Reveal'
import { handleCursorSpotlight } from '../../utils/spotlight'

function PathwayRouteIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="6" cy="18" r="2.25" />
      <circle cx="18" cy="6" r="2.25" />
      <path d="M8.25 18H13a3 3 0 003-3v-2a3 3 0 013-3h-1M16 6h-4a3 3 0 00-3 3v3" />
    </svg>
  )
}

const DOMAIN_ICONS = [Layers, LayoutTemplate, Smartphone, Terminal, Compass]

function formatCourseChipLabel(title) {
  return String(title || '').replace(/\s+Development$/i, '').trim()
}

export function SkillsShowcase() {
  const { eyebrow, title, subtitle, domains } = SITE_CONTENT.skillsShowcase
  const { courses } = usePublishedCourses()

  const coursesByCategory = useMemo(() => {
    const grouped = new Map()
    for (const course of courses) {
      if (!course?.category) continue
      if (!grouped.has(course.category)) {
        grouped.set(course.category, [])
      }
      grouped.get(course.category).push(course)
    }
    for (const [, list] of grouped.entries()) {
      list.sort(
        (a, b) =>
          Number(Boolean(b.featured)) - Number(Boolean(a.featured)) ||
          (a.displayOrder ?? 999) - (b.displayOrder ?? 999)
      )
    }
    return grouped
  }, [courses])

  return (
    <section id="skills" className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <SectionHeading eyebrow={eyebrow} title={title} description={subtitle} />
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {domains.map((domain, idx) => {
            const Icon = DOMAIN_ICONS[idx] || Layers
            const categoryCourses = domain.categoryKey
              ? coursesByCategory.get(domain.categoryKey) || []
              : []
            const visibleCourses = categoryCourses.slice(0, 4)
            const extraCount = Math.max(0, categoryCourses.length - visibleCourses.length)

            return (
              <Reveal key={domain.id} delay={idx * 0.04}>
                <div
                  onPointerMove={handleCursorSpotlight}
                  style={{ boxShadow: 'var(--pb-card-shadow)' }}
                  className="cursor-spotlight-card group flex h-full flex-col justify-between rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 transition-colors duration-200 hover:border-[var(--pb-border-strong)]"
                >
                  <div>
                    <div className="flex items-start gap-3.5">
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] text-black">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-sans text-xs font-medium text-[var(--pb-muted-soft)]">
                          {domain.tag}
                        </p>
                        <h3 className="mt-0.5 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
                          {domain.title}
                        </h3>
                      </div>
                    </div>

                    <p className="mt-3.5 font-sans text-sm leading-relaxed text-[var(--pb-muted)]">
                      {domain.description}
                    </p>
                  </div>

                  <div className="mt-5 space-y-3.5 border-t border-[var(--pb-border)] pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {visibleCourses.length > 0 ? (
                        <>
                          {visibleCourses.map((course) => (
                            <Link
                              key={course.slug}
                              to={`/courses/${course.slug}/`}
                              className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-border)] hover:text-[var(--pb-brand-text)]"
                            >
                              {categoryCourses.length <= 2
                                ? course.title
                                : formatCourseChipLabel(course.title)}
                            </Link>
                          ))}
                          {extraCount > 0 && domain.recommendedLink && (
                            <Link
                              to={domain.recommendedLink.to}
                              className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--pb-muted)] transition-colors hover:border-[var(--pb-brand-border)] hover:text-[var(--pb-brand-text)]"
                            >
                              +{extraCount} more
                            </Link>
                          )}
                        </>
                      ) : (
                        domain.tools.map((tool) => (
                          <span
                            key={tool}
                            className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--pb-ink)]"
                          >
                            {tool}
                          </span>
                        ))
                      )}
                    </div>
                    {domain.recommendedLink && (
                      <Link
                        to={domain.recommendedLink.to}
                        className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--pb-brand-text)] hover:underline"
                      >
                        <span>{domain.recommendedLink.label}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              </Reveal>
            )
          })}

          <Reveal delay={domains.length * 0.04}>
            <div
              style={{ boxShadow: 'var(--pb-card-shadow)' }}
              className="flex h-full flex-col justify-between rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-6"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] text-black">
                    <PathwayRouteIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-sans text-xs font-medium text-[var(--pb-muted-soft)]">
                      Guided Pathways
                    </p>
                    <h3 className="mt-0.5 font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]">
                      Not sure which track fits best?
                    </h3>
                  </div>
                </div>
                <p className="mt-3.5 font-sans text-sm leading-relaxed text-[var(--pb-muted)]">
                  Compare FullStack, Frontend, Mobile, Basic CS, and Specialized courses side by
                  side or request guidance from our team.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[var(--pb-border)] pt-4">
                <Link
                  to="/courses/"
                  className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--pb-brand-text)] hover:underline"
                >
                  <span>Browse All Programs</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/contact/"
                  className="font-sans text-xs font-semibold text-[var(--pb-muted)] transition-colors hover:text-[var(--pb-ink)]"
                >
                  Request Guidance
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}
