import { useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { generateGoogleNonce, loadGoogleIdentityApi } from '../../lib/googleIdentity';

interface GoogleSignInButtonProps {
  redirectPath?: string;
  label?: string;
}

const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();

/**
 * Renders Google's direct Identity Services button (`signInWithIdToken`) so customers
 * authenticate directly inside the storefront without leaving to a Supabase OAuth URL.
 */
export function GoogleSignInButton({ label = 'Continue with Google' }: GoogleSignInButtonProps) {
  const { signInWithGoogleIdToken } = useAuth();
  const { showToast } = useToast();

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLDivElement | null>(null);
  const nonceRef = useRef<string>('');
  const signInRef = useRef(signInWithGoogleIdToken);
  const toastRef = useRef(showToast);

  const [isSdkReady, setIsSdkReady] = useState(false);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [sdkError, setSdkError] = useState<string | null>(null);
  const [retrySeed, setRetrySeed] = useState(0);

  useEffect(() => {
    signInRef.current = signInWithGoogleIdToken;
  }, [signInWithGoogleIdToken]);

  useEffect(() => {
    toastRef.current = showToast;
  }, [showToast]);

  useEffect(() => {
    if (!googleClientId) {
      setSdkError('Google Client ID is not configured.');
      return;
    }

    let cancelled = false;
    setIsSdkReady(false);
    setSdkError(null);

    async function initGoogleButton() {
      try {
        const [{ nonce, hashedNonce }, gsi] = await Promise.all([
          generateGoogleNonce(),
          loadGoogleIdentityApi(),
        ]);

        if (cancelled) return;
        nonceRef.current = nonce;

        gsi.initialize({
          client_id: googleClientId!,
          nonce: hashedNonce,
          use_fedcm_for_prompt: true,
          itp_support: true,
          context: 'signin',
          callback: async (response) => {
            if (!response.credential) {
              toastRef.current('Google sign-in did not return a credential.', 'error');
              return;
            }
            setIsAuthenticating(true);
            const res = await signInRef.current(response.credential, nonceRef.current);
            setIsAuthenticating(false);
            if (res.error) {
              toastRef.current(res.error, 'error');
            } else {
              toastRef.current('Signed in with Google!', 'success');
            }
          },
        });

        const container = buttonRef.current;
        if (!container) return;

        const availableWidth = wrapperRef.current?.clientWidth || 360;
        const clampedWidth = Math.min(Math.max(Math.floor(availableWidth), 240), 400);

        container.innerHTML = '';
        gsi.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: label.toLowerCase().includes('checkout') ? 'continue_with' : 'continue_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: clampedWidth,
        });

        if (!cancelled) {
          setIsSdkReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          setSdkError(
            err instanceof Error ? err.message : 'Unable to load Google Sign-In.',
          );
        }
      }
    }

    void initGoogleButton();

    return () => {
      cancelled = true;
      try {
        window.google?.accounts?.id?.cancel();
      } catch {
        // Ignore cleanup errors if script hasn't finished attaching
      }
    };
  }, [label, retrySeed]);

  if (sdkError) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-center space-y-2">
        <p className="text-xs text-amber-800">{sdkError}</p>
        <button
          type="button"
          onClick={() => setRetrySeed((prev) => prev + 1)}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-burgundy hover:underline"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry Google Sign-In
        </button>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="w-full space-y-2">
      <div className="relative flex min-h-[44px] w-full items-center justify-center">
        <div
          ref={buttonRef}
          className={`flex justify-center transition-opacity ${
            isAuthenticating || !isSdkReady ? 'opacity-40 pointer-events-none' : 'opacity-100'
          }`}
        />

        {(!isSdkReady || isAuthenticating) && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white/90 text-xs font-medium text-neutral-600">
            <Loader2 className="h-4 w-4 animate-spin text-brand-burgundy" />
            <span>{isAuthenticating ? 'Signing in with Google...' : label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
