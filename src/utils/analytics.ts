declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export type SignUpMethod = 'email' | 'google';

/**
 * Fires the GA4 event linked to the "SongCodex Sign-up" Google Ads conversion
 * (`ads_conversion_signup`) plus GA4's standard `sign_up` event.
 */
export function trackSignUpConversion(method: SignUpMethod): void {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    window.gtag('event', 'ads_conversion_signup', { method });
    window.gtag('event', 'sign_up', { method });
  } catch {
    // Analytics must never interrupt authentication flows
  }
}
