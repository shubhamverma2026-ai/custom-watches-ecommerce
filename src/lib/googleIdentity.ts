export interface GoogleCredentialResponse {
  credential: string;
  select_by?: string;
}

export interface GoogleIdConfiguration {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
  nonce?: string;
  auto_select?: boolean;
  itp_support?: boolean;
  use_fedcm_for_prompt?: boolean;
  context?: 'signin' | 'signup' | 'use';
}

export interface GoogleButtonOptions {
  type?: 'standard' | 'icon';
  theme?: 'outline' | 'filled_blue' | 'filled_black';
  size?: 'large' | 'medium' | 'small';
  text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
  shape?: 'rectangular' | 'pill' | 'circle' | 'square';
  logo_alignment?: 'left' | 'center';
  width?: number;
}

export interface GoogleAccountsIdApi {
  initialize: (config: GoogleIdConfiguration) => void;
  renderButton: (parent: HTMLElement, options: GoogleButtonOptions) => void;
  prompt: () => void;
  cancel: () => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
      };
    };
  }
}

const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';

/**
 * Generates a raw nonce (to send to Supabase `signInWithIdToken`) and its
 * SHA-256 hex digest (to send to Google Identity Services `initialize`).
 */
export async function generateGoogleNonce(): Promise<{
  nonce: string;
  hashedNonce: string;
}> {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const nonce = btoa(String.fromCharCode(...bytes));
  const encodedNonce = new TextEncoder().encode(nonce);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encodedNonce);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashedNonce = hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  return { nonce, hashedNonce };
}

/**
 * Ensures the Google Identity Services script is loaded and returns `google.accounts.id`.
 */
export function loadGoogleIdentityApi(timeoutMs = 8000): Promise<GoogleAccountsIdApi> {
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  return new Promise((resolve, reject) => {
    let settled = false;
    const deadline = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Google Sign-In script timed out.'));
    }, timeoutMs);

    const checkReady = () => {
      if (window.google?.accounts?.id) {
        if (!settled) {
          settled = true;
          window.clearTimeout(deadline);
          resolve(window.google.accounts.id);
        }
        return true;
      }
      return false;
    };

    let script = document.querySelector<HTMLScriptElement>(
      `script[src="${GSI_SCRIPT_SRC}"]`,
    );
    if (!script) {
      script = document.createElement('script');
      script.src = GSI_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    const onLoad = () => {
      if (checkReady()) return;
      // Poll briefly in case global attaches right after onload
      const poll = window.setInterval(() => {
        if (checkReady() || settled) {
          window.clearInterval(poll);
        }
      }, 50);
    };

    const onError = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(deadline);
      reject(new Error('Unable to load Google Sign-In script.'));
    };

    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });

    // Also poll in case script had already finished loading before listener attached
    const interval = window.setInterval(() => {
      if (checkReady() || settled) {
        window.clearInterval(interval);
      }
    }, 100);
  });
}
