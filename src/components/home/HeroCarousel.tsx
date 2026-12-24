import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { sanitizeUrl } from '../../lib/validators';
import type { HeroBanner } from '../../types';
import { BrandLogo } from '../ui/BrandLogo';

interface HeroCarouselProps {
  banners: HeroBanner[];
}

const AUTO_SLIDE_INTERVAL_MS = 5000;

export function HeroCarousel({ banners }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (banners.length <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [banners.length, isPaused, activeIndex]);

  if (banners.length === 0) return null;

  const currentIndex = activeIndex % banners.length;
  const banner = banners[currentIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % banners.length);
  };

  return (
    <section
      aria-label="Featured promotions"
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Banner Slide */}
      {banner.image_url ? (
        <div className="relative w-full min-h-[260px] sm:min-h-[360px] lg:min-h-[430px] bg-brand-cream">
          <img
            src={banner.image_url}
            alt={banner.heading}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-black/30" />
          <div className="relative z-10 mx-auto max-w-6xl px-12 sm:px-16 py-12 sm:py-16 lg:py-20 flex flex-col items-center justify-center text-center text-white min-h-[260px] sm:min-h-[360px] lg:min-h-[430px]">
            {banner.subheading && (
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.25em] text-brand-cream">
                {banner.subheading}
              </p>
            )}
            <h1 className="mt-2 font-editorial text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight">
              {banner.heading}
            </h1>
            {banner.discount_text && (
              <p className="mt-2 font-editorial text-2xl sm:text-4xl font-bold text-white">
                {banner.discount_text}
              </p>
            )}
            <Link
              to={sanitizeUrl(banner.cta_link, '/shop')}
              className="mt-6 inline-block bg-brand-burgundy px-7 py-2.5 text-xs sm:text-sm font-semibold uppercase tracking-widest text-white hover:bg-brand-burgundy-dark transition-colors"
            >
              {banner.cta_text}
            </Link>
          </div>
        </div>
      ) : (
        /* Editorial Canva PDF Banner Frame */
        <div
          className="relative w-full px-3 py-3 sm:px-7 sm:py-5 lg:px-10 lg:py-6"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, #245c44 0%, #173f2d 55%, #113022 100%)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(#f3d28a 1.25px, transparent 1.25px), radial-gradient(#ffffff 1px, transparent 1px)',
              backgroundSize: '42px 42px',
              backgroundPosition: '0 0, 21px 21px',
            }}
          />

          <div className="relative mx-auto max-w-[1320px] rounded-xl sm:rounded-2xl bg-brand-cream px-8 sm:px-14 lg:px-20 py-7 sm:py-10 lg:py-12 shadow-md overflow-hidden">
            <Sparkles
              aria-hidden="true"
              className="pointer-events-none absolute top-4 left-6 h-10 w-10 text-amber-700/15"
            />
            <Sparkles
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 right-6 h-12 w-12 text-amber-700/15"
            />

            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="mb-3 sm:mb-4 scale-90 sm:scale-100">
                <BrandLogo />
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 lg:gap-10">
                <div className="text-center sm:text-right">
                  <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-medium tracking-wide text-brand-burgundy leading-[1.05]">
                    {banner.heading}
                  </h1>
                </div>

                <div
                  aria-hidden="true"
                  className="hidden sm:block h-24 lg:h-28 w-[1.5px] bg-brand-burgundy/65"
                />

                <div className="flex flex-col items-center sm:items-start">
                  {banner.subheading && (
                    <span className="text-xs sm:text-sm font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
                      {banner.subheading}
                    </span>
                  )}
                  {banner.discount_text && (
                    <span className="font-editorial text-5xl sm:text-6xl lg:text-7xl font-medium text-brand-burgundy leading-none tracking-tight">
                      {banner.discount_text}
                    </span>
                  )}
                  <Link
                    to={sanitizeUrl(banner.cta_link, '/shop')}
                    className="mt-3 inline-block bg-brand-burgundy px-6 py-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-white hover:bg-brand-burgundy-dark transition-colors shadow-sm"
                  >
                    {banner.cta_text}
                  </Link>
                </div>
              </div>

              <p className="mt-4 sm:mt-5 text-[10px] tracking-[0.2em] uppercase text-neutral-500">
                T&amp;C Apply
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Left / Right Circular Navigation Arrows */}
      {banners.length > 1 && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous promotional banner"
            className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/95 text-brand-ink shadow-md border border-neutral-200/70 hover:bg-white hover:scale-105 transition-all"
          >
            <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next promotional banner"
            className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-full bg-white/95 text-brand-ink shadow-md border border-neutral-200/70 hover:bg-white hover:scale-105 transition-all"
          >
            <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </button>

          <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
            {banners.map((item, index) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(index)}
                aria-label={`Go to banner ${index + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  index === currentIndex
                    ? 'w-5 bg-brand-burgundy'
                    : 'w-1.5 bg-neutral-400/70 hover:bg-neutral-600'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
