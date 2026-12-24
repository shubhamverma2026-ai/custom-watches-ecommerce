import type { SiteSettings } from '../types';

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 1,
  brand_name: 'Custom Watches',
  logo_url: null,
  tagline: 'Bespoke Timepieces Crafted Around Your Style',
  currency_code: 'INR',
  currency_symbol: 'Rs.',
  contact_email: 'concierge@customwatches.in',
  contact_phone: '+91 98765 43210',
  contact_address: '42 Heritage Horology Lane, MG Road, Bengaluru 560001',
  social_links: [
    { platform: 'instagram', label: 'Instagram', url: 'https://instagram.com' },
    { platform: 'facebook', label: 'Facebook', url: 'https://facebook.com' },
    { platform: 'youtube', label: 'YouTube', url: 'https://youtube.com' },
  ],
  footer_links: [
    { label: 'Home', href: '/' },
    { label: 'Shop Watches', href: '/shop' },
    { label: 'Track Order', href: '/track-order' },
    { label: 'My Account', href: '/account' },
    { label: 'Wishlist', href: '/wishlist' },
  ],
  policy_links: [
    { label: 'Custom Order Policy', href: '/shop' },
    { label: 'Shipping & Delivery', href: '/track-order' },
    { label: 'Warranty & Care', href: '/account' },
    { label: 'Privacy Policy', href: '/account' },
  ],
  copyright_text: '© 2026 Custom Watches. All rights reserved.',
  seo_title: 'Custom Watches — Bespoke Timepieces',
  seo_description:
    'Explore curated wristwatch collections and customize dials with your own photo and finishes tailored to your style.',
  seo_image_url: null,
  updated_at: new Date().toISOString(),
};
