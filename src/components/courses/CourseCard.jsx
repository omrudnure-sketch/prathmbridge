import { motion } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { handleCursorSpotlight } from '../../utils/spotlight'
import { cn } from '../../utils/cn'

export function CourseCard({ course, showApplyButton = true }) {
  return (
    <motion.article
      onPointerMove={handleCursorSpotlight}
      whileHover={{ y: -6 }}
      transition={{ type: 'spring', stiffness: 360, damping: 26 }}
      style={{ boxShadow: 'var(--pb-card-shadow)' }}
      className={cn(
        'cursor-spotlight-card group relative flex h-full flex-col overflow-hidden rounded-3xl border bg-[var(--pb-card)] p-5 transition-all duration-300',
        course.featured
          ? 'border-[var(--pb-brand-border)] hover:border-[var(--pb-brand-text)]'
          : 'border-[var(--pb-border)] hover:border-[var(--pb-brand-border)]'
      )}
    >
      {/* Top hover sweep bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 left-0 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-[#0284C7] via-[#38BDF8] to-[#14B8A6] transition-transform duration-300 ease-out group-hover:scale-x-100"
      />

      {/* Top 16:9 Language / Course Visual */}
      <Link
        to={`/courses/${course.slug}/`}
        className="block overflow-hidden rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)]"
        aria-label={`View details for ${course.title}`}
      >
        <div className="aspect-[16/9] w-full overflow-hidden">
          <img
            src={course.bannerImage}
            alt={course.bannerAlt}
            width={640}
            height={360}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
          />
        </div>
      </Link>

      {/* Centered Title & Concise Course Details */}
      <div className="mt-5 flex flex-1 flex-col items-center px-1 text-center">
        <span className="rounded-full border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3 py-0.5 font-display text-[10.5px] font-bold uppercase tracking-[0.12em] text-[var(--pb-eyebrow)]">
          {course.category}
        </span>

        <h3 className="mt-2 font-display text-xl font-bold tracking-tight text-[var(--pb-ink)] transition-colors group-hover:text-[var(--pb-brand-text)]">
          <Link to={`/courses/${course.slug}/`}>
            {course.title}
          </Link>
        </h3>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-[var(--pb-muted)]">
          {course.shortDescription}
        </p>
      </div>

      {/* Centered Side-by-Side Buttons (wrap cleanly on 320px viewports) */}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {showApplyButton && (
          <Button
            to={`/apply/?course=${encodeURIComponent(course.title)}`}
            variant="primary"
            size="sm"
            className="min-w-[116px] flex-1 rounded-full"
          >
            Enroll Now
          </Button>
        )}

        <Button
          to={`/courses/${course.slug}/`}
          variant="secondary"
          size="sm"
          className="min-w-[126px] flex-1 rounded-full group/btn"
        >
          <span>Explore Now</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5"
            aria-hidden="true"
          />
        </Button>
      </div>
    </motion.article>
  )
}
