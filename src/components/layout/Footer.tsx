import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Globe } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { sanitizeUrl } from '../../lib/validators';
import { BrandLogo } from '../ui/BrandLogo';

function SocialIcon({ platform }: { platform: string }) {
  switch (platform) {
    case 'instagram':
      return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
          <path d="m10 15 5-3-5-3v6z" />
        </svg>
      );
    default:
      return <Globe className="h-4 w-4" aria-hidden="true" />;
  }
}

export function Footer() {
  const { settings } = useSiteSettings();

  return (
    <footer
      className="text-neutral-200"
      style={{
        background: 'linear-gradient(180deg, #161616 0%, #262626 100%)',
      }}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="space-y-4">
            <Link to="/" className="inline-block">
              <BrandLogo variant="light" />
            </Link>
            <p className="text-sm text-neutral-400 leading-relaxed max-w-xs">
              {settings.tagline}
            </p>
            {settings.social_links.length > 0 && (
              <div className="flex items-center gap-3 pt-1">
                {settings.social_links.map((social) => (
                  <a
                    key={social.platform + social.url}
                    href={sanitizeUrl(social.url, '#')}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-neutral-700 text-neutral-300 hover:border-white hover:text-white transition-colors"
                  >
                    <SocialIcon platform={social.platform} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Navigation Links */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Explore
            </h3>
            <ul className="space-y-2.5">
              {settings.footer_links.map((link) => (
                <li key={link.label + link.href}>
                  <Link
                    to={sanitizeUrl(link.href, '/')}
                    className="text-sm text-neutral-400 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Policies */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Customer Care &amp; Policies
            </h3>
            <ul className="space-y-2.5">
              {settings.policy_links.map((link) => (
                <li key={link.label + link.href}>
                  <Link
                    to={sanitizeUrl(link.href, '/')}
                    className="text-sm text-neutral-400 hover:text-white transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Information */}
          <div>
            <h3 className="font-sans text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Contact Atelier
            </h3>
            <ul className="space-y-3 text-sm text-neutral-400">
              {settings.contact_email && (
                <li className="flex items-start gap-2.5">
                  <Mail className="h-4 w-4 text-neutral-500 mt-0.5 shrink-0" />
                  <a
                    href={`mailto:${settings.contact_email}`}
                    className="hover:text-white transition-colors break-all"
                  >
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.contact_phone && (
                <li className="flex items-start gap-2.5">
                  <Phone className="h-4 w-4 text-neutral-500 mt-0.5 shrink-0" />
                  <a
                    href={`tel:${settings.contact_phone}`}
                    className="hover:text-white transition-colors"
                  >
                    {settings.contact_phone}
                  </a>
                </li>
              )}
              {settings.contact_address && (
                <li className="flex items-start gap-2.5">
                  <MapPin className="h-4 w-4 text-neutral-500 mt-0.5 shrink-0" />
                  <span className="leading-relaxed">{settings.contact_address}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-12 border-t border-neutral-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>{settings.copyright_text}</p>
          <p className="text-neutral-500">Crafted Wristwatches &bull; {settings.currency_code}</p>
        </div>
      </div>
    </footer>
  );
}
