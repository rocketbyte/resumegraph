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
 * The destination carries a catalog entry and nothing else: no visitor identity,
 * no amount, no tracking parameter. That is what makes a plan link safe to
 * share, and it is also all the app needs — it validates every parameter against
 * the catalog and prices the purchase itself.
 *
 * It SELECTS and does not buy. The app page opens with this card and tab chosen
 * and waits for the buyer to press the button; a link that redirects somebody to
 * a payment provider is not a thing this page should be able to do to them.
 */
/** The app's documents screen, which opens "start a new resume" from these. */
export const START_PATH = '/resumes';

/**
 * Where choosing a template sends a visitor: the documents screen with the
 * new-resume dialog open and the template carried through it, so a blank page
 * and an uploaded resume both start in the template that was chosen.
 */
export function templateUrl(
  appUrl: string,
  template: string,
  from?: string,
): string {
  const query = new URLSearchParams({ start: '1', template });
  if (from) query.set('from', from);
  return `${appUrl.replace(/\/+$/, '')}${START_PATH}?${query}`;
}

/** The app's checkout: the order summary and the payment, for one selection. */
export const CHECKOUT_PATH = '/checkout';

/**
 * Where a paid plan's button sends a visitor: straight to the checkout for that
 * plan and term, through sign-in when needed (the app keeps the address while
 * it asks). Checkout shows the amount and waits for the buyer's own press, so
 * the link still selects and never pays.
 */
export function checkoutUrl(
  appUrl: string,
  plan: string,
  term: string,
): string {
  const query = new URLSearchParams({ plan, term });
  return `${appUrl.replace(/\/+$/, '')}${CHECKOUT_PATH}?${query}`;
}

/**
 * Every link into the app, told which language the visitor was reading.
 *
 * Applied to the finished page, so no renderer and no hand-written href can
 * forget it: the app reads `?lang=`, starts in that language (sign-in page
 * included) and removes it from its address. Only links to `appUrl` change.
 * Hrefs arrive HTML-escaped, so `&amp;` is undone and redone around the edit.
 */
export function withAppLocale(
  html: string,
  appUrl: string,
  locale: string,
): string {
  const base = appUrl.replace(/\/+$/, '');
  return html.replace(/href="([^"]*)"/g, (whole, href: string) => {
    const raw = href.replace(/&amp;/g, '&');
    if (!raw.startsWith(base)) return whole;
    // `https://app.example` must not match `https://app.example.evil`.
    if (raw !== base && !/^[/?#]/.test(raw.slice(base.length))) return whole;
    const url = new URL(raw);
    url.searchParams.set('lang', locale);
    return `href="${url.toString().replace(/&/g, '&amp;')}"`;
  });
}

export function planUrl(appUrl: string, plan: string, term?: string): string {
  const query = new URLSearchParams({ plan });
  if (term) query.set('term', term);
  return `${appUrl.replace(/\/+$/, '')}${PLANS_PATH}?${query}`;
}

/**
 * Where the on-demand card sends a visitor: the page, with the slider at a
 * quantity. The static page cannot compute a total, so it opens the calculator
 * rather than pretending to be one.
 */
export function creditsUrl(appUrl: string, quantity: number): string {
  return `${appUrl.replace(/\/+$/, '')}${PLANS_PATH}?credits=${encodeURIComponent(
    String(quantity),
  )}`;
}

/**
 * Where the subscribe band posts, from the environment.
 *
 * There is no default, and that is the point. A form whose action is a guess
 * posts a visitor's email address into nothing and tells them it worked — worse
 * than no form at all, on a page whose argument is that it does not fabricate
 * things. Unset means the band is not rendered.
 *
 * The host must also be named in `form-action` in `firebase.json`, because the
 * CSP is static and cannot read this. Changing provider is therefore TWO edits,
 * and the test that pairs them says so when only one is made.
 */
export function resolveSubscribeUrl(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  if (!/^https:\/\//.test(trimmed)) {
    throw new Error(
      `MARKETING_SUBSCRIBE_URL must be an https URL, got: ${trimmed}`,
    );
  }
  return trimmed;
}
