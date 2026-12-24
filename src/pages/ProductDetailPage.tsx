import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { DialPhotoCustomizer } from '../components/product/DialPhotoCustomizer';
import { ProductCard } from '../components/product/ProductCard';
import { ProductCustomizer } from '../components/product/ProductCustomizer';
import { ProductGallery } from '../components/product/ProductGallery';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useCart } from '../context/CartContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useToast } from '../context/ToastContext';
import { normalizeDialConfig } from '../lib/dialCanvas';
import { computeUnitPrice, formatPrice } from '../lib/formatters';
import { getProductBySlug, getRelatedProducts } from '../services/catalogService';
import type {
  CustomDialDesign,
  CustomizationOption,
  Product,
  SelectedCustomization,
} from '../types';

function buildInitialSelections(product: Product): SelectedCustomization[] {
  const groups = [...(product.customizations || [])]
    .filter((pc) => pc.group && pc.group.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const initial: SelectedCustomization[] = [];

  for (const pc of groups) {
    const group = pc.group!;
    const isRequired = pc.is_required_override ?? group.is_required;
    const activeOptions = (group.options || [])
      .filter((o) => o.is_active)
      .sort((a, b) => a.sort_order - b.sort_order);

    if (isRequired && activeOptions.length > 0) {
      const first = activeOptions[0];
      initial.push({
        group_id: group.id,
        group_name: group.name,
        option_id: first.id,
        option_name: first.name,
        additional_price: first.additional_price,
        swatch_hex: first.swatch_hex,
      });
    }
  }

  return initial;
}

export function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const { addItem, isInWishlist, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [selections, setSelections] = useState<SelectedCustomization[]>([]);
  const [customDial, setCustomDial] = useState<CustomDialDesign | null>(null);
  const [quantity, setQuantity] = useState(1);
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
        const found = await getProductBySlug(slug);
        if (!active) return;

        setProduct(found);
        setCustomDial(null);
        setQuantity(1);
        if (found) {
          setSelections(buildInitialSelections(found));
          const related = await getRelatedProducts(found, 3);
          if (active) setRelatedProducts(related);
        } else {
          setSelections([]);
          setRelatedProducts([]);
        }
      } catch {
        if (active) setError('Unable to load watch details.');
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug]);

  const dialConfig = useMemo(
    () => normalizeDialConfig(product?.dial_config),
    [product?.dial_config],
  );

  const customDialFee = useMemo(
    () => (customDial && dialConfig.allow_custom_photo ? dialConfig.additional_price : 0),
    [customDial, dialConfig],
  );

  const modificationsTotal = useMemo(
    () =>
      selections.reduce((sum, item) => sum + Number(item.additional_price || 0), 0) +
      customDialFee,
    [selections, customDialFee],
  );

  const liveUnitPrice = useMemo(
    () => (product ? computeUnitPrice(product.base_price, selections, customDialFee) : 0),
    [product, selections, customDialFee],
  );

  const handleSelectOption = (
    groupId: string,
    groupName: string,
    selectionType: 'single' | 'multiple',
    option: CustomizationOption,
  ) => {
    setSelections((prev) => {
      const exists = prev.some(
        (s) => s.group_id === groupId && s.option_id === option.id,
      );

      if (selectionType === 'multiple') {
        if (exists) {
          return prev.filter(
            (s) => !(s.group_id === groupId && s.option_id === option.id),
          );
        }
        return [
          ...prev,
          {
            group_id: groupId,
            group_name: groupName,
            option_id: option.id,
            option_name: option.name,
            additional_price: option.additional_price,
            swatch_hex: option.swatch_hex,
          },
        ];
      }

      // Single-select: allow deselecting only if the group is optional
      const pc = product?.customizations?.find((item) => item.group_id === groupId);
      const isRequired = pc ? (pc.is_required_override ?? pc.group?.is_required ?? false) : false;

      if (exists && !isRequired) {
        return prev.filter((s) => s.group_id !== groupId);
      }

      const withoutGroup = prev.filter((s) => s.group_id !== groupId);
      return [
        ...withoutGroup,
        {
          group_id: groupId,
          group_name: groupName,
          option_id: option.id,
          option_name: option.name,
          additional_price: option.additional_price,
          swatch_hex: option.swatch_hex,
        },
      ];
    });
  };

  if (isLoading) {
    return <LoadingSpinner fullScreen label="Loading timepiece..." />;
  }

  if (error) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-editorial text-2xl font-semibold text-brand-ink">
          Could not load product
        </h1>
        <p className="mt-2 text-sm text-neutral-600">{error}</p>
        <div className="mt-6">
          <Link to="/shop">
            <Button variant="primary">Back to Shop</Button>
          </Link>
        </div>
      </section>
    );
  }

  if (!product) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-burgundy">
          Watch Not Found
        </p>
        <h1 className="mt-2 font-editorial text-3xl font-semibold text-brand-ink">
          This watch is no longer available.
        </h1>
        <div className="mt-6">
          <Link to="/shop">
            <Button variant="primary">Explore Available Watches</Button>
          </Link>
        </div>
      </section>
    );
  }

  const inStock = product.stock_quantity > 0;
  const savedInWishlist = isInWishlist(product.id);
  const primaryImage =
    product.images?.find((img) => img.is_primary)?.image_url ||
    product.images?.[0]?.image_url ||
    '/images/watch-openheart.jpg';

  const handleAddToCart = () => {
    if (!inStock) return;

    // Verify all required customization groups have a selection
    const missingRequired = (product.customizations || []).find((pc) => {
      if (!pc.group || !pc.group.is_active) return false;
      const isRequired = pc.is_required_override ?? pc.group.is_required;
      const hasOptions = (pc.group.options || []).some((o) => o.is_active);
      if (!isRequired || !hasOptions) return false;
      return !selections.some((s) => s.group_id === pc.group_id);
    });

    if (missingRequired?.group) {
      showToast(`Please select ${missingRequired.group.display_title}.`, 'error');
      return;
    }

    addItem({
      product_id: product.id,
      product_name: product.name,
      product_slug: product.slug,
      product_image: primaryImage,
      base_price: product.base_price,
      quantity,
      selected_customizations: selections,
      custom_dial: customDial
        ? {
            ...customDial,
            additionalPrice: customDialFee,
          }
        : null,
    });

    showToast(`${product.name} added to your cart.`, 'success');
  };

  const handleWishlistToggle = () => {
    const added = toggleWishlist(product.id);
    showToast(
      added ? `${product.name} saved to wishlist.` : `${product.name} removed from wishlist.`,
      'info',
    );
  };

  return (
    <div className="w-full">
      {/* Breadcrumb */}
      <div className="border-b border-neutral-100 bg-neutral-50/60">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-3 text-xs text-neutral-500 flex flex-wrap items-center gap-2">
          <Link to="/" className="hover:text-brand-burgundy">
            Home
          </Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-brand-burgundy">
            Shop
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                to={`/shop?category=${product.category.slug}`}
                className="hover:text-brand-burgundy"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="font-medium text-brand-ink">{product.name}</span>
        </div>
      </div>

      {/* Main Product & Customizer Section */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left: Gallery with Live Custom Dial Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <ProductGallery
              productName={product.name}
              images={product.images}
              dialConfig={dialConfig}
              customDial={customDial}
              onToggleHands={() =>
                setCustomDial((prev) =>
                  prev ? { ...prev, showHands: !prev.showHands } : prev,
                )
              }
            />
          </div>

          {/* Right: Info + Customizer + Actions */}
          <div className="lg:col-span-7 space-y-7">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                {product.category && (
                  <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-burgundy">
                    {product.category.name}
                  </span>
                )}
                <Badge
                  className={
                    inStock
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }
                >
                  {inStock
                    ? `In Stock (${product.stock_quantity} available)`
                    : 'Out of Stock'}
                </Badge>
              </div>

              <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
                {product.name}
              </h1>

              <p className="mt-1 text-xs text-neutral-500">SKU: {product.sku}</p>

              {/* Live Price Display */}
              <div className="mt-4 flex flex-wrap items-baseline gap-3">
                <span className="font-sans text-2xl sm:text-3xl font-bold text-brand-ink">
                  {formatPrice(liveUnitPrice, settings.currency_symbol)}
                </span>
                {product.compare_at_price && product.compare_at_price > product.base_price && (
                  <span className="text-base text-neutral-400 line-through">
                    {formatPrice(
                      product.compare_at_price + modificationsTotal,
                      settings.currency_symbol,
                    )}
                  </span>
                )}
                {modificationsTotal > 0 && (
                  <span className="text-xs font-medium text-brand-burgundy bg-brand-cream px-2.5 py-1 rounded">
                    Includes +{formatPrice(modificationsTotal, settings.currency_symbol)} modifications
                  </span>
                )}
              </div>

              {product.description && (
                <p className="mt-4 text-sm sm:text-base text-neutral-700 leading-relaxed">
                  {product.description}
                </p>
              )}
            </div>

            {/* Dynamic Product & Custom Dial Photo Customizer */}
            {((product.customizations && product.customizations.length > 0) ||
              dialConfig.allow_custom_photo) && (
              <div className="rounded-xl border border-neutral-200 bg-neutral-50/40 p-5 sm:p-6 space-y-6">
                {dialConfig.allow_custom_photo && (
                  <DialPhotoCustomizer
                    dialConfig={dialConfig}
                    value={customDial}
                    onChange={setCustomDial}
                  />
                )}

                {product.customizations && product.customizations.length > 0 && (
                  <ProductCustomizer
                    customizations={product.customizations}
                    selections={selections}
                    onSelectOption={handleSelectOption}
                  />
                )}

                {/* Live Price Breakdown */}
                <div className="mt-6 border-t border-neutral-200 pt-4 space-y-1.5 text-xs sm:text-sm">
                  <div className="flex justify-between text-neutral-600">
                    <span>Base Timepiece</span>
                    <span>{formatPrice(product.base_price, settings.currency_symbol)}</span>
                  </div>
                  {customDial && (
                    <div className="flex justify-between text-neutral-600">
                      <span>
                        Custom Dial Photo:{' '}
                        <strong className="text-brand-ink">Uploaded Artwork</strong>
                      </span>
                      <span>
                        {customDialFee > 0
                          ? `+ ${formatPrice(customDialFee, settings.currency_symbol)}`
                          : 'Included'}
                      </span>
                    </div>
                  )}
                  {selections.map((sel) => (
                    <div
                      key={`${sel.group_id}-${sel.option_id}`}
                      className="flex justify-between text-neutral-600"
                    >
                      <span>
                        {sel.group_name}: <strong className="text-brand-ink">{sel.option_name}</strong>
                      </span>
                      <span>
                        {sel.additional_price > 0
                          ? `+ ${formatPrice(sel.additional_price, settings.currency_symbol)}`
                          : 'Included'}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-2 border-t border-neutral-200 text-sm sm:text-base font-bold text-brand-ink">
                    <span>Configured Price (per watch)</span>
                    <span className="text-brand-burgundy">
                      {formatPrice(liveUnitPrice, settings.currency_symbol)}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Quantity + Cart / Wishlist Actions */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              {/* Quantity Stepper */}
              <div className="inline-flex items-center justify-between rounded-lg border border-neutral-300 bg-white px-2 py-1.5 sm:w-36">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={!inStock || quantity <= 1}
                  aria-label="Decrease quantity"
                  className="rounded p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-brand-ink tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) => Math.min(product.stock_quantity, q + 1))
                  }
                  disabled={!inStock || quantity >= product.stock_quantity}
                  aria-label="Increase quantity"
                  className="rounded p-1.5 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                variant="primary"
                size="lg"
                disabled={!inStock}
                onClick={handleAddToCart}
                className="flex-1"
              >
                <ShoppingBag className="h-4 w-4" />
                {inStock
                  ? `Add to Cart — ${formatPrice(liveUnitPrice * quantity, settings.currency_symbol)}`
                  : 'Currently Out of Stock'}
              </Button>

              <Button
                variant="secondary"
                size="lg"
                onClick={handleWishlistToggle}
                aria-label={savedInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart
                  className={`h-4 w-4 ${
                    savedInWishlist ? 'fill-brand-burgundy text-brand-burgundy' : ''
                  }`}
                />
                <span className="sm:hidden lg:inline">
                  {savedInWishlist ? 'Saved' : 'Wishlist'}
                </span>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600 pt-1">
              <button
                type="button"
                onClick={() => navigate('/cart')}
                className="font-semibold text-brand-burgundy hover:underline"
              >
                View Cart &rarr;
              </button>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-4 w-4 text-brand-burgundy" />
                Free shipping on orders above {formatPrice(1500, settings.currency_symbol)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-burgundy" />
                1-Year Atelier Craft Warranty
              </span>
            </div>

            {/* Specifications Table */}
            {product.specifications && Object.keys(product.specifications).length > 0 && (
              <div className="pt-4 border-t border-neutral-200">
                <h2 className="font-editorial text-lg font-semibold text-brand-ink mb-3">
                  Timepiece Specifications
                </h2>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
                  {Object.entries(product.specifications).map(([key, value]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between border-b border-neutral-100 pb-2"
                    >
                      <dt className="text-neutral-500">{key}</dt>
                      <dd className="font-medium text-brand-ink flex items-center gap-1">
                        <Check className="h-3.5 w-3.5 text-brand-burgundy/70" />
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Related Watches */}
      {relatedProducts.length > 0 && (
        <section className="bg-brand-blush-soft/45 border-t border-neutral-100 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink mb-8">
              You May Also Appreciate
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {relatedProducts.map((rel) => (
                <ProductCard key={rel.id} product={rel} />
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
