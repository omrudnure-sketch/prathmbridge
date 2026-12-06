import { Link } from 'react-router-dom'
import { SITE_CONTENT } from '../data/siteContent'
import { PolicyPageLayout, PolicySection } from '../components/legal/PolicyPageLayout'

export default function TermsAndConditions() {
  const { contact } = SITE_CONTENT

  return (
    <PolicyPageLayout
      badge="Website Terms"
      title="Terms &amp; Conditions"
      subtitle={`Last reviewed: ${SITE_CONTENT.brand.copyrightYear} · Terms governing use of the PrathmBridge website`}
      metaTitle="Terms & Conditions | PrathmBridge"
      metaDescription="Read the Terms & Conditions for using the PrathmBridge website, submitting enquiries, programme information, intellectual property, and service limitations."
      path="/terms-and-conditions/"
      secondaryAction={{ label: 'Privacy Policy', to: '/privacy-policy/' }}
    >
      <PolicySection title="1. Acceptance of Terms">
        <p>
          By accessing or using the PrathmBridge website (prathmbridge.in), submitting an enquiry, or
          browsing course and event information, you agree to comply with these Terms &amp;
          Conditions and all applicable laws in India. If you do not agree, please do not use this
          website.
        </p>
      </PolicySection>

      <PolicySection title="2. Educational Information &amp; Programme Updates">
        <p>
          Course outlines, modules, event schedules, and career preparation descriptions published on
          this website are provided for informational purposes. PrathmBridge may update syllabus
          topics, schedules, formats, or event listings as programmes evolve. Any commercial
          enrolment, batch fee schedule, or cohort-specific commitment is governed separately by
          written admission terms communicated prior to enrolment.
        </p>
      </PolicySection>

      <PolicySection title="3. User Responsibilities &amp; Acceptable Use">
        <p>When using this website, you agree that you will:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Provide truthful, accurate contact and academic information in enquiry forms.</li>
          <li>Use the site strictly for lawful educational enquiry and informational purposes.</li>
          <li>
            Not submit automated spam, malicious scripts, unauthorised probes, or attempts to bypass
            access controls on public or administrative endpoints.
          </li>
          <li>Not scrape, mirror, or republish website content or training outlines without consent.</li>
        </ul>
      </PolicySection>

      <PolicySection title="4. No Employment Guarantee">
        <p>
          Enrolment enquiries, coursework, or career support activities do not constitute a guarantee
          of employment, interview calls, or compensation packages. Please review our{' '}
          <Link
            to="/placement-assistance-policy/"
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            Placement Assistance Policy
          </Link>{' '}
          for full details.
        </p>
      </PolicySection>

      <PolicySection title="5. Intellectual Property">
        <p>
          The PrathmBridge name, official logo, curriculum descriptions, visual design, custom
          illustrations, and original website copy belong to PrathmBridge or its licensors and are
          protected under applicable intellectual property laws. Third-party open-source packages
          remain subject to their respective licences listed under{' '}
          <Link to="/licenses/" className="font-medium text-[var(--pb-brand-text)] underline">
            Open-Source Notices
          </Link>
          .
        </p>
      </PolicySection>

      <PolicySection title="6. Third-Party Links &amp; Infrastructure">
        <p>
          This website may link to external social profiles or third-party event registration pages.
          PrathmBridge is not responsible for the content, availability, or privacy practices of
          external websites operated independently by third parties.
        </p>
      </PolicySection>

      <PolicySection title="7. Disclaimer &amp; Limitation of Liability">
        <p>
          The website is provided on an &quot;as available&quot; basis. While reasonable efforts are
          made to maintain accurate and reliable information, PrathmBridge does not warrant
          uninterrupted availability or error-free operation. To the extent permitted by applicable
          law, PrathmBridge shall not be liable for indirect or consequential damages arising from
          the use or inability to use the website.
        </p>
      </PolicySection>

      <PolicySection title="8. Changes &amp; Contact">
        <p>
          PrathmBridge may revise these Terms &amp; Conditions periodically by posting the updated
          version on this page. Questions may be sent to{' '}
          <a
            href={`mailto:${contact.email}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.email}
          </a>{' '}
          or{' '}
          <a
            href={`tel:${contact.phone.replace(/\s+/g, '')}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.phone}
          </a>
          .
        </p>
      </PolicySection>
    </PolicyPageLayout>
  )
}
