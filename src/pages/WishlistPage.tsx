import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useCart } from '../context/CartContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../lib/formatters';
import { getProductsByIds } from '../services/catalogService';
import type { Product, SelectedCustomization } from '../types';

function getDefaultSelections(product: Product): SelectedCustomization[] {
  const groups = [...(product.customizations || [])]
    .filter((pc) => pc.group && pc.group.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const selected: SelectedCustomization[] = [];
  for (const pc of groups) {
    const group = pc.group!;
    const isRequired = pc.is_required_override ?? group.is_required;
    const firstOpt = (group.options || [])
      .filter((o) => o.is_active)
      .sort((a, b) => a.sort_order - b.sort_order)[0];
    if (isRequired && firstOpt) {
      selected.push({
        group_id: group.id,
        group_name: group.name,
        option_id: firstOpt.id,
        option_name: firstOpt.name,
        additional_price: firstOpt.additional_price,
        swatch_hex: firstOpt.swatch_hex,
      });
    }
  }
  return selected;
}

export function WishlistPage() {
  const { wishlistIds, toggleWishlist, addItem } = useCart();
  const { settings } = useSiteSettings();
  const { showToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    getProductsByIds(wishlistIds)
      .then((res) => {
        if (active) setProducts(res);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wishlistIds]);

  const handleQuickAdd = (product: Product) => {
    if (product.stock_quantity <= 0) return;
    const primaryImage =
      product.images?.find((img) => img.is_primary)?.image_url ||
      product.images?.[0]?.image_url ||
      '/images/watch-openheart.jpg';

    addItem({
      product_id: product.id,
      product_name: product.name,
      product_slug: product.slug,
      product_image: primaryImage,
      base_price: product.base_price,
      quantity: 1,
      selected_customizations: getDefaultSelections(product),
    });
    showToast(`${product.name} added to cart.`, 'success');
  };

  if (isLoading) {
    return <LoadingSpinner fullScreen label="Loading your wishlist..." />;
  }

  if (products.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-blush text-brand-burgundy">
          <Heart className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-editorial text-3xl font-semibold text-brand-ink">
          Your Wishlist is Empty
        </h1>
        <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
          Tap the heart icon on any watch while browsing to save your favorites here.
        </p>
        <div className="mt-7">
          <Link to="/shop">
            <Button variant="primary">Explore Watches</Button>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
          Saved Wishlist ({products.length})
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Customize your saved wristwatches or add them directly to your cart.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => {
          const primaryImage =
            product.images?.find((img) => img.is_primary)?.image_url ||
            product.images?.[0]?.image_url ||
            '/images/watch-openheart.jpg';

          return (
            <article
              key={product.id}
              className="flex flex-col rounded-xl border border-neutral-200 bg-white overflow-hidden"
            >
              <Link
                to={`/product/${product.slug}`}
                className="flex h-60 items-center justify-center bg-brand-blush-soft/45 p-6"
              >
                <img
                  src={primaryImage}
                  alt={product.name}
                  className="max-h-full w-auto object-contain mix-blend-multiply"
                />
              </Link>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <Link
                    to={`/product/${product.slug}`}
                    className="font-editorial text-lg font-semibold text-brand-ink hover:text-brand-burgundy"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1 text-sm font-semibold text-brand-burgundy">
                    {formatPrice(product.base_price, settings.currency_symbol)}
                  </p>
                </div>

                <div className="mt-5 flex flex-col gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={product.stock_quantity <= 0}
                    onClick={() => handleQuickAdd(product)}
                    className="w-full"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {product.stock_quantity > 0 ? 'Add to Cart' : 'Out of Stock'}
                  </Button>

                  <div className="flex items-center gap-2">
                    <Link to={`/product/${product.slug}`} className="flex-1">
                      <Button variant="secondary" size="sm" className="w-full">
                        Customize
                      </Button>
                    </Link>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${product.name} from wishlist`}
                      onClick={() => {
                        toggleWishlist(product.id);
                        showToast(`${product.name} removed from wishlist.`, 'info');
                      }}
                      className="text-neutral-500 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
