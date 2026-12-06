import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePublishedCourses } from '../hooks/usePublishedCourses'
import { buildBreadcrumbSchema } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Reveal } from '../components/ui/Reveal'
import { EnquiryForm } from '../components/forms/EnquiryForm'

export default function Apply() {
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(
    () => [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Courses', path: '/courses/' },
          { name: 'Apply Now', path: '/apply/' },
        ],
        siteUrl
      ),
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: 'Apply Now & Program Enquiry | PrathmBridge',
        description:
          'Apply for PrathmBridge technical engineering programs or submit an enquiry for batch schedules and curriculum guidance.',
      },
    ],
    [siteUrl]
  )

  useDocumentMeta({
    exactTitle: 'Apply Now & Program Enquiry | PrathmBridge',
    description:
      'Submit your program application or course enquiry to receive upcoming batch schedules, syllabus details, and admissions guidance.',
    path: '/apply/',
    schemas,
  })

  const [searchParams] = useSearchParams()
  const { courses } = usePublishedCourses()
  const rawCourse = searchParams.get('course') || ''

  const matchedCourse = courses.find(
    (c) =>
      c.title.toLowerCase() === rawCourse.trim().toLowerCase() ||
      c.slug.toLowerCase() === rawCourse.trim().toLowerCase()
  )
  const preselectedCourse = matchedCourse ? matchedCourse.title : rawCourse

  return (
    <PageTransition>
      {/* Header */}
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <Badge variant="brand">Program Application</Badge>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl lg:text-[2.6rem]">
              Apply for a Program
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--pb-muted)]">
              Submit your program enquiry below to receive upcoming batch schedules, prerequisites,
              and admissions details.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Application Enquiry Form */}
      <section className="py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl">
            <Reveal>
              <EnquiryForm preselectedCourse={preselectedCourse} />
            </Reveal>
          </div>
        </div>
      </section>
    </PageTransition>
  )
}
