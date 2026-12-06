import { Link } from 'react-router-dom'
import { SITE_CONTENT } from '../data/siteContent'
import { PolicyPageLayout, PolicySection } from '../components/legal/PolicyPageLayout'

export default function PrivacyPolicy() {
  const { contact } = SITE_CONTENT

  return (
    <PolicyPageLayout
      badge="Legal &amp; Data Notice"
      title="Privacy Policy"
      subtitle={`Last reviewed: ${SITE_CONTENT.brand.copyrightYear} · Student Enquiry, Placement &amp; Personal Data Notice`}
      metaTitle="Privacy Policy & Student Data Notice | PrathmBridge"
      metaDescription="Read the PrathmBridge Privacy Policy explaining personal data collected through enquiries, Supabase and Resend processing, placement consent, and DPDPA rights."
      path="/privacy-policy/"
      secondaryAction={{ label: 'Placement Assistance Policy', to: '/placement-assistance-policy/' }}
    >
      <PolicySection title="1. Introduction and Scope">
        <p>
          This Privacy Policy explains how {SITE_CONTENT.brand.name} collects, uses, stores, shares,
          and protects personal data when you visit <strong>prathmbridge.in</strong>, browse
          programmes or events, submit an enquiry, participate in placement assistance activities, or
          communicate with our team. This notice applies across all public pages and enquiry forms
          operated by PrathmBridge.
        </p>
      </PolicySection>

      <PolicySection title="2. Personal Information We Collect">
        <p>
          PrathmBridge collects only personal information that is voluntarily submitted by learners or
          visitors, or generated technically for essential security and administration:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Contact and academic details submitted through website enquiry forms.</li>
          <li>
            Programme, profile, or resume details voluntarily provided by learners during subsequent
            enrolment or career support (where applicable).
          </li>
          <li>
            Placement stories (student name, photo, and description) published only when voluntarily
            authorised by the learner.
          </li>
          <li>
            Essential session authentication storage solely for authorised website administrators
            signing in to <code>/admin</code>.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="3. Information Submitted Through Enquiry Forms">
        <p>
          When you submit our Contact or Program Application enquiry form, we collect the fields
          shown on the form: your full name, email address, phone number, college or university
          name, selected programme or counselling option, message, privacy consent confirmation, and
          the website page path from which you submitted the enquiry.
        </p>
        <p>
          To protect the form against automated spam and repeated flooding, technical rate-limit
          checks process one-way SHA-256 cryptographic hashes of submission metadata on the server
          for short rate-limiting windows rather than storing raw IP logs in the enquiry form table.
        </p>
      </PolicySection>

      <PolicySection title="4. Information Collected During Course Applications or Enrolment">
        <p>
          Our public website primarily accepts course enquiries rather than processing online fee
          payments. If you proceed with programme admission, workshop registration, or cohort
          enrolment offline or through direct communication, additional academic, batch, or
          billing-reference details may be requested with notice at that stage.
        </p>
      </PolicySection>

      <PolicySection title="5. Purposes for Collecting and Processing Information">
        <p>Information submitted through enquiry forms and communications is used to:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Respond to your course, curriculum, or event enquiries.</li>
          <li>Communicate relevant batch schedules, prerequisites, or programme details.</li>
          <li>Process programme applications or admissions guidance where applicable.</li>
          <li>Provide requested counselling, technical information, and student support.</li>
          <li>Deliver internal new-enquiry alerts to our support inbox and prevent spam abuse.</li>
        </ul>
      </PolicySection>

      <PolicySection title="6. Consent and Lawful Processing Requirements">
        <p>
          Public enquiries are processed based on your explicit, affirmative consent given via the
          unchecked privacy consent checkbox prior to submitting an enquiry. Where applicable under
          the Digital Personal Data Protection Act, 2023 (DPDPA) and Digital Personal Data Protection
          Rules, 2025, personal data is processed strictly for specified, lawful purposes communicated
          to you, with consent that is free, specific, informed, unconditional, and unambiguous.
        </p>
      </PolicySection>

      <PolicySection title="7. How Information Is Stored">
        <p>
          Submitted enquiry records, course/event catalogues, and authorised placement records are
          stored in a hosted PostgreSQL database and Storage infrastructure managed through{' '}
          <strong>Supabase</strong>. Authorised administrative follow-up notes and enquiry statuses
          remain private inside the restricted administrative portal.
        </p>
      </PolicySection>

      <PolicySection title="8. Data Security Measures">
        <p>
          We implement technical and organisational safeguards designed to reduce unauthorised
          access risks, including:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>HTTPS/TLS transport encryption between your browser and our hosting and APIs.</li>
          <li>
            PostgreSQL Row-Level Security (RLS) restricting read, update, and delete access on student
            enquiries and private notes strictly to verified administrator accounts.
          </li>
          <li>
            Strict separation of server credentials and secrets from public client JavaScript bundles.
          </li>
          <li>Honeypot filtering and server-side rate limiting on enquiry submissions.</li>
        </ul>
        <p>
          While we maintain these safeguards, no internet transmission or electronic storage system
          can be guaranteed to be 100% impenetrable.
        </p>
      </PolicySection>

      <PolicySection title="9. Data Retention and Deletion">
        <p>
          Enquiry records are retained only for as long as reasonably necessary to respond to your
          request, track admissions follow-ups, support learner programmes, or comply with
          applicable legal obligations. When you request deletion of your enquiry data, our team
          deletes the record unless retention is required by law.
        </p>
      </PolicySection>

      <PolicySection title="10. Sharing Information With Authorised Third Parties">
        <p>
          PrathmBridge does not sell or rent student personal data to marketers or data brokers. We
          rely only on the following verified infrastructure providers strictly to operate the
          website and respond to requests:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Supabase:</strong> Provides PostgreSQL database hosting, Row-Level Security,
            administrator authentication, Storage for uploaded course/event/placement imagery, and
            server-side Edge Functions for validated enquiry submission and notification triggers.
          </li>
          <li>
            <strong>Hostinger:</strong> Provides website hosting and content delivery (CDN) serving
            the PrathmBridge web application over HTTPS.
          </li>
          <li>
            <strong>Resend:</strong> Processes transactional notification emails when a new student
            enquiry triggers an internal alert to our support team, and handles administrator
            password-recovery emails.
          </li>
        </ul>
        <p>
          No Google Analytics tracking or third-party advertising networks are currently installed
          on this website.
        </p>
      </PolicySection>

      <PolicySection title="11. Placement Assistance and Recruitment-Related Data Use">
        <p>
          Submitting a general website enquiry does <strong>not</strong> authorise sharing your
          personal information with recruiters or external employers. If an eligible learner chooses
          to participate in placement assistance activities:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Resumes, technical portfolios, academic backgrounds, and contact profiles may be used for
            mock interviews, portfolio feedback, and career preparation.
          </li>
          <li>
            Learner profiles or resumes are shared with prospective employers or recruiters only
            after appropriate notice and permission from the learner for those opportunities.
          </li>
          <li>
            Student placement photographs, names, and placement descriptions are published on our
            public Placements page only with appropriate prior consent.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="12. Cookies, Browser Storage, and Analytics">
        <p>
          Public visitors can browse PrathmBridge without advertising or analytics cookies.
          Browser storage is used strictly for essential administrator authentication sessions and
          draft preservation inside the restricted <code>/admin</code> area. See our{' '}
          <Link to="/cookie-policy/" className="font-medium text-[var(--pb-brand-text)] underline">
            Cookie Policy
          </Link>{' '}
          for full details.
        </p>
      </PolicySection>

      <PolicySection title="13. Your Rights and Consent Withdrawal">
        <p>
          Subject to applicable Indian law, including the Digital Personal Data Protection Act, 2023
          and Digital Personal Data Protection Rules, 2025, you may exercise the following rights:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Access &amp; Summary:</strong> Request confirmation and a summary of personal data
            processed from your enquiry.
          </li>
          <li>
            <strong>Correction &amp; Updating:</strong> Request correction, completion, or updating of
            inaccurate or incomplete information.
          </li>
          <li>
            <strong>Erasure / Deletion:</strong> Request deletion of your personal enquiry details or
            published placement record, where applicable.
          </li>
          <li>
            <strong>Consent Withdrawal:</strong> Withdraw previously granted consent for follow-up
            communications or public placement showcase display (withdrawal does not affect prior
            lawful processing).
          </li>
          <li>
            <strong>Grievance Redressal:</strong> Raise any concern or complaint regarding how your
            personal information has been handled.
          </li>
        </ul>
        <p>
          To submit any request, email{' '}
          <a
            href={`mailto:${contact.email}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.email}
          </a>{' '}
          from your submitted email address or contact us by phone so we can verify your identity
          before acting on the request.
        </p>
      </PolicySection>

      <PolicySection title="14. Children's Personal Data Safeguards">
        <p>
          Our programmes are primarily designed for college students and recent graduates. Under
          the Digital Personal Data Protection Act, 2023, individuals under 18 years of age require
          verifiable consent from a parent or lawful guardian before personal data is processed. We do
          not knowingly undertake tracking, behavioural monitoring, or targeted advertising directed
          at children, and if a parent or guardian believes a minor submitted data without consent,
          please contact us promptly for removal.
        </p>
      </PolicySection>

      <PolicySection title="15. Data Breach and Security Incident Handling">
        <p>
          If PrathmBridge becomes aware of a personal data breach affecting stored enquiry or user
          records, we will promptly investigate, take steps to contain and remediate the incident,
          and notify affected individuals and applicable authorities where required under Indian law.
        </p>
      </PolicySection>

      <PolicySection title="16. Privacy Grievance Contact and Complaint Procedure">
        <p>
          If you have a privacy complaint or wish to escalate an unresolved data request, please
          write to{' '}
          <a
            href={`mailto:${contact.email}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.email}
          </a>{' '}
          with the subject line <em>&quot;Privacy Grievance – PrathmBridge&quot;</em>, including your
          name, contact details, and a clear description of the concern. You may also reach us by
          phone at{' '}
          <a
            href={`tel:${contact.phone.replace(/\s+/g, '')}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.phone}
          </a>
          .
        </p>
      </PolicySection>

      <PolicySection title="17. Changes to This Privacy Policy">
        <p>
          We may update this Privacy Policy periodically to reflect changes in legal requirements,
          third-party services, or website features. Updated versions take effect when posted on
          this page with a revised review notice.
        </p>
      </PolicySection>

      <PolicySection title="18. Contact Information">
        <p>
          For any privacy question, consent withdrawal, or data request, reach {SITE_CONTENT.brand.name}{' '}
          at:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Email:{' '}
            <a
              href={`mailto:${contact.email}`}
              className="font-medium text-[var(--pb-brand-text)] underline"
            >
              {contact.email}
            </a>
          </li>
          <li>
            Phone:{' '}
            <a
              href={`tel:${contact.phone.replace(/\s+/g, '')}`}
              className="font-medium text-[var(--pb-brand-text)] underline"
            >
              {contact.phone}
            </a>
          </li>
          <li>
            Website Contact Desk:{' '}
            <Link to="/contact/" className="font-medium text-[var(--pb-brand-text)] underline">
              prathmbridge.in/contact/
            </Link>
          </li>
        </ul>
      </PolicySection>
    </PolicyPageLayout>
  )
}
