import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Clock, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import { SITE_CONTENT } from '../data/siteContent'
import { usePublishedCourses } from '../hooks/usePublishedCourses'
import { buildBreadcrumbSchema } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Reveal } from '../components/ui/Reveal'
import { SocialIcon } from '../components/ui/SocialIcon'
import { EnquiryForm } from '../components/forms/EnquiryForm'

export default function Contact() {
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(
    () => [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Contact & Apply', path: '/contact/' },
        ],
        siteUrl
      ),
      {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: 'Contact PrathmBridge & Program Enquiry',
        description:
          'Submit a program enquiry or track guidance request to PrathmBridge for batch availability and syllabus details.',
      },
    ],
    [siteUrl]
  )

  useDocumentMeta({
    exactTitle: 'Contact PrathmBridge – Program & Admissions Support',
    description:
      'Connect with PrathmBridge by email, phone, or enquiry form for practical technology training guidance, syllabus details, and admissions support.',
    path: '/contact/',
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

  const { contact } = SITE_CONTENT
  const hasDirectContact = Boolean(
    contact.email ||
      contact.phone ||
      contact.address ||
      contact.officeHours ||
      (contact.socials && contact.socials.length > 0)
  )

  return (
    <PageTransition>
      {/* Header */}
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal>
            <Badge variant="brand">Admissions &amp; Enquiries</Badge>
            <h1 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-tight text-[var(--pb-ink)] sm:text-4xl lg:text-[2.6rem]">
              Connect With Us
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[var(--pb-muted)]">
              Submit your course enquiry below and our team will help guide your next step.
            </p>
          </Reveal>
        </div>
      </section>

      {/* Enquiry Section */}
      <section className="py-14 sm:py-18">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {hasDirectContact ? (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-5">
                <Reveal>
                  <div className="rounded-2xl border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 sm:p-8">
                    <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
                      Contact Information
                    </h2>

                    <ul className="mt-6 space-y-5 text-sm">
                      {contact.email && (
                        <li className="flex items-start gap-3.5">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] text-[var(--pb-brand-text)]">
                            <Mail className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[var(--pb-ink)]">Email Address</p>
                            <a
                              href={`mailto:${contact.email}`}
                              className="mt-0.5 block break-all text-[var(--pb-muted)] hover:text-[var(--pb-brand-text)]"
                            >
                              {contact.email}
                            </a>
                          </div>
                        </li>
                      )}

                      {contact.phone && (
                        <li className="flex items-start gap-3.5">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] text-[var(--pb-brand-text)]">
                            <Phone className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[var(--pb-ink)]">Phone Number</p>
                            <a
                              href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                              className="mt-0.5 block text-[var(--pb-muted)] hover:text-[var(--pb-brand-text)]"
                            >
                              {contact.phone}
                            </a>
                          </div>
                        </li>
                      )}

                      {contact.address && (
                        <li className="flex items-start gap-3.5">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] text-[var(--pb-brand-text)]">
                            <MapPin className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[var(--pb-ink)]">Office Address</p>
                            <p className="mt-0.5 text-[var(--pb-muted)]">{contact.address}</p>
                          </div>
                        </li>
                      )}

                      {contact.officeHours && (
                        <li className="flex items-start gap-3.5">
                          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] text-[var(--pb-brand-text)]">
                            <Clock className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-medium text-[var(--pb-ink)]">Support Hours</p>
                            <p className="mt-0.5 text-[var(--pb-muted)]">{contact.officeHours}</p>
                          </div>
                        </li>
                      )}
                    </ul>

                    {contact.socials && contact.socials.length > 0 && (
                      <div className="mt-8 border-t border-[var(--pb-border)] pt-6">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--pb-muted)]">
                          Social Profiles
                        </p>
                        <div className="mt-3 flex flex-wrap gap-2.5">
                          {contact.socials.map((social) => (
                            <a
                              key={social.label}
                              href={social.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Visit PrathmBridge on ${social.label}`}
                              className="inline-flex items-center gap-2 rounded-lg border border-[var(--pb-border)] bg-[var(--pb-card)] px-3.5 py-2 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand)] hover:text-[var(--pb-brand-text)]"
                            >
                              <SocialIcon id={social.id} className="h-4 w-4 shrink-0" />
                              <span>{social.label}</span>
                              <ExternalLink className="h-3 w-3 opacity-65" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </Reveal>
              </div>

              <div className="lg:col-span-7">
                <Reveal delay={0.06}>
                  <EnquiryForm preselectedCourse={preselectedCourse} />
                </Reveal>
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-3xl">
              <Reveal>
                <EnquiryForm preselectedCourse={preselectedCourse} />
              </Reveal>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  )
}
