/**
 * Cookieless visit counts (Umami), and the three steps worth counting.
 *
 * The tracker is a script tag in `index.html`, limited to the production
 * domain, so development and preview deploys count nothing. This module only
 * names events and cleans what is sent: no account id, email or document
 * content ever goes to analytics, and page addresses lose their ids and any
 * query parameter other than a campaign tag — so a PayPal return token or a
 * document id never leaves the browser. The privacy page says exactly this.
 */
export type AnalyticsEvent =
  | 'signed-up'
  | 'checkout-started'
  | 'purchased'
  // The tracker (#124): that it was used, never what for.
  | 'application-added'
  | 'application-moved'
  // Insights (#128): the view and its period, never a figure.
  | 'insights-30d'
  | 'insights-90d'
  | 'insights-all'
  // Get started (#170): finished, or closed with steps open. Never which steps.
  | 'get-started-completed'
  | 'get-started-closed';

interface Umami {
  track: (event: string) => void;
}

type Payload = { url?: string; referrer?: string } & Record<string, unknown>;

declare global {
  interface Window {
    umami?: Umami;
    umamiBeforeSend?: (type: string, payload: Payload) => Payload;
  }
}

/** Count one step. A tracker that is absent or failing changes nothing. */
export function track(event: AnalyticsEvent): void {
  try {
    window.umami?.track(event);
  } catch {
    /* Analytics never breaks the product. */
  }
}

/** Query parameters that describe a campaign, never a person or a document. */
const KEPT = /^(utm_[a-z]+|from)$/;

/** A path segment that identifies a document: long, and not a word. */
const ID = /^(?=.*\d)[A-Za-z0-9_-]{12,}$/;

/** An address with its ids replaced and only campaign parameters kept. */
export function cleanUrl(raw: string): string {
  try {
    const url = new URL(raw, 'https://app.invalid');
    const path = url.pathname
      .split('/')
      .map((segment) => (ID.test(segment) ? ':id' : segment))
      .join('/');
    const kept = new URLSearchParams();
    url.searchParams.forEach((value, key) => {
      if (KEPT.test(key)) kept.set(key, value);
    });
    const query = kept.toString();
    const cleaned = `${path}${query ? `?${query}` : ''}`;
    return raw.startsWith('/') ? cleaned : `${url.origin}${cleaned}`;
  } catch {
    return '';
  }
}

/** Installed before the tracker runs; it calls this on every event. */
export function installAnalyticsFilter(): void {
  window.umamiBeforeSend = (_type, payload) => ({
    ...payload,
    ...(payload.url !== undefined && { url: cleanUrl(payload.url) }),
    ...(payload.referrer !== undefined && {
      referrer: cleanUrl(payload.referrer),
    }),
  });
}
