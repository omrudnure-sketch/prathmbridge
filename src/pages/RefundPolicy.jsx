import { SITE_CONTENT } from '../data/siteContent'
import { PolicyPageLayout, PolicySection } from '../components/legal/PolicyPageLayout'

export default function RefundPolicy() {
  const { contact } = SITE_CONTENT

  return (
    <PolicyPageLayout
      badge="Enrolment & Cancellation"
      title="Refund &amp; Cancellation Policy"
      subtitle={`Last reviewed: ${SITE_CONTENT.brand.copyrightYear} · Transparent enquiry and enrolment fee policy`}
      metaTitle="Refund & Cancellation Policy | PrathmBridge"
      metaDescription="Read the PrathmBridge Refund & Cancellation Policy explaining website enquiry status, fee-based programme terms, cancellation requests, and support contacts."
      path="/refund-and-cancellation-policy/"
      secondaryAction={{ label: 'Terms & Conditions', to: '/terms-and-conditions/' }}
    >
      <PolicySection title="1. Website Enquiries Are Free">
        <p>
          Submitting a course enquiry, requesting counselling, or browsing programme curricula on the
          PrathmBridge website does not involve any online payment or charge.
        </p>
      </PolicySection>

      <PolicySection title="2. Paid Programme Enrolments">
        <p>
          Where a learner chooses to enrol in a paid training cohort, workshop, or programme outside
          of the free enquiry website, the applicable fee structure, batch start schedule, and
          specific cancellation or refund conditions are communicated directly to the learner in
          writing before fee payment is completed.
        </p>
      </PolicySection>

      <PolicySection title="3. Requesting a Cancellation or Refund Review">
        <p>
          If you have completed a programme registration and need to request cancellation, batch
          transfer, or a refund review in accordance with your enrolment confirmation:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Send your written request from your registered email address to{' '}
            <a
              href={`mailto:${contact.email}`}
              className="font-medium text-[var(--pb-brand-text)] underline"
            >
              {contact.email}
            </a>
            .
          </li>
          <li>
            Include your full name, phone number, enrolled programme name, and payment reference so
            our team can verify your request promptly.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="4. Programme Rescheduling or Cancellation by PrathmBridge">
        <p>
          If PrathmBridge reschedules or cancels a scheduled cohort or paid event prior to
          commencement, registered learners will be notified directly regarding alternative batch
          dates or applicable refund arrangements as communicated for that programme.
        </p>
      </PolicySection>

      <PolicySection title="5. Support Contact">
        <p>
          For billing, cancellation, or enrolment clarifications prior to joining a batch, contact{' '}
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
