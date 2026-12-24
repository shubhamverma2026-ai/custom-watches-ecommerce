import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { validateEmail } from '../../lib/validators';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { user, isAdmin, isLoading: authLoading, signIn, signOut } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [authLoading, user, isAdmin, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!validateEmail(email)) {
      setError('Please enter your administrator email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);
    const result = await signIn(email, password);
    setIsLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    showToast('Signed in. Verifying administrator role...', 'info');
  };

  return (
    <div className="min-h-screen bg-brand-cream/60 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-7 sm:p-9 shadow-editorial">
        <div className="text-center">
          <Link to="/" className="inline-block">
            <BrandLogo />
          </Link>
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-brand-cream px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-brand-burgundy">
            <ShieldCheck className="h-3.5 w-3.5" />
            Owner CMS Portal
          </p>
          <h1 className="mt-3 font-editorial text-2xl sm:text-3xl font-semibold text-brand-ink">
            Administrator Sign In
          </h1>
          <p className="mt-1.5 text-xs text-neutral-600">
            Authorized store owners only. Public administrator registration is disabled.
          </p>
        </div>

        {user && !isAdmin && !authLoading && (
          <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900 space-y-3">
            <div className="flex items-start gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-700 shrink-0 mt-0.5" />
              <p>
                Signed in as <strong>{user.email}</strong>, which has a customer role and cannot access the Owner CMS.
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void signOut()}
              className="w-full"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out and Use Owner Account
            </Button>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-700 mb-1">
              Administrator Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="owner@customwatches.in"
              className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-brand-burgundy focus:outline-none"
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
                placeholder="Enter password"
                className="w-full rounded-lg border border-neutral-300 px-3.5 py-2.5 pr-10 text-sm focus:border-brand-burgundy focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {error}
            </p>
          )}

          <Button type="submit" variant="primary" size="lg" isLoading={isLoading} className="w-full">
            <Lock className="h-4 w-4" />
            Sign In to CMS
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-neutral-200 text-center">
          <Link
            to="/"
            className="text-xs font-medium text-neutral-500 hover:text-brand-burgundy"
          >
            &larr; Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
