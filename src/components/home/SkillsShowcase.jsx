import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { SITE_CONTENT } from '../../data/siteContent'
import { SectionHeading } from '../ui/SectionHeading'
import { Reveal } from '../ui/Reveal'
import { handleCursorSpotlight } from '../../utils/spotlight'

function MlMatrixIcon({ className }) {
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
      <circle cx="5" cy="7" r="2" />
      <circle cx="5" cy="17" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="19" cy="7" r="2" />
      <circle cx="19" cy="17" r="2" />
      <path d="M6.7 8.2L10.3 10.8M6.7 15.8L10.3 13.2M13.7 10.8L17.3 8.2M13.7 13.2L17.3 15.8" />
    </svg>
  )
}

function AgentFlowIcon({ className }) {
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
      <rect x="3" y="4" width="6" height="6" rx="1.5" />
      <rect x="15" y="4" width="6" height="6" rx="1.5" />
      <rect x="15" y="14" width="6" height="6" rx="1.5" />
      <path d="M9 7h6M6 10v5a2 2 0 002 2h7" />
    </svg>
  )
}

function CodeArchitectureIcon({ className }) {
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
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9h18M8 13.5l2 2-2 2M12.5 17.5h3.5" />
    </svg>
  )
}

function DataTrendIcon({ className }) {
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
      <path d="M4 19V5M4 19h16M8 15v-3M12 15V9M16 15V7M20 15v-5" />
    </svg>
  )
}

function RoboticsAxisIcon({ className }) {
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
      <path d="M5 20h14M8 20v-4l5-6 4 3M17 13l2-2M17 13l2 2" />
      <circle cx="8" cy="16" r="1.5" />
      <circle cx="13" cy="10" r="1.5" />
    </svg>
  )
}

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

const DOMAIN_ICONS = [
  MlMatrixIcon,
  AgentFlowIcon,
  CodeArchitectureIcon,
  DataTrendIcon,
  RoboticsAxisIcon,
]

export function SkillsShowcase() {
  const { eyebrow, title, subtitle, domains } = SITE_CONTENT.skillsShowcase

  return (
    <section id="skills" className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <SectionHeading eyebrow={eyebrow} title={title} description={subtitle} />
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {domains.map((domain, idx) => {
            const Icon = DOMAIN_ICONS[idx] || CodeArchitectureIcon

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
                        <Icon className="h-5 w-5" />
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
                      {domain.tools.map((tool) => (
                        <span
                          key={tool}
                          className="rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-2.5 py-1 font-sans text-xs font-medium text-[var(--pb-ink)]"
                        >
                          {tool}
                        </span>
                      ))}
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
                  Compare full-stack, data, AI, and foundational CS programs side by side or request guidance from our team.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-[var(--pb-border)] pt-4">
                <Link
                  to="/courses"
                  className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[var(--pb-brand-text)] hover:underline"
                >
                  <span>Browse All Programs</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/contact"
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
