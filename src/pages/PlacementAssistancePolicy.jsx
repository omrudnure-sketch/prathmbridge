import { SITE_CONTENT } from '../data/siteContent'
import { PolicyPageLayout, PolicySection } from '../components/legal/PolicyPageLayout'

export default function PlacementAssistancePolicy() {
  const { contact } = SITE_CONTENT

  return (
    <PolicyPageLayout
      badge="Career Support & Placement Terms"
      title="Placement Assistance Policy"
      subtitle={`Last reviewed: ${SITE_CONTENT.brand.copyrightYear} · Clear overview of PrathmBridge career preparation support`}
      metaTitle="Placement Assistance Policy | PrathmBridge"
      metaDescription="Read the PrathmBridge Placement Assistance Policy explaining career support services, learner eligibility, student responsibilities, consent, and hiring boundaries."
      path="/placement-assistance-policy/"
      secondaryAction={{ label: 'Explore Placement Support', to: '/placements/' }}
    >
      <PolicySection title="1. Placement Assistance Overview">
        <p>
          PrathmBridge supports eligible learners with career preparation and employment-readiness
          activities designed to help bridge academic coursework and practical technical hiring
          expectations.
        </p>
      </PolicySection>

      <PolicySection title="2. Services That May Be Included">
        <p>Depending on the learner&apos;s enrolled programme and readiness stage, support may include:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Resume and CV preparation feedback.</li>
          <li>GitHub portfolio and capstone project presentation guidance.</li>
          <li>Technical interview preparation across core fundamentals and stack topics.</li>
          <li>Mock technical interviews with structured feedback.</li>
          <li>Communication and professional readiness guidance.</li>
          <li>Career counselling and role-alignment guidance.</li>
          <li>Sharing relevant job or internship opportunities identified by our team.</li>
          <li>Guidance on job applications and interview preparation.</li>
          <li>Employer interactions or recruitment drives, where available.</li>
        </ul>
      </PolicySection>

      <PolicySection title="3. Eligibility">
        <p>
          Access to placement assistance may depend on the learner&apos;s specific programme, active
          participation, course completion, practical skill progression, project work, and any
          written programme conditions communicated by PrathmBridge for that cohort.
        </p>
      </PolicySection>

      <PolicySection title="4. Student Responsibilities">
        <p>To benefit from career support activities, learners are responsible for:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Actively participating in preparation sessions, labs, and mock interviews.</li>
          <li>Maintaining truthful, accurate, and up-to-date resumes and project portfolios.</li>
          <li>Applying to suitable openings within communicated timelines.</li>
          <li>Attending scheduled interviews, assessments, and recruitment processes professionally.</li>
          <li>Providing accurate academic, contact, and profile information.</li>
          <li>Maintaining professional conduct in all interactions with mentors and employers.</li>
        </ul>
      </PolicySection>

      <PolicySection title="5. No Employment Guarantee">
        <div className="rounded-2xl border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] p-5 text-[var(--pb-ink)]">
          <p className="font-medium leading-relaxed">
            PrathmBridge provides placement assistance and career support, not guaranteed employment.
            Participation in our programmes or placement assistance activities does not guarantee a
            job, interview, salary package, employment offer or selection by any organisation. Hiring
            decisions remain entirely with the respective employers.
          </p>
        </div>
      </PolicySection>

      <PolicySection title="6. Employer and Recruitment Information">
        <p>
          Job opportunities, interview shortlists, and employer interactions depend on independent
          employer requirements, hiring timelines, candidate eligibility, technical assessments, and
          broader hiring market conditions. PrathmBridge does not warrant third-party employer
          openings or hiring outcomes.
        </p>
      </PolicySection>

      <PolicySection title="7. Placement Records and Student Consent">
        <p>
          Student placement photographs, names, descriptions, and placement stories displayed on the
          public website are published only with appropriate permission from the learner. Submitting a
          general course enquiry does not authorise publishing your identity or sharing your profile
          with prospective employers.
        </p>
        <p>
          For questions regarding this policy or consent updates, email{' '}
          <a
            href={`mailto:${contact.email}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.email}
          </a>{' '}
          or call{' '}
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
