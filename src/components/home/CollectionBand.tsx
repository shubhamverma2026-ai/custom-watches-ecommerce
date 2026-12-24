import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { buildBackgroundCss } from '../../lib/formatters';
import type { Collection } from '../../types';

interface CollectionBandProps {
  collection: Collection;
}

/**
 * Full-width editorial collection band matching the "Hero Watches" sections in the Canva PDF.
 * Left column displays Watch/Collection name, "Discover more >" CTA, and available modifications;
 * Right column displays the large studio watch photograph blended seamlessly onto the section background.
 */
export function CollectionBand({ collection }: CollectionBandProps) {
  const background = buildBackgroundCss(collection.bg_style);
  const textColor = collection.bg_style?.textColor || '#111111';

  return (
    <section
      aria-label={collection.title}
      className="w-full"
      style={{ background, color: textColor }}
    >
      <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-16 py-10 sm:py-14 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 lg:gap-12">
          {/* Left Side: Collection Name, Discover More Link, Modification Summary */}
          <div className="flex flex-col items-center md:items-start text-center md:text-left order-2 md:order-1 max-w-lg mx-auto md:mx-0">
            {collection.subtitle && (
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] opacity-75 mb-1.5">
                {collection.subtitle}
              </span>
            )}

            <h2 className="font-sans text-2xl sm:text-3xl lg:text-[2.1rem] font-bold tracking-wide uppercase leading-tight">
              {collection.title}
            </h2>

            <Link
              to={`/discover/${collection.slug}`}
              className="group mt-2.5 inline-flex items-center gap-1 text-base sm:text-lg font-medium hover:text-brand-burgundy transition-colors"
            >
              <span className="border-b border-current/40 group-hover:border-brand-burgundy pb-0.5">
                {collection.cta_text || 'Discover more'}
              </span>
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>

            {(collection.modification_summary || collection.description) && (
              <p className="mt-4 text-sm sm:text-[15px] leading-relaxed opacity-85 max-w-md">
                {collection.modification_summary || collection.description}
              </p>
            )}
          </div>

          {/* Right Side: Large Studio Watch Image */}
          <div className="order-1 md:order-2 flex items-center justify-center">
            <Link
              to={`/discover/${collection.slug}`}
              aria-label={`Explore ${collection.title}`}
              className="group relative flex h-[270px] sm:h-[330px] lg:h-[380px] w-full max-w-[360px] items-center justify-center"
            >
              <img
                src={collection.image_url}
                alt={collection.title}
                loading="lazy"
                className="max-h-full w-auto object-contain mix-blend-multiply transition-transform duration-500 group-hover:scale-[1.03]"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
