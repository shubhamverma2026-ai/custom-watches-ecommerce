import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { formatPrice } from '../../lib/formatters';
import type { Product } from '../../types';

interface FramedWatchCardProps {
  product: Product;
}

/**
 * Wood-framed watch gallery card matching the signature "Discover Your Style" cards in the Canva PDF.
 */
export function FramedWatchCard({ product }: FramedWatchCardProps) {
  const { settings } = useSiteSettings();
  const primaryImage =
    product.images?.find((img) => img.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    '/images/watch-openheart.jpg';

  return (
    <Link
      to={`/product/${product.slug}`}
      className="group block w-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-burgundy rounded-sm"
    >
      <div className="watch-wood-frame transition-transform duration-300 group-hover:-translate-y-1">
        <div className="watch-wood-frame-inner px-4 pt-5 pb-5 sm:px-6 sm:pt-6 sm:pb-6 flex flex-col items-center text-center">
          {/* Consistent Image Aspect Container prevents layout shift */}
          <div className="relative h-52 sm:h-60 w-full flex items-center justify-center overflow-hidden bg-white">
            <img
              src={primaryImage}
              alt={product.name}
              loading="lazy"
              className="max-h-full w-auto object-contain transition-transform duration-300 group-hover:scale-[1.04]"
            />
          </div>

          <h3 className="mt-3 font-editorial text-base sm:text-[17px] font-medium text-brand-ink line-clamp-1">
            {product.name}
          </h3>

          <p className="mt-0.5 font-editorial text-sm sm:text-[15px] text-neutral-800">
            {formatPrice(product.base_price, settings.currency_symbol)}
          </p>
        </div>
      </div>
    </Link>
  );
}
