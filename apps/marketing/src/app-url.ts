/** Where every call to action sends a visitor. The app owns sign-in; this page never does. */
export const DEFAULT_APP_URL = 'https://app.resumegraph.io';

/**
 * Resolves the app URL from the environment.
 *
 * `??` is wrong here and shipped a page of dead links: an unset GitHub Actions
 * variable arrives as an **empty string**, not `undefined`, so `process.env[x] ??
 * default` yields `''` and every CTA renders as `href=""`. Blank and
 * whitespace-only values fall back.
 */
export function resolveAppUrl(value: string | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : DEFAULT_APP_URL;
}
