import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Package, Search, ShieldAlert } from 'lucide-react';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { formatDate, formatPrice, ORDER_STATUS_META } from '../lib/formatters';
import { validateEmail } from '../lib/validators';
import { trackGuestOrder } from '../services/orderService';
import type { Order, OrderStatus } from '../types';

const PROGRESS_STEPS: { key: OrderStatus; label: string }[] = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'crafting', label: 'Crafting Watch' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

export function TrackOrderPage() {
  const [searchParams] = useSearchParams();
  const { settings } = useSiteSettings();

  const [orderNumber, setOrderNumber] = useState(searchParams.get('order') || '');
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const runLookup = async (ordNum: string, ordEmail: string) => {
    if (!ordNum.trim()) {
      setError('Please enter your Order Number.');
      return;
    }
    if (!validateEmail(ordEmail)) {
      setError('Please enter the email address used during checkout.');
      return;
    }

    try {
      setIsSearching(true);
      setError(null);
      const result = await trackGuestOrder(ordNum, ordEmail);
      if (!result) {
        setOrder(null);
        setError(
          'No matching order was found for that Order Number and Email combination.',
        );
        return;
      }
      setOrder(result);
    } catch (err) {
      setOrder(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to verify order right now. Please try again shortly.',
      );
    } finally {
      setIsSearching(false);
    }
  };

  useEffect(() => {
    const qOrder = searchParams.get('order');
    const qEmail = searchParams.get('email');
    if (qOrder && qEmail) {
      void runLookup(qOrder, qEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void runLookup(orderNumber, email);
  };

  const currentStepIndex = order
    ? PROGRESS_STEPS.findIndex((s) => s.key === order.status)
    : -1;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
          Order Verification
        </p>
        <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
          Track Your Watch Order
        </h1>
        <p className="mt-2 text-sm text-neutral-600 max-w-lg mx-auto">
          Enter both your Order Number and checkout Email Address to securely view assembly and delivery status.
        </p>
      </div>

      {/* Verification Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Order Number *
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g., CW-2026-1001"
              className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm font-mono focus:border-brand-burgundy focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Checkout Email Address *
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-brand-burgundy focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-neutral-500">
            Protected by rate-limited verification against your order email.
          </p>

          <Button type="submit" variant="primary" isLoading={isSearching}>
            <Search className="h-4 w-4" />
            Verify &amp; Track Order
          </Button>
        </div>
      </form>

      {/* Tracked Order Result */}
      {order && (
        <div className="mt-8 rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 space-y-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-5">
            <div>
              <p className="text-xs text-neutral-500">
                Ordered on {formatDate(order.created_at)}
              </p>
              <h2 className="mt-0.5 font-mono text-xl font-bold text-brand-ink">
                {order.order_number}
              </h2>
            </div>

            <Badge className={ORDER_STATUS_META[order.status].badgeClass}>
              {ORDER_STATUS_META[order.status].label}
            </Badge>
          </div>

          {order.status === 'cancelled' ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
              This order has been cancelled. Contact our concierge if you have questions.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {PROGRESS_STEPS.map((step, index) => {
                const completed = index <= currentStepIndex;
                return (
                  <div
                    key={step.key}
                    className={`rounded-lg border p-3 text-center transition-colors ${
                      completed
                        ? 'border-brand-burgundy bg-brand-cream/60 text-brand-ink'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-400'
                    }`}
                  >
                    <div
                      className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                        completed
                          ? 'bg-brand-burgundy text-white'
                          : 'bg-neutral-200 text-neutral-500'
                      }`}
                    >
                      {completed ? <Check className="h-4 w-4" /> : index + 1}
                    </div>
                    <p className="mt-2 text-xs font-semibold">{step.label}</p>
                  </div>
                );
              })}
            </div>
          )}

          <div>
            <h3 className="font-editorial text-lg font-semibold text-brand-ink mb-3 flex items-center gap-2">
              <Package className="h-4 w-4 text-brand-burgundy" />
              Timepieces in This Order
            </h3>
            <ul className="divide-y divide-neutral-100 border-t border-neutral-100">
              {(order.items || []).map((item) => (
                <li key={item.id} className="py-4 flex items-start gap-4">
                  {item.product_image_snapshot && (
                    <img
                      src={item.product_image_snapshot}
                      alt={item.product_name_snapshot}
                      className="h-16 w-16 rounded border border-neutral-200 bg-neutral-50 p-1 object-contain shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2 text-sm font-semibold text-brand-ink">
                      <span>
                        {item.product_name_snapshot} &times; {item.quantity}
                      </span>
                      <span>
                        {formatPrice(item.line_total, settings.currency_symbol)}
                      </span>
                    </div>
                    {item.custom_dial_image_url && (
                      <div className="mt-1.5 flex items-center gap-2">
                        <img
                          src={item.custom_dial_image_url}
                          alt="Custom dial artwork"
                          className="h-8 w-8 rounded-full object-cover border border-brand-burgundy/40 shrink-0"
                        />
                        <span className="text-xs font-medium text-brand-burgundy">
                          Custom Photo Dial Print
                        </span>
                      </div>
                    )}
                    {item.customizations && item.customizations.length > 0 && (
                      <p className="mt-1 text-xs text-neutral-600">
                        {item.customizations
                          .map(
                            (c) =>
                              `${c.group_name_snapshot}: ${c.option_name_snapshot}`,
                          )
                          .join(' • ')}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row justify-between gap-4 border-t border-neutral-200 pt-4 text-sm">
            <div className="text-neutral-600">
              <p className="font-semibold text-brand-ink">Shipping Destination</p>
              <p>
                {order.shipping_address.city}, {order.shipping_address.state}{' '}
                {order.shipping_address.postalCode}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-neutral-500">Order Total ({order.payment_method})</p>
              <p className="text-lg font-bold text-brand-burgundy">
                {formatPrice(order.total_amount, settings.currency_symbol)}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
