import { Link } from 'react-router-dom';
import { Heart, SlidersHorizontal } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../lib/formatters';
import type { Product } from '../../types';

interface ProductCardProps {
  product: Product;
}

export function ProductCard({ product }: ProductCardProps) {
  const { settings } = useSiteSettings();
  const { isInWishlist, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const saved = isInWishlist(product.id);
  const primaryImage =
    product.images?.find((img) => img.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    '/images/watch-openheart.jpg';
  const customizableCount = product.customizations?.length ?? 0;

  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const added = toggleWishlist(product.id);
    showToast(
      added ? `${product.name} added to wishlist.` : `${product.name} removed from wishlist.`,
      'info',
    );
  };

  return (
    <article className="group relative flex flex-col rounded-xl border border-neutral-200 bg-white overflow-hidden transition-all duration-300 hover:border-brand-burgundy/40 hover:shadow-editorial">
      {/* Wishlist Button */}
      <button
        type="button"
        onClick={handleToggleWishlist}
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        className={`absolute top-3 right-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border bg-white/95 shadow-sm transition-colors ${
          saved
            ? 'border-brand-burgundy text-brand-burgundy'
            : 'border-neutral-200 text-neutral-500 hover:text-brand-burgundy'
        }`}
      >
        <Heart className={`h-4 w-4 ${saved ? 'fill-brand-burgundy' : ''}`} />
      </button>

      {/* Out of stock / Customizable Badges */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5">
        {product.stock_quantity <= 0 && (
          <span className="rounded bg-neutral-900/85 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
            Out of Stock
          </span>
        )}
        {customizableCount > 0 && product.stock_quantity > 0 && (
          <span className="inline-flex items-center gap-1 rounded bg-brand-cream/95 border border-amber-900/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-brand-burgundy">
            <SlidersHorizontal className="h-3 w-3" />
            Customizable
          </span>
        )}
      </div>

      {/* Image Frame */}
      <Link
        to={`/product/${product.slug}`}
        className="flex h-64 w-full items-center justify-center bg-brand-blush-soft/50 p-6 overflow-hidden"
      >
        <img
          src={primaryImage}
          alt={product.name}
          loading="lazy"
          className="max-h-full w-auto object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
        />
      </Link>

      {/* Details */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          {product.category && (
            <p className="text-[11px] font-semibold uppercase tracking-widest text-brand-burgundy/80">
              {product.category.name}
            </p>
          )}
          <Link to={`/product/${product.slug}`} className="mt-1 block">
            <h3 className="font-editorial text-lg font-medium text-brand-ink group-hover:text-brand-burgundy transition-colors line-clamp-1">
              {product.name}
            </h3>
          </Link>
          {product.short_description && (
            <p className="mt-1.5 text-xs text-neutral-600 line-clamp-2 leading-relaxed">
              {product.short_description}
            </p>
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2">
            <span className="font-sans text-base font-semibold text-brand-ink">
              {formatPrice(product.base_price, settings.currency_symbol)}
            </span>
            {product.compare_at_price && product.compare_at_price > product.base_price && (
              <span className="text-xs text-neutral-400 line-through">
                {formatPrice(product.compare_at_price, settings.currency_symbol)}
              </span>
            )}
          </div>
          <Link
            to={`/product/${product.slug}`}
            className="text-xs font-semibold uppercase tracking-wider text-brand-burgundy hover:underline"
          >
            {customizableCount > 0 ? 'Customize' : 'View'} &rarr;
          </Link>
        </div>
      </div>
    </article>
  );
}
