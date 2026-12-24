import { Crown } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  className?: string;
}

/**
 * Renders the stacked serif brand mark with crown accent matching the Canva PDF,
 * or displays an owner-uploaded logo image when configured in site_settings.
 */
export function BrandLogo({ variant = 'dark', className = '' }: BrandLogoProps) {
  const { settings } = useSiteSettings();

  if (settings.logo_url) {
    return (
      <img
        src={settings.logo_url}
        alt={settings.brand_name}
        className={`h-10 w-auto object-contain ${className}`}
      />
    );
  }

  const textColor = variant === 'light' ? 'text-white' : 'text-brand-burgundy';
  const parts = settings.brand_name.trim().split(/\s+/);
  const topWord = parts[0]?.toLowerCase() || 'custom';
  const bottomWord = parts.slice(1).join(' ').toLowerCase() || 'watches';

  return (
    <span
      className={`inline-flex flex-col items-center leading-none select-none ${textColor} ${className}`}
    >
      <span className="relative font-editorial text-[1.2rem] sm:text-[1.35rem] font-semibold tracking-tight lowercase">
        <Crown
          className="h-3 w-3 absolute -top-2.5 right-0.5 stroke-[2.2]"
          aria-hidden="true"
        />
        {topWord}
      </span>
      <span className="font-editorial text-[1.1rem] sm:text-[1.25rem] font-medium tracking-tight -mt-1 lowercase">
        {bottomWord}
      </span>
    </span>
  );
}
