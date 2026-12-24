import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, LogOut, Package, RefreshCw, Shield, User } from 'lucide-react';
import { GoogleSignInButton } from '../components/common/GoogleSignInButton';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { useSiteSettings } from '../context/SiteSettingsContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPrice, ORDER_STATUS_META } from '../lib/formatters';
import { supabase } from '../lib/supabase';
import {
  sanitizePlainText,
  validateEmail,
  validatePhone,
  validateStrongPassword,
} from '../lib/validators';
import { getUserOrders } from '../services/orderService';
import type { Order } from '../types';

type AccountTab = 'auth' | 'profile' | 'orders';
type AuthMode = 'login' | 'register';

export function AccountPage() {
  const { user, profile, isAdmin, signIn, signUp, signOut, refreshProfile } = useAuth();
  const { settings } = useSiteSettings();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<AccountTab>(user ? 'profile' : 'auth');
  const [authMode, setAuthMode] = useState<AuthMode>('login');
  const [showPassword, setShowPassword] = useState(false);

  // Auth form fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Profile fields
  const [profileName, setProfileName] = useState(profile?.full_name || '');
  const [profilePhone, setProfilePhone] = useState(profile?.phone || '');
  const [profileAddress, setProfileAddress] = useState(
    profile?.default_shipping_address?.line1 || '',
  );
  const [profileCity, setProfileCity] = useState(
    profile?.default_shipping_address?.city || '',
  );
  const [profileState, setProfileState] = useState(
    profile?.default_shipping_address?.state || '',
  );
  const [profilePostal, setProfilePostal] = useState(
    profile?.default_shipping_address?.postalCode || '',
  );
  const [profileCountry, setProfileCountry] = useState(
    profile?.default_shipping_address?.country || 'India',
  );
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  // Orders list
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  const loadOrders = useCallback(async (uid: string) => {
    setOrdersLoading(true);
    try {
      const list = await getUserOrders(uid);
      setOrders(list);
    } catch {
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      setProfileName(profile.full_name || '');
      setProfilePhone(profile.phone || '');
      setProfileAddress(profile.default_shipping_address?.line1 || '');
      setProfileCity(profile.default_shipping_address?.city || '');
      setProfileState(profile.default_shipping_address?.state || '');
      setProfilePostal(profile.default_shipping_address?.postalCode || '');
      setProfileCountry(profile.default_shipping_address?.country || 'India');
    }
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }
    if (activeTab === 'auth') {
      setActiveTab('orders');
    }
    void loadOrders(user.id);
  }, [user, activeTab, loadOrders]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    if (!validateEmail(email)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (authMode === 'register') {
      const pwCheck = validateStrongPassword(password);
      if (!pwCheck.valid) {
        setAuthError(pwCheck.error || 'Please choose a stronger password.');
        return;
      }
      if (sanitizePlainText(fullName, 120).length < 2) {
        setAuthError('Please enter your full name.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    } else if (password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    const result =
      authMode === 'login'
        ? await signIn(email.trim(), password)
        : await signUp(email.trim(), password, sanitizePlainText(fullName, 120));
    setIsSubmitting(false);

    if (result.error) {
      setAuthError(result.error);
      return;
    }

    showToast(
      authMode === 'login'
        ? 'Signed in successfully.'
        : 'Account created! Please check your email if verification is enabled.',
      'success',
    );
  };

  const handleProfileSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !supabase) {
      showToast('Please sign in first to save your profile.', 'error');
      return;
    }
    if (profilePhone && !validatePhone(profilePhone)) {
      showToast('Please enter a valid phone number.', 'error');
      return;
    }

    try {
      const safeName = sanitizePlainText(profileName, 120);
      const safePhone = sanitizePlainText(profilePhone, 24);
      const safeLine1 = sanitizePlainText(profileAddress, 200);
      const safeCity = sanitizePlainText(profileCity, 80);
      const safeState = sanitizePlainText(profileState, 80);
      const safePostal = sanitizePlainText(profilePostal, 20);
      const safeCountry = sanitizePlainText(profileCountry, 60) || 'India';

      setIsSavingProfile(true);
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: safeName || null,
          phone: safePhone || null,
          default_shipping_address: {
            fullName: safeName,
            phone: safePhone,
            line1: safeLine1,
            city: safeCity,
            state: safeState,
            postalCode: safePostal,
            country: safeCountry,
          },
        })
        .eq('id', user.id);

      if (error) throw error;
      await refreshProfile();
      showToast('Profile and delivery address saved!', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to update profile.',
        'error',
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-burgundy">
            Customer Portal
          </p>
          <h1 className="mt-1 font-editorial text-3xl sm:text-4xl font-semibold text-brand-ink">
            {user
              ? `Welcome, ${profile?.full_name || (user.user_metadata?.full_name as string | undefined) || (user.user_metadata?.name as string | undefined) || user.email}`
              : 'My Account'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link to="/admin">
              <Button variant="secondary" size="sm">
                <Shield className="h-4 w-4" />
                Owner CMS
              </Button>
            </Link>
          )}
          {user && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                void signOut();
                setActiveTab('auth');
              }}
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-neutral-200 pb-3">
        {!user && (
          <button
            type="button"
            onClick={() => setActiveTab('auth')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === 'auth'
                ? 'bg-brand-burgundy text-white'
                : 'text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            <User className="h-4 w-4" />
            Sign In / Register
          </button>
        )}

        {user && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'orders'
                  ? 'bg-brand-burgundy text-white'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <Package className="h-4 w-4" />
              Order History ({orders.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'profile'
                  ? 'bg-brand-burgundy text-white'
                  : 'text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              <User className="h-4 w-4" />
              Profile &amp; Address
            </button>
          </>
        )}
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {activeTab === 'auth' && !user && (
          <div className="mx-auto max-w-md rounded-xl border border-neutral-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            <GoogleSignInButton redirectPath="/account" />

            <div className="relative flex items-center justify-center">
              <span className="border-t border-neutral-200 w-full" />
              <span className="bg-white px-3 text-xs uppercase tracking-wider text-neutral-400 shrink-0">
                or with email
              </span>
              <span className="border-t border-neutral-200 w-full" />
            </div>

            <div className="grid grid-cols-2 rounded-lg bg-neutral-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setAuthError(null);
                }}
                className={`rounded-md py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  authMode === 'login'
                    ? 'bg-white text-brand-ink shadow-xs'
                    : 'text-neutral-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode('register');
                  setAuthError(null);
                }}
                className={`rounded-md py-2 text-xs sm:text-sm font-semibold transition-colors ${
                  authMode === 'register'
                    ? 'bg-white text-brand-ink shadow-xs'
                    : 'text-neutral-600'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} noValidate className="space-y-4">
              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Mehta"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 pr-10 text-sm focus:border-brand-burgundy focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {authMode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">
                    Confirm Password
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                  />
                </div>
              )}

              {authError && (
                <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
                  {authError}
                </p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full"
              >
                {authMode === 'login' ? 'Sign In' : 'Create Customer Account'}
              </Button>
            </form>
          </div>
        )}

        {activeTab === 'profile' && user && (
          <form
            onSubmit={handleProfileSave}
            className="max-w-2xl rounded-xl border border-neutral-200 bg-white p-6 space-y-5"
          >
            <div>
              <h2 className="font-editorial text-xl font-semibold text-brand-ink">
                Customer Profile &amp; Saved Address
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Signed in as {user.email}. Saved details automatically pre-fill during checkout.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Default Street Address
                </label>
                <input
                  type="text"
                  value={profileAddress}
                  onChange={(e) => setProfileAddress(e.target.value)}
                  placeholder="House / Building, Street"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={profileCity}
                  onChange={(e) => setProfileCity(e.target.value)}
                  placeholder="City"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={profileState}
                  onChange={(e) => setProfileState(e.target.value)}
                  placeholder="State"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  PIN / Postal Code
                </label>
                <input
                  type="text"
                  value={profilePostal}
                  onChange={(e) => setProfilePostal(e.target.value)}
                  placeholder="PIN Code"
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  value={profileCountry}
                  onChange={(e) => setProfileCountry(e.target.value)}
                  className="w-full rounded-lg border border-neutral-300 px-3.5 py-2 text-sm focus:border-brand-burgundy focus:outline-none"
                />
              </div>
            </div>

            <Button type="submit" variant="primary" isLoading={isSavingProfile}>
              Save Profile
            </Button>
          </form>
        )}

        {activeTab === 'orders' && user && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-neutral-500">
                All orders placed with your account ({user.email}) are saved here permanently.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => void loadOrders(user.id)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Refresh
              </Button>
            </div>

            {ordersLoading ? (
              <LoadingSpinner label="Loading your order history..." />
            ) : orders.length === 0 ? (
              <div className="rounded-xl border border-neutral-200 bg-white p-10 text-center">
                <p className="text-sm text-neutral-600">You have not placed any orders yet.</p>
                <div className="mt-4">
                  <Link to="/shop">
                    <Button variant="primary" size="sm">
                      Explore Watches
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              orders.map((order) => {
                const statusInfo = ORDER_STATUS_META[order.status];
                return (
                  <article
                    key={order.id}
                    className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 pb-4">
                      <div>
                        <p className="text-xs text-neutral-500">
                          Placed on {formatDate(order.created_at)}
                        </p>
                        <h3 className="font-mono text-base font-bold text-brand-ink">
                          {order.order_number}
                        </h3>
                      </div>

                      <div className="flex items-center gap-3">
                        <Badge className={statusInfo.badgeClass}>
                          {statusInfo.label}
                        </Badge>
                        <span className="font-sans text-base font-bold text-brand-burgundy">
                          {formatPrice(Number(order.total_amount), settings.currency_symbol)}
                        </span>
                      </div>
                    </div>

                    {order.items && order.items.length > 0 && (
                      <ul className="divide-y divide-neutral-100">
                        {order.items.map((item) => (
                          <li key={item.id} className="py-3 flex items-start gap-4">
                            {item.product_image_snapshot && (
                              <img
                                src={item.product_image_snapshot}
                                alt={item.product_name_snapshot}
                                className="h-14 w-14 rounded border border-neutral-200 bg-neutral-50 p-1 object-contain shrink-0"
                              />
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between gap-2 text-sm font-semibold text-brand-ink">
                                <span>
                                  {item.product_name_snapshot} &times; {item.quantity}
                                </span>
                                <span>
                                  {formatPrice(Number(item.line_total), settings.currency_symbol)}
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
                                    {Number(item.custom_dial_price_snapshot || 0) > 0
                                      ? ` (+${formatPrice(Number(item.custom_dial_price_snapshot), settings.currency_symbol)})`
                                      : ''}
                                  </span>
                                </div>
                              )}
                              {item.customizations && item.customizations.length > 0 && (
                                <p className="mt-1 text-xs text-neutral-500">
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
                    )}

                    <div className="flex justify-end">
                      <Link
                        to={`/track-order?order=${encodeURIComponent(order.order_number)}&email=${encodeURIComponent(order.customer_email)}`}
                        className="text-xs font-semibold text-brand-burgundy hover:underline"
                      >
                        Track Order Progress &rarr;
                      </Link>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
