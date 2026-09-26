import {
  getToken,
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from 'firebase/app-check';
import { getAuthClient } from './auth.js';

let instance: AppCheck | null | undefined;

/** App Check, when a site key is configured; null otherwise (and in dev and tests). */
function appCheck(): AppCheck | null {
  if (instance !== undefined) return instance;
  const siteKey = import.meta.env.VITE_APP_CHECK_SITE_KEY;
  instance = siteKey
    ? initializeAppCheck(getAuthClient().app, {
        provider: new ReCaptchaEnterpriseProvider(siteKey),
        isTokenAutoRefreshEnabled: true,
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
