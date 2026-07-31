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

/** The app's plan-selection address, where a checkout can actually be started. */
export const PLANS_PATH = '/plans';

/**
 * Where a pricing card's call to action sends a visitor.
 *
 * The page cannot start a checkout — it holds no session and does not know who
 * the visitor is — but it can stop throwing away the decision they just made.
 * Before this, every CTA pointed at the app root, so someone who had read the
 * table and picked Pro signed in and landed on a document list with nothing
 * remembered.
 *
 * The destination carries a catalog id and nothing else: no visitor identity, no
 * amount, no tracking parameter. That is what makes a plan link safe to share,
 * and it is also all the app needs — it validates the id against the catalog and
 * prices the plan itself.
 */
export function entryUrl(
  appUrl: string,
  kind: 'plan' | 'pack',
  id: string,
): string {
  const base = appUrl.replace(/\/+$/, '');
  return `${base}${PLANS_PATH}?${kind}=${encodeURIComponent(id)}`;
}
