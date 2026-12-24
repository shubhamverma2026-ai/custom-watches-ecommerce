import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Lock, PackageCheck, ShieldCheck, UserCheck } from 'lucide-react';
import { GoogleSignInButton } from '../components/common/GoogleSignInButton';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useToast } from '../context/ToastContext';
import { formatPrice } from '../lib/formatters';
import { sanitizePlainText, validateEmail, validatePhone } from '../lib/validators';
import { calculateShippingFee, createOrder } from '../services/orderService';
import type { Order } from '../types';

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  line1?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

export function CheckoutPage() {
  const { items, subtotal, clearCart } = useCart();
  const { user, profile, isLoading: authLoading, signIn } = useAuth();
  const { settings } = useSiteSettings();
  const { showToast } = useToast();

  // Inline sign-in state when not signed in
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Delivery form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (profile || user) {
      setFullName((prev) => prev || profile?.full_name || '');
      setEmail((prev) => prev || profile?.email || user?.email || '');
      setPhone((prev) => prev || profile?.phone || '');
      setLine1((prev) => prev || profile?.default_shipping_address?.line1 || '');
      setLine2((prev) => prev || profile?.default_shipping_address?.line2 || '');
      setCity((prev) => prev || profile?.default_shipping_address?.city || '');
      setStateName((prev) => prev || profile?.default_shipping_address?.state || '');
      setPostalCode(
        (prev) => prev || profile?.default_shipping_address?.postalCode || '',
      );
      setCountry(
        (prev) => prev || profile?.default_shipping_address?.country || 'India',
      );
    }
  }, [profile, user]);

  const shippingFee = calculateShippingFee(subtotal);
  const grandTotal = subtotal + shippingFee;

  if (confirmedOrder) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:py-20 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
          Order Confirmed &amp; Saved to Your Account
        </p>
        <h1 className="mt-2 font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
          Thank you, {confirmedOrder.customer_name}!
        </h1>
        <p className="mt-3 text-sm text-neutral-600 max-w-md mx-auto">
          Your bespoke wristwatch order has been saved to your account and sent for atelier assembly.
        </p>

        <div className="mt-8 rounded-xl border border-neutral-200 bg-brand-cream/40 p-6 text-left space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-neutral-500">Order Number</span>
            <strong className="text-brand-burgundy font-mono">
              {confirmedOrder.order_number}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Account / Verification Email</span>
            <strong className="text-brand-ink">{confirmedOrder.customer_email}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-neutral-500">Payment Method</span>
            <strong className="text-brand-ink">{confirmedOrder.payment_method}</strong>
          </div>
          <div className="flex justify-between border-t border-neutral-200 pt-3 text-base">
            <span className="font-semibold text-brand-ink">Total Payable</span>
            <strong className="text-brand-burgundy">
              {formatPrice(confirmedOrder.total_amount, settings.currency_symbol)}
            </strong>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/account">
            <Button variant="primary">View Order History</Button>
          </Link>
          <Link
            to={`/track-order?order=${encodeURIComponent(confirmedOrder.order_number)}&email=${encodeURIComponent(confirmedOrder.customer_email)}`}
          >
            <Button variant="secondary">
              <PackageCheck className="h-4 w-4" />
              Track This Order
            </Button>
          </Link>
        </div>
      </section>
    );
  }

  if (items.length === 0) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-brand-ink">
          Your cart is empty
        </h1>
        <p className="mt-2 text-sm text-neutral-600">
          Add at least one timepiece to your cart before checking out.
        </p>
        <div className="mt-6">
          <Link to="/shop">
            <Button variant="primary">Explore Watches</Button>
          </Link>
        </div>
      </section>
    );
  }

  if (authLoading) {
    return <LoadingSpinner fullScreen label="Checking your account..." />;
  }

  const handleInlineLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    if (!validateEmail(loginEmail)) {
      setLoginError('Please enter a valid email address.');
      return;
    }
    if (loginPassword.length < 6) {
      setLoginError('Password must be at least 6 characters.');
      return;
    }
    setIsLoggingIn(true);
    const res = await signIn(loginEmail, loginPassword);
    setIsLoggingIn(false);
    if (res.error) {
      setLoginError(res.error);
      return;
    }
    showToast('Signed in! Complete your delivery details below.', 'success');
  };

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-14 sm:py-20">
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          <div className="text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-cream text-brand-burgundy">
              <UserCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-4 font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
              Sign In to Complete Checkout
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-neutral-600">
              Sign in with Google or your account so all of your watch orders, customizations, and tracking updates stay saved permanently.
            </p>
          </div>

          <GoogleSignInButton redirectPath="/checkout" label="Continue with Google to Checkout" />

          <div className="relative flex items-center justify-center">
            <span className="border-t border-neutral-200 w-full" />
            <span className="bg-white px-3 text-xs uppercase tracking-wider text-neutral-400 shrink-0">
              or sign in with email
            </span>
            <span className="border-t border-neutral-200 w-full" />
          </div>

          <form onSubmit={handleInlineLogin} noValidate className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-700 mb-1">
                Password
              </label>
              <input
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
              />
            </div>

            {loginError && (
              <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                {loginError}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" isLoading={isLoggingIn} className="w-full">
              Sign In &amp; Continue
            </Button>
          </form>

          <p className="text-center text-xs text-neutral-500">
            New customer?{' '}
            <Link to="/account" className="font-semibold text-brand-burgundy hover:underline">
              Create an account here
            </Link>
          </p>
        </div>
      </div>
    );
  }

  const validate = (): boolean => {
    const next: FormErrors = {};
    if (fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!validateEmail(email)) next.email = 'Please enter a valid email address.';
    if (!validatePhone(phone)) next.phone = 'Please enter a valid contact phone number.';
    if (line1.trim().length < 4) next.line1 = 'Please enter your street address.';
    if (city.trim().length < 2) next.city = 'City is required.';
    if (stateName.trim().length < 2) next.state = 'State is required.';
    if (postalCode.trim().length < 4) next.postalCode = 'Postal / PIN code is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      showToast('Please review the highlighted fields.', 'error');
      return;
    }

    try {
      setIsSubmitting(true);
      const order = await createOrder({
        userId: user.id,
        customerName: sanitizePlainText(fullName, 120),
        customerEmail: email.trim().toLowerCase(),
        customerPhone: sanitizePlainText(phone, 24),
        shippingAddress: {
          fullName: sanitizePlainText(fullName, 120),
          phone: sanitizePlainText(phone, 24),
          line1: sanitizePlainText(line1, 200),
          line2: sanitizePlainText(line2, 200) || undefined,
          city: sanitizePlainText(city, 80),
          state: sanitizePlainText(stateName, 80),
          postalCode: sanitizePlainText(postalCode, 20),
          country: sanitizePlainText(country, 60) || 'India',
        },
        paymentMethod:
          paymentMethod === 'cod'
            ? 'Cash on Delivery / Manual Confirmation'
            : 'Online Payment (Pending Gateway)',
        notes: sanitizePlainText(notes, 500),
        items,
      });

      clearCart();
      setConfirmedOrder(order);
      showToast(`Order ${order.order_number} placed and saved to your account!`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not complete checkout. Please try again.',
        'error',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
          Checkout
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Ordering as <strong>{user.email}</strong>. This order will stay saved in your Account Order History.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Customer & Address Form */}
        <div className="lg:col-span-7 space-y-8">
          <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-brand-ink">
              1. Contact Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Aarav Mehta"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-rose-600">{errors.email}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-rose-600">{errors.phone}</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-brand-ink">
              2. Delivery Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Address Line 1 *
                </label>
                <input
                  type="text"
                  value={line1}
                  onChange={(e) => setLine1(e.target.value)}
                  placeholder="House / Flat No., Building, Street"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.line1 && (
                  <p className="mt-1 text-xs text-rose-600">{errors.line1}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Address Line 2 (Landmark / Area)
                </label>
                <input
                  type="text"
                  value={line2}
                  onChange={(e) => setLine2(e.target.value)}
                  placeholder="Optional landmark or apartment details"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  City *
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.city && (
                  <p className="mt-1 text-xs text-rose-600">{errors.city}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  State *
                </label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.state && (
                  <p className="mt-1 text-xs text-rose-600">{errors.state}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  PIN / Postal Code *
                </label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
                {errors.postalCode && (
                  <p className="mt-1 text-xs text-rose-600">{errors.postalCode}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Order / Gift Notes
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional delivery instructions or gift message..."
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-editorial text-xl font-semibold text-brand-ink">
              3. Payment &amp; Confirmation
            </h2>

            <label className="flex items-start gap-3 rounded-lg border border-brand-burgundy bg-brand-cream/40 p-4 cursor-pointer">
              <input
                type="radio"
                name="paymentMethod"
                value="cod"
                checked={paymentMethod === 'cod'}
                onChange={() => setPaymentMethod('cod')}
                className="mt-1 accent-brand-burgundy"
              />
              <div>
                <span className="block text-sm font-semibold text-brand-ink">
                  Cash on Delivery / Manual Order Confirmation
                </span>
                <span className="block text-xs text-neutral-600 mt-0.5">
                  Our atelier confirms your custom watch configuration before dispatch. Pay upon delivery or confirmation.
                </span>
              </div>
            </label>

            <div className="flex items-start gap-3 rounded-lg border border-neutral-200 bg-neutral-50 p-4 opacity-70">
              <input
                type="radio"
                name="paymentMethod"
                value="gateway"
                disabled
                className="mt-1"
              />
              <div>
                <span className="block text-sm font-semibold text-neutral-700">
                  Online Payment (UPI / Cards — Gateway Setup Pending)
                </span>
                <span className="block text-xs text-neutral-500 mt-0.5">
                  Architecture is ready for Razorpay or Stripe once merchant API keys are configured.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5 rounded-xl border border-neutral-200 bg-brand-cream/40 p-6 sticky top-24 space-y-5">
          <h2 className="font-editorial text-xl font-semibold text-brand-ink">
            Order Summary ({items.reduce((s, i) => s + i.quantity, 0)} items)
          </h2>

          <ul className="divide-y divide-neutral-200 max-h-80 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.id} className="py-3 flex gap-3">
                <img
                  src={item.product_image}
                  alt={item.product_name}
                  className="h-14 w-14 rounded bg-white p-1.5 object-contain border border-neutral-200 shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-2 text-sm font-medium text-brand-ink">
                    <span className="truncate">
                      {item.product_name} &times; {item.quantity}
                    </span>
                    <span className="shrink-0">
                      {formatPrice(item.unit_price * item.quantity, settings.currency_symbol)}
                    </span>
                  </div>
                  {item.custom_dial && (
                    <div className="mt-1.5 flex items-center gap-2">
                      <img
                        src={item.custom_dial.previewDataUrl}
                        alt="Custom dial artwork"
                        className="h-7 w-7 rounded-full object-cover border border-brand-burgundy/40 shrink-0"
                      />
                      <span className="text-[11px] font-medium text-brand-burgundy">
                        Custom Photo Dial Print
                      </span>
                    </div>
                  )}
                  {item.selected_customizations.length > 0 && (
                    <p className="mt-0.5 text-xs text-neutral-500 line-clamp-2">
                      {item.selected_customizations
                        .map((c) => `${c.group_name}: ${c.option_name}`)
                        .join(' • ')}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          <dl className="space-y-2.5 text-sm border-t border-neutral-200 pt-4">
            <div className="flex justify-between text-neutral-600">
              <dt>Subtotal</dt>
              <dd>{formatPrice(subtotal, settings.currency_symbol)}</dd>
            </div>
            <div className="flex justify-between text-neutral-600">
              <dt>Shipping</dt>
              <dd>
                {shippingFee === 0
                  ? 'Free'
                  : formatPrice(shippingFee, settings.currency_symbol)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-3 text-base font-bold text-brand-ink">
              <dt>Total</dt>
              <dd className="text-brand-burgundy">
                {formatPrice(grandTotal, settings.currency_symbol)}
              </dd>
            </div>
          </dl>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={isSubmitting}
            className="w-full"
          >
            <Lock className="h-4 w-4" />
            Place Order ({formatPrice(grandTotal, settings.currency_symbol)})
          </Button>

          <p className="flex items-center justify-center gap-1.5 text-xs text-neutral-500">
            <ShieldCheck className="h-4 w-4 text-brand-burgundy" />
            Verified server-side pricing enforced at order processing
          </p>
        </aside>
      </form>
    </div>
  );
}
