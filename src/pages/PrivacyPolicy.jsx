import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { buildBreadcrumbSchema } from '../data/seo'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { useSeoCollector } from '../hooks/useSeoCollector'
import { PageTransition } from '../components/ui/PageTransition'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { SITE_CONTENT } from '../data/siteContent'

export default function PrivacyPolicy() {
  const seoCollector = useSeoCollector()
  const siteUrl = seoCollector?.siteUrl

  const schemas = useMemo(
    () => [
      buildBreadcrumbSchema(
        [
          { name: 'Home', path: '/' },
          { name: 'Privacy Policy', path: '/privacy-policy' },
        ],
        siteUrl
      ),
    ],
    [siteUrl]
  )

  useDocumentMeta({
    exactTitle: 'Privacy Policy & Student Data Notice | PrathmBridge',
    description:
      'Read the PrathmBridge Privacy Policy covering student enquiry data collection, HTTPS Web3Forms delivery, and deletion requests.',
    path: '/privacy-policy',
    schemas,
  })

  return (
    <PageTransition>
      <section className="bg-hero-wash border-b border-[var(--pb-border)] py-14">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Badge variant="default">Legal &amp; Data Notice</Badge>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-[var(--pb-ink)] sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-3 text-sm text-[var(--pb-muted)]">
            Last updated: {SITE_CONTENT.brand.copyrightYear} · Student Enquiry Data &amp; Privacy Notice
          </p>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-4xl space-y-8 px-4 text-sm leading-relaxed text-[var(--pb-muted)] sm:px-6 sm:text-base lg:px-8">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
              1. Information We Collect Through Enquiries
            </h2>
            <p className="mt-2">
              When you submit the Contact or Program Application form on {SITE_CONTENT.brand.name},
              we collect the details you voluntarily enter: your full name, email address, phone
              number, college or university name, interested course, and enquiry message.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
              2. How We Use Your Information
            </h2>
            <p className="mt-2">
              Enquiry submissions are used strictly to respond to your academic questions, share
              program curriculum details or batch availability, and provide requested counselling. We
              do not sell or rent student contact information to third-party advertisers.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
              3. Form Processing &amp; Security
            </h2>
            <p className="mt-2">
              Enquiry forms are transmitted securely over HTTPS via our configured form-handling
              service (Web3Forms) to reach our admissions inbox without storing sensitive credentials
              in client-side code.
            </p>
          </div>

          <div>
            <h2 className="font-display text-xl font-bold text-[var(--pb-ink)]">
              4. Requesting Updates or Deletion
            </h2>
            <p className="mt-2">
              To update or request deletion of your enquiry details,{' '}
              {SITE_CONTENT.contact.email ? (
                <>
                  contact us at{' '}
                  <a
                    href={`mailto:${SITE_CONTENT.contact.email}`}
                    className="font-medium text-[var(--pb-brand-text)] underline"
                  >
                    {SITE_CONTENT.contact.email}
                  </a>
                </>
              ) : (
                <>
                  submit a request via our{' '}
                  <Link to="/contact" className="font-medium text-[var(--pb-brand-text)] underline">
                    Contact page
                  </Link>
                </>
              )}
              .
            </p>
          </div>

          <div className="pt-4">
            <Button to="/contact" variant="primary" size="md">
              Return to Contact Page
            </Button>
          </div>
        </div>
      </section>
    </PageTransition>
  )
}
