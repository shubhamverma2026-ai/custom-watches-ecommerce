import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, ImagePlus, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '../components/product/ProductCard';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { buildBackgroundCss, formatPrice } from '../lib/formatters';
import { getCollectionBySlug } from '../services/catalogService';
import type { Collection } from '../types';

export function DiscoverPage() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSiteSettings();

  const [collection, setCollection] = useState<Collection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!slug) {
        setIsLoading(false);
        return;
      }
      try {
        setIsLoading(true);
        setError(null);
        const result = await getCollectionBySlug(slug);
        if (active) setCollection(result);
      } catch {
        if (active) setError('Unable to load collection details right now.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  if (isLoading) {
    return <LoadingSpinner fullScreen label="Loading collection modifications..." />;
  }

  if (error) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-editorial text-2xl font-semibold text-brand-ink">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-neutral-600">{error}</p>
        <div className="mt-6">
          <Link to="/">
            <Button variant="primary">Back to Home</Button>
          </Link>
        </div>
      </section>
    );
  }

  if (!collection) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-burgundy">
          Collection Not Found
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold text-brand-ink">
          This collection is unavailable.
        </h1>
        <p className="mt-3 text-sm text-neutral-600">
          Explore our full wristwatch catalog or return to the homepage.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/">
            <Button variant="secondary">Return Home</Button>
          </Link>
          <Link to="/shop">
            <Button variant="primary">Browse Shop</Button>
          </Link>
        </div>
      </section>
    );
  }

  const featuredWatch = collection.featured_product || collection.products?.[0] || null;
  const customizationGroups = (featuredWatch?.customizations || [])
    .filter((pc) => pc.group && pc.group.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="w-full">
      {/* Editorial Hero Band preserving the Homepage Collection Aesthetic */}
      <section
        className="w-full"
        style={{
          background: buildBackgroundCss(collection.bg_style),
          color: collection.bg_style?.textColor || '#111111',
        }}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider opacity-80 hover:opacity-100 transition-opacity"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Collections
          </Link>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 items-center gap-8 lg:gap-12">
            <div className="space-y-4">
              {collection.subtitle && (
                <p className="text-xs font-semibold uppercase tracking-[0.22em] opacity-80">
                  {collection.subtitle}
                </p>
              )}
              <h1 className="font-editorial text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight uppercase">
                {collection.title}
              </h1>
              {collection.description && (
                <p className="text-sm sm:text-base leading-relaxed opacity-90 max-w-xl">
                  {collection.description}
                </p>
              )}

              {featuredWatch && (
                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <div className="rounded-lg bg-white/80 backdrop-blur-xs px-4 py-2.5 border border-black/10">
                    <span className="block text-[11px] uppercase tracking-wider text-neutral-500">
                      Starting Base Price
                    </span>
                    <span className="font-sans text-lg font-bold text-brand-ink">
                      {formatPrice(featuredWatch.base_price, settings.currency_symbol)}
                    </span>
                  </div>

                  <Link to={`/product/${featuredWatch.slug}`}>
                    <Button variant="primary" size="lg">
                      Customize &amp; Buy
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center">
              <div className="h-[280px] sm:h-[360px] w-full max-w-[360px] flex items-center justify-center">
                <img
                  src={collection.image_url}
                  alt={collection.title}
                  className="max-h-full w-auto object-contain mix-blend-multiply"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Available Modifications Showcase (Separate from interactive Product Customizer) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-brand-burgundy">
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Bespoke Specifications
            </p>
            <h2 className="mt-2 font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
              Available Modifications &amp; Craft Options
            </h2>
            {collection.modification_summary && (
              <p className="mt-2 text-sm text-neutral-600 max-w-2xl">
                {collection.modification_summary}
              </p>
            )}
          </div>

          {featuredWatch && (
            <Link to={`/product/${featuredWatch.slug}`} className="shrink-0">
              <Button variant="secondary">
                Open Interactive Customizer
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          )}
        </div>

        {featuredWatch && (featuredWatch.dial_config?.allow_custom_photo ?? true) && (
          <div className="mt-8 rounded-xl border border-brand-burgundy/25 bg-brand-cream/40 p-5 sm:p-7 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-burgundy text-white">
                <ImagePlus className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-editorial text-xl font-semibold text-brand-ink">
                  Custom Photo Dial Printing
                </h3>
                <p className="mt-1 text-sm text-neutral-600 max-w-2xl">
                  Upload any personal photograph or artwork, crop, zoom, and slide left-right to preview it live inside the watch dial before ordering.
                </p>
                <p className="mt-2 text-xs font-semibold text-brand-burgundy">
                  {Number(featuredWatch.dial_config?.additional_price || 0) > 0
                    ? `+ ${formatPrice(Number(featuredWatch.dial_config?.additional_price || 0), settings.currency_symbol)} print charge`
                    : 'Included in base price'}
                </p>
              </div>
            </div>

            <Link to={`/product/${featuredWatch.slug}`} className="shrink-0">
              <Button variant="primary" size="sm">
                Upload Photo on Watch
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        )}

        {customizationGroups.length === 0 ? (
          <div className="mt-8 rounded-xl border border-neutral-200 bg-brand-cream/40 p-8 text-center">
            <p className="text-sm text-neutral-700">
              This collection is crafted in its signature factory configuration. View the timepiece details to order.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-8">
            {customizationGroups.map((pc) => {
              const group = pc.group!;
              const options = (group.options || [])
                .filter((opt) => opt.is_active)
                .sort((a, b) => a.sort_order - b.sort_order);

              return (
                <div
                  key={pc.id}
                  className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-7 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-100 pb-4">
                    <div>
                      <h3 className="font-editorial text-xl font-semibold text-brand-ink">
                        {group.display_title}
                      </h3>
                      {group.description && (
                        <p className="mt-1 text-sm text-neutral-600">{group.description}</p>
                      )}
                    </div>
                    <Badge
                      className={
                        pc.is_required_override ?? group.is_required
                          ? 'bg-brand-cream text-brand-burgundy border-brand-burgundy/20'
                          : 'bg-neutral-100 text-neutral-700 border-neutral-200'
                      }
                    >
                      {pc.is_required_override ?? group.is_required ? 'Required Choice' : 'Optional Upgrade'}
                    </Badge>
                  </div>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {options.map((option) => (
                      <div
                        key={option.id}
                        className="flex items-start gap-3.5 rounded-lg border border-neutral-100 bg-neutral-50/60 p-4"
                      >
                        {option.image_url ? (
                          <img
                            src={option.image_url}
                            alt={option.name}
                            className="h-12 w-12 rounded-md object-cover border border-neutral-200 shrink-0"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="mt-0.5 h-8 w-8 rounded-full border border-neutral-300 shrink-0 shadow-inner"
                            style={{ backgroundColor: option.swatch_hex || '#E5E7EB' }}
                          />
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-semibold text-brand-ink">
                              {option.name}
                            </h4>
                            <CheckCircle2 className="h-4 w-4 text-brand-burgundy/70 shrink-0" />
                          </div>
                          {option.description && (
                            <p className="mt-1 text-xs text-neutral-600 leading-relaxed">
                              {option.description}
                            </p>
                          )}
                          <p className="mt-2 text-xs font-semibold text-brand-burgundy">
                            {option.additional_price > 0
                              ? `+ ${formatPrice(option.additional_price, settings.currency_symbol)} extra`
                              : 'Included in base price'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Collection Timepieces */}
      {collection.products && collection.products.length > 0 && (
        <section className="bg-brand-blush-soft/45 border-t border-neutral-100 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
                  Timepieces in {collection.title}
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Select a watch below to upload a custom dial photo or configure dial &amp; case finishes.
                </p>
              </div>
              <Link
                to="/shop"
                className="text-sm font-semibold text-brand-burgundy hover:underline shrink-0"
              >
                View All Watches &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {collection.products.map((prod) => (
                <ProductCard key={prod.id} product={prod} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
