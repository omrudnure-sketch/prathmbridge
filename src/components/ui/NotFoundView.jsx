import { Compass } from 'lucide-react'
import { Badge } from './Badge'
import { Button } from './Button'

export function NotFoundView({
  badge = '404 · Page Not Found',
  title = 'This page does not exist.',
  description = 'Check the URL or head back to explore our technical courses and career pathways.',
  primaryCta = { label: 'Back to Home', to: '/' },
  secondaryCta = { label: 'Browse Courses', to: '/courses' },
}) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6 sm:py-24">
      <div
        style={{ boxShadow: 'var(--pb-card-shadow)' }}
        className="mx-auto max-w-md rounded-3xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-8 sm:p-10"
      >
        <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] text-[var(--pb-brand-text)]">
          <Compass className="h-8 w-8" aria-hidden="true" />
        </div>

        <p className="mt-5 font-display text-4xl font-extrabold tracking-tight tabular-nums text-[var(--pb-ink)] sm:text-5xl">
          404
        </p>

        <div className="mt-5">
          <Badge variant="brand">{badge}</Badge>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[var(--pb-ink)] sm:text-3xl">
            {title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--pb-muted)] sm:text-base">
            {description}
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <h2 className="sr-only">Navigation options</h2>
            {primaryCta && (
              <Button to={primaryCta.to} variant="primary" size="md" className="rounded-full px-6">
                {primaryCta.label}
              </Button>
            )}
            {secondaryCta && (
              <Button to={secondaryCta.to} variant="secondary" size="md" className="rounded-full px-6">
                {secondaryCta.label}
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
