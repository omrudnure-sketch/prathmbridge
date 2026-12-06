import { Link } from 'react-router-dom'
import { ArrowRight, ExternalLink, Mail, MapPin, Phone } from 'lucide-react'
import { SITE_CONTENT } from '../../data/siteContent'
import { SocialIcon } from '../ui/SocialIcon'
import { BrandLogo } from './BrandLogo'

export function Footer() {
  const { brand, contact, footer } = SITE_CONTENT
  const hasDirectContact = Boolean(
    contact.email ||
      contact.phone ||
      contact.address ||
      (contact.socials && contact.socials.length > 0)
  )

  return (
    <footer className="relative z-10 rounded-t-[32px] border-t border-white/10 bg-[#05070C] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Summary */}
          <div className="lg:col-span-3">
            <Link
              to="/"
              className="inline-block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <BrandLogo dark />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              {footer.companySummary}
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-white">
              Quick Links
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footer.quickLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-slate-300 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Course Categories */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-white">
              Program Tracks
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footer.featuredTracks.map((track) => (
                <li key={track.label}>
                  <Link
                    to={track.path}
                    className="text-slate-300 transition-colors hover:text-white"
                  >
                    {track.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Policies */}
          <div className="lg:col-span-2">
            <h2 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-white">
              Legal
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm">
              {footer.legalLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className="text-slate-300 transition-colors hover:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact or Enquiry Action */}
          <div className="lg:col-span-3">
            {hasDirectContact ? (
              <>
                <h2 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-white">
                  Contact
                </h2>
                <ul className="mt-4 space-y-3 text-sm">
                  {contact.email && (
                    <li className="flex items-start gap-2.5">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
                      <a
                        href={`mailto:${contact.email}`}
                        className="break-all text-slate-300 transition-colors hover:text-white"
                      >
                        {contact.email}
                      </a>
                    </li>
                  )}
                  {contact.phone && (
                    <li className="flex items-start gap-2.5">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
                      <a
                        href={`tel:${contact.phone.replace(/\s+/g, '')}`}
                        className="text-slate-300 transition-colors hover:text-white"
                      >
                        {contact.phone}
                      </a>
                    </li>
                  )}
                  {contact.address && (
                    <li className="flex items-start gap-2.5">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5EEAD4]" aria-hidden="true" />
                      <span className="text-slate-300">{contact.address}</span>
                    </li>
                  )}
                </ul>

                {contact.socials && contact.socials.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    {contact.socials.map((social) => (
                      <a
                        key={social.label}
                        href={social.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Follow PrathmBridge on ${social.label}`}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-500 hover:bg-slate-800 hover:text-white"
                      >
                        <SocialIcon id={social.id} className="h-4 w-4 shrink-0" />
                        <span>{social.label}</span>
                        <ExternalLink className="h-3 w-3 opacity-65" aria-hidden="true" />
                      </a>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <>
                <h2 className="font-display text-xs font-semibold uppercase tracking-[0.14em] text-white">
                  Admissions &amp; Enquiries
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-300">
                  Have questions about courses or upcoming batches? Reach out via our enquiry form.
                </p>
                <Link
                  to="/apply/"
                  className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#0284C7] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
                >
                  Submit Enquiry
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            © {brand.copyrightYear} {brand.name}. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/privacy-policy/" className="transition-colors hover:text-white">
              Privacy Policy
            </Link>
            <Link to="/placement-assistance-policy/" className="transition-colors hover:text-white">
              Placement Policy
            </Link>
            <Link to="/licenses/" className="transition-colors hover:text-white">
              Open-Source Notices
            </Link>
            <Link to="/apply/" className="transition-colors hover:text-white">
              Admissions &amp; Enquiries
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
