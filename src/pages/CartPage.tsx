import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useCart } from '../context/CartContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../lib/formatters';
import { calculateShippingFee } from '../services/orderService';

export function CartPage() {
  const { items, subtotal, updateQuantity, removeItem } = useCart();
  const { settings } = useSiteSettings();
  const { showToast } = useToast();

  const shippingFee = calculateShippingFee(subtotal);
  const grandTotal = subtotal + shippingFee;

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-cream text-brand-burgundy">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-editorial text-3xl font-semibold text-brand-ink">
          Your Shopping Cart is Empty
        </h1>
        <p className="mt-2 text-sm text-neutral-600 max-w-md mx-auto">
          Explore our curated collections and customize a wristwatch to begin your order.
        </p>
        <div className="mt-7 flex justify-center gap-3">
          <Link to="/shop">
            <Button variant="primary">Browse Watches</Button>
          </Link>
          <Link to="/">
            <Button variant="secondary">Return Home</Button>
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
        Shopping Cart
      </h1>
      <p className="mt-1 text-sm text-neutral-600">
        Review your selected timepieces and bespoke modifications before checkout.
      </p>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items List */}
        <div className="lg:col-span-8 space-y-4">
          {items.map((item) => (
            <article
              key={item.id}
              className="flex flex-col sm:flex-row gap-5 rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
            >
              <Link
                to={`/product/${item.product_slug}`}
                className="h-28 w-28 shrink-0 rounded-lg bg-brand-blush-soft/45 p-3 flex items-center justify-center mx-auto sm:mx-0"
              >
                <img
                  src={item.product_image}
                  alt={item.product_name}
                  className="max-h-full w-auto object-contain mix-blend-multiply"
                />
              </Link>

              <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <Link
                      to={`/product/${item.product_slug}`}
                      className="font-editorial text-lg font-semibold text-brand-ink hover:text-brand-burgundy transition-colors"
                    >
                      {item.product_name}
                    </Link>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Unit Price: {formatPrice(item.unit_price, settings.currency_symbol)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      removeItem(item.id);
                      showToast(`${item.product_name} removed from cart.`, 'info');
                    }}
                    aria-label={`Remove ${item.product_name} from cart`}
                    className="rounded p-1.5 text-neutral-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Selected Customizations & Custom Dial Photo Breakdown */}
                {(item.selected_customizations.length > 0 || item.custom_dial) && (
                  <div className="rounded-lg bg-neutral-50 border border-neutral-100 p-3 space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                      Selected Modifications
                    </p>
                    {item.custom_dial && (
                      <div className="flex items-center justify-between gap-3 rounded-md border border-brand-burgundy/20 bg-white p-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={item.custom_dial.previewDataUrl}
                            alt="Custom printed watch dial"
                            className="h-10 w-10 rounded-full object-cover border border-brand-burgundy/40 shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-brand-ink truncate">
                              Custom Photo Dial Print
                            </p>
                            <p className="text-[11px] text-neutral-500">
                              Zoom {Math.round(item.custom_dial.zoom * 100)}% &bull; X:{' '}
                              {item.custom_dial.offsetX}% &bull; Y: {item.custom_dial.offsetY}%
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-brand-burgundy shrink-0">
                          {item.custom_dial.additionalPrice > 0
                            ? `+${formatPrice(item.custom_dial.additionalPrice, settings.currency_symbol)}`
                            : 'Included'}
                        </span>
                      </div>
                    )}
                    {item.selected_customizations.length > 0 && (
                      <ul className="space-y-1 text-xs text-neutral-700">
                        {item.selected_customizations.map((mod) => (
                          <li
                            key={`${mod.group_id}-${mod.option_id}`}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="inline-flex items-center gap-2">
                              {mod.swatch_hex && (
                                <span
                                  aria-hidden="true"
                                  className="h-3 w-3 rounded-full border border-neutral-300 shrink-0"
                                  style={{ backgroundColor: mod.swatch_hex }}
                                />
                              )}
                              <span>
                                <strong className="font-medium text-neutral-600">
                                  {mod.group_name}:
                                </strong>{' '}
                                {mod.option_name}
                              </span>
                            </span>
                            <span className="text-neutral-500 shrink-0">
                              {mod.additional_price > 0
                                ? `+${formatPrice(mod.additional_price, settings.currency_symbol)}`
                                : 'Included'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {/* Quantity & Line Total */}
                <div className="flex items-center justify-between gap-4 pt-1">
                  <div className="inline-flex items-center rounded-lg border border-neutral-300 bg-white">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-l-lg"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-3 text-xs font-semibold tabular-nums text-brand-ink">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 text-neutral-600 hover:bg-neutral-100 rounded-r-lg"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p className="font-sans text-base font-bold text-brand-ink">
                    {formatPrice(item.unit_price * item.quantity, settings.currency_symbol)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Order Summary Sidebar */}
        <aside className="lg:col-span-4 rounded-xl border border-neutral-200 bg-brand-cream/40 p-6 sticky top-24">
          <h2 className="font-editorial text-xl font-semibold text-brand-ink">
            Order Summary
          </h2>

          <dl className="mt-5 space-y-3 text-sm border-b border-neutral-200 pb-4">
            <div className="flex justify-between text-neutral-600">
              <dt>Subtotal</dt>
              <dd className="font-medium text-brand-ink">
                {formatPrice(subtotal, settings.currency_symbol)}
              </dd>
            </div>
            <div className="flex justify-between text-neutral-600">
              <dt>Shipping</dt>
              <dd className="font-medium text-brand-ink">
                {shippingFee === 0
                  ? 'Free'
                  : formatPrice(shippingFee, settings.currency_symbol)}
              </dd>
            </div>
          </dl>

          <div className="mt-4 flex justify-between text-base font-bold text-brand-ink">
            <span>Total</span>
            <span className="text-brand-burgundy">
              {formatPrice(grandTotal, settings.currency_symbol)}
            </span>
          </div>

          {shippingFee > 0 && (
            <p className="mt-2 text-xs text-neutral-500">
              Add {formatPrice(1500 - subtotal, settings.currency_symbol)} more for complimentary shipping.
            </p>
          )}

          <div className="mt-6 space-y-3">
            <Link to="/checkout" className="block">
              <Button variant="primary" size="lg" className="w-full">
                Proceed to Checkout
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/shop" className="block">
              <Button variant="secondary" size="md" className="w-full">
                Continue Shopping
              </Button>
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
