import { Link } from 'react-router-dom'
import { SITE_CONTENT } from '../data/siteContent'
import { PolicyPageLayout, PolicySection } from '../components/legal/PolicyPageLayout'

export default function CookiePolicy() {
  const { contact } = SITE_CONTENT

  return (
    <PolicyPageLayout
      badge="Cookies & Storage Notice"
      title="Cookie Policy"
      subtitle={`Last reviewed: ${SITE_CONTENT.brand.copyrightYear} · Accurate disclosure of browser cookies and storage`}
      metaTitle="Cookie Policy | PrathmBridge"
      metaDescription="Learn how PrathmBridge uses essential browser storage and cookies, what third-party advertising trackers are excluded, and how to manage browser preferences."
      path="/cookie-policy/"
      secondaryAction={{ label: 'Privacy Policy', to: '/privacy-policy/' }}
    >
      <PolicySection title="1. What Cookies and Browser Storage Are">
        <p>
          Cookies and browser local storage are small files stored on your device by websites to keep
          essential sessions working or remember technical interface preferences.
        </p>
      </PolicySection>

      <PolicySection title="2. What PrathmBridge Actually Uses">
        <p>
          PrathmBridge keeps public browsing minimal and transparent:
        </p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>No Advertising or Cross-Site Tracking Cookies:</strong> We do not set third-party
            advertising cookies, retargeting pixels, or behavioural tracking profiles on public
            pages.
          </li>
          <li>
            <strong>No Analytics Cookies Currently Active:</strong> No third-party analytics tracking
            script (such as Google Analytics) is currently installed on this website.
          </li>
          <li>
            <strong>Strictly Essential Authentication Storage (Admin Portal Only):</strong> When an
            authorised administrator signs in to the restricted <code>/admin</code> portal,
            Supabase Auth stores essential session tokens in browser storage solely to maintain
            authenticated administrative access.
          </li>
          <li>
            <strong>Admin Draft Autosave (Admin Portal Only):</strong> Authorised administrators
            editing draft events in the admin dashboard use local browser storage solely to prevent
            accidental unsaved form loss.
          </li>
        </ul>
      </PolicySection>

      <PolicySection title="3. Third-Party Websites">
        <p>
          External websites linked from PrathmBridge (such as LinkedIn, Instagram, YouTube,
          Facebook, or external event registration portals) may set their own cookies when you visit
          them. Their respective cookie policies govern those external platforms.
        </p>
      </PolicySection>

      <PolicySection title="4. Managing Browser Storage &amp; Cookies">
        <p>
          You can clear or block cookies and browser site storage at any time through your web
          browser&apos;s privacy settings. Blocking essential storage does not prevent viewing public
          course, event, or placement pages, though administrator sign-in requires essential session
          storage.
        </p>
      </PolicySection>

      <PolicySection title="5. Updates &amp; Questions">
        <p>
          If PrathmBridge introduces analytics or optional cookies in the future, this Cookie Policy
          and our{' '}
          <Link to="/privacy-policy/" className="font-medium text-[var(--pb-brand-text)] underline">
            Privacy Policy
          </Link>{' '}
          will be updated accordingly. Questions can be directed to{' '}
          <a
            href={`mailto:${contact.email}`}
            className="font-medium text-[var(--pb-brand-text)] underline"
          >
            {contact.email}
          </a>
          .
        </p>
      </PolicySection>
    </PolicyPageLayout>
  )
}
