import {
  getToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import { getAuthClient } from './auth.js';

let instance: AppCheck | null | undefined;

/**
 * Whether this build uses App Check (and so reCAPTCHA): a site key AND the
 * Firebase app id are set. Without the app id every token exchange fails
 * (`apps/undefined:exchangeRecaptchaEnterpriseToken`, 400), so a build missing
 * it does not start App Check at all rather than send requests that cannot work.
 */
export function appCheckEnabled(): boolean {
  return Boolean(
    import.meta.env.VITE_APP_CHECK_SITE_KEY &&
    import.meta.env.VITE_FIREBASE_APP_ID,
  );
}

/** App Check, when a site key is configured; null otherwise (and in dev and tests). */
function appCheck(): AppCheck | null {
  if (instance !== undefined) return instance;
  const siteKey = import.meta.env.VITE_APP_CHECK_SITE_KEY;
  instance = appCheckEnabled()
    ? initializeAppCheck(getAuthClient().app, {
        provider: new ReCaptchaEnterpriseProvider(siteKey),
        /*
         * No background refresh. Each token costs one reCAPTCHA assessment, and
         * the free tier is 10,000 a month; refreshing on a timer spends them on
         * tabs nobody is using. A token is fetched when an API call needs one,
         * and reused for its lifetime (the TTL set in the Firebase console).
         */
        isTokenAutoRefreshEnabled: false,
      })
    : null;
  return instance;
}

/**
 * The header proving a request came from this app (`production-capacity`,
 * #98), or nothing. A token that cannot be had is sent as no token: the API
 * decides what that means (`CVGS_APP_CHECK`), and while it only monitors, the
 * request must still go through.
 */
export async function appCheckHeader(): Promise<Record<string, string>> {
  const ac = appCheck();
  if (!ac) return {};
  try {
    const { token } = await getToken(ac, false);
    return { 'X-Firebase-AppCheck': token };
  } catch {
    return {};
  }
}
