import type {
  BillingTerm,
  PlanDetails,
  PlanId,
  PlanTerm,
  TermSaving,
} from '@resumegraph/core';
import { checkoutUrl, creditsUrl, planUrl, templateUrl } from './app-url.js';
import {
  EN,
  LANG_LABEL,
  LOCALES,
  LANG_NAME,
  PAGE_PATHS,
  type Locale,
  type PageKey,
  type SiteCopy,
} from './locale.js';
import { esc } from './html.js';
import { shotPath, templateImagePath, TEMPLATE_IMAGE_SIZE } from './shots.js';
import { renderTemplatePaper } from './gallery/papers.js';

export { renderTemplatePaper };
import {
  HERO_DEMO_SCORE,
  HERO_RESUME_SCORE,
  HERO_DEMO_TEMPLATE,
  PRODUCT_NAME,
  SITE_URL,
  SOCIAL_LINKS,
  type FaqFigures,
  type SafetyLimits,
} from './content.js';
import {
  ARTICLE_COPY,
  ARTICLES,
  BLOG_COPY,
  RULE_ES,
  type Article,
  type ArticleKey,
} from './blog.js';

/**
 * Every section of the page that is derived from data rather than typed into the
 * HTML: pricing from the plan catalog, the FAQ from one array, and the
 * structured data from both.
 *
 * These run in `vite.config.mts` at **build time** and their output is baked
 * into `index.html`, so a crawler, a link preview, and a visitor whose scripts
 * never run all see the same content. Nothing here executes in the browser.
 */

/**
 * What these renderers need from `@resumegraph/core`, passed in rather than imported.
 *
 * Nx loads `vite.config.mts` while computing the project graph — before any
 * project is built — and a static import of `@resumegraph/core` there resolves to the
 * package's `dist` entry, which does not exist on a clean checkout. Taking the
 * catalog as an argument keeps the package out of the config's load-time graph.
 */
export interface PricingCatalog {
  PLANS: Record<PlanId, PlanDetails>;
  /** Stated beside every "unlimited", and what the API enforces. */
  DAILY_SAFETY_LIMITS: SafetyLimits;
  /** What a plan includes with no monthly limit; empty when it limits all. */
  unlimitedWork: (plan: PlanId) => readonly string[];
  /** The price of a credit by quantity band, plus the minimum a purchase may name. */
  CREDITS: {
    name: string;
    bands: readonly { from: number; unit_price_cents: number }[];
    currency: string;
    min_quantity: number;
    grants: string;
    includes: readonly string[];
  };
  formatPrice: (cents: number, currency?: string) => string;
  /**
   * Cheapest first, and which plan to emphasize — both decided by the catalog
   * (#26). This page used to iterate declaration order and hardcode `pro` as the
   * featured card, so a pricing change could reorder the grid without anyone
   * touching it, and the in-app picker could emphasize a different plan than the
   * page that sold it.
   *
   * `offeredPlans` and not `orderedPlans`: a retired plan is still enforced for
   * the people who hold it, and must never be advertised to somebody who could
   * then try to buy it.
   */
  offeredPlans: () => { id: PlanId; details: PlanDetails }[];
  orderedTerms: (plan: PlanId) => { term: BillingTerm; details: PlanTerm }[];
  defaultTerm: (plan: PlanId) => BillingTerm | undefined;
  /** Derived, never typed — see `design.md` E2. */
  termSaving: (plan: PlanId, term: BillingTerm) => TermSaving | null;
}

/**
 * Escapes text destined for HTML. This content is repo-authored, but it is being
 * rendered into markup — trusting provenance a future contributor may not
 * preserve is how an injection gets in.
 */
export { esc };

/* ---------------------------------------------------------------- pricing -- */

/**
 * A leading quantity, brought forward out of the muted prose around it.
 *
 * Every plan lists nearly the same sentences, so the difference between them is
 * a number — and in uniform text that number was the least visible thing on the
 * card. Applied at RENDER, never in the catalog: `plans.spec.ts` asserts the
 * advertised line equals the enforced cap exactly, and markup inside the string
 * would break the equality that keeps the card and the meter honest.
 *
 * Escaped first, then wrapped, so the emphasis cannot be a way to smuggle
 * markup in through catalog copy.
 */
function emphasiseFigure(item: string): string {
  const safe = esc(item);
  const match = /^(\d[\d,]*)\s+(.+)$/.exec(safe);
  const inner = match
    ? `<strong class="plan__figure">${match[1]}</strong> ${match[2]}`
    : safe;
  /*
   * ONE element, always — the `<li>` is a two-column grid (tick, text), and a
   * bare text run beside the `<strong>` becomes an ANONYMOUS grid item. That
   * made three items where the template has two columns, so the sentence
   * overflowed into the next row under the tick and wrapped at 1.35rem: one
   * word per line, down the whole card.
   *
   * Wrapped in both branches rather than only the emphasised one, so the two
   * cases cannot drift into different box models.
   */
  return `<span>${inner}</span>`;
}

/**
 * A long plan list on a phone: the first four lines show, and a toggle opens
 * the rest. A list with only a line or two more is shown whole: a toggle would
 * save no space, and would hide part of what Pro calls unlimited. CSS only (a checkbox and its label), so the page keeps its one
 * script; every line stays in the markup for readers and search.
 */
const SHORT_LIST = 4;
function longList(
  id: string,
  count: number,
  copy: SiteCopy,
  part: 'start' | 'end',
): string {
  if (count <= SHORT_LIST + 2) return '';
  const key = `plan-more-${id}`;
  return part === 'start'
    ? `<input class="plan__more-input" type="checkbox" id="${esc(key)}" />
          `
    : `<label class="plan__more" for="${esc(key)}">${esc(copy.ui.allFeatures(count))}</label>
          `;
}

/** A catalog sentence in the page's language; the catalog's own if none. */
function planLine(copy: SiteCopy, line: string): string {
  return copy.planText?.line(line) ?? line;
}

function includes(items: readonly string[]): string {
  return items
    .map(
      (item) => `<li>
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>
              ${emphasiseFigure(item)}
            </li>`,
    )
    .join('\n            ');
}

/**
 * A paid card lists only what it adds, under one line naming what it inherits.
 *
 * Every plan repeats most of the cheapest plan's inclusions — the coach, the
 * unlimited edits, the templates, the plain-text copy — because the CATALOG
 * describes each plan absolutely, which is right: it is read by the meter, by
 * the in-app picker, and by anyone auditing what a plan actually grants. A card
 * that reprints all of it makes the reader compare seven near-identical
 * sentences to find the two that differ, and the two that differ are the whole
 * reason the card exists.
 *
 * So the DEDUPE is presentation, computed here and stored nowhere. The catalog
 * is untouched and the in-app picker is unaffected.
 *
 * The allowance line is retained even if it were to match the baseline's. It
 * cannot today — the figures differ — but that is a property of current data,
 * not a rule, and the one line a pricing card may never drop is the number the
 * meter enforces.
 */
function addedTo(
  baseline: readonly string[],
  plan: PlanDetails,
): readonly string[] {
  return plan.includes.filter(
    (line) => !baseline.includes(line) || line.startsWith(`${plan.limit} `),
  );
}

/* Tab labels come from the locale — see `SiteCopy.ui.termTabs`. */

/**
 * One term's figures, as a panel the term tabs reveal.
 *
 * Every term's panel is rendered into the page; CSS shows the one whose radio
 * is checked. That is what lets a statically built page carry a real control:
 * nothing is computed at click time because nothing needs to be — all three
 * answers are already here.
 */
function termPanel(
  id: PlanId,
  plan: PlanDetails,
  catalog: PricingCatalog,
  entry: { term: BillingTerm; details: PlanTerm },
  appUrl: string,
  copy: SiteCopy,
): string {
  const { formatPrice } = catalog;
  const { term, details } = entry;
  const saving = catalog.termSaving(id, term);
  const every =
    details.months === 1 ? copy.ui.month : copy.ui.months(details.months);

  /*
   * The monthly panel states why it shows no saving rather than leaving a gap.
   * It is also the honest framing: monthly is the baseline the other terms are
   * measured against, which is exactly how `termSaving` computes them.
   */
  const savingLine = saving
    ? `<p class="plan__saving">${esc(copy.ui.saving(formatPrice(saving.saved_cents, plan.currency), saving.saved_percent.toFixed(0)))}</p>`
    : `<p class="plan__saving plan__saving--base">${esc(copy.ui.savingBase)}</p>`;

  return `<div class="plan__panel" data-panel="${esc(term)}">
            <p class="plan__price">
              <span class="plan__amount">${esc(formatPrice(details.per_month_cents, plan.currency))}</span>
              <span class="plan__cadence">${esc(copy.ui.perMonth)}</span>
            </p>
            <p class="plan__billed">${esc(copy.ui.billedEvery(formatPrice(details.billed_cents, plan.currency), every))}</p>
            ${savingLine}
          </div>`;
}

/**
 * One plan card.
 *
 * A plan sold by several terms carries them as **tabs the visitor can actually
 * use** — built from radio inputs and revealed by CSS, so the control works on a
 * page that runs no script. Each term states its per-month rate together with
 * the amount actually billed, because quoting a per-month figure for a charge
 * that is not monthly is the deception both surfaces exist to avoid.
 *
 * Each term also carries its own call to action, addressing that term, so the
 * choice made here survives the trip into the application.
 */
function planCard(
  id: PlanId,
  plan: PlanDetails,
  catalog: PricingCatalog,
  appUrl: string,
  defaultTerm: BillingTerm | undefined,
  terms: { term: BillingTerm; details: PlanTerm }[],
  /** The cheapest offered plan, or `undefined` when this IS it. */
  baseline: { name: string; includes: readonly string[] } | undefined,
  copy: SiteCopy,
): string {
  const { formatPrice } = catalog;
  const featured = plan.featured;
  const btn = `btn ${featured ? 'btn--primary' : 'btn--secondary'} btn--block`;
  const lines = (
    baseline ? addedTo(baseline.includes, plan) : plan.includes
  ).map((line) => planLine(copy, line));
  const tagline = copy.planText?.taglines[id] ?? plan.tagline;
  const rollup = baseline
    ? `<li class="plan__rollup">${esc(copy.ui.everythingIn(baseline.name))}</li>
            `
    : '';

  /* Outside the list, so no toggle ever hides what "unlimited" means. */
  const note = catalog.unlimitedWork(id).length
    ? `<p class="plan__note">${esc(copy.ui.unlimitedNote(catalog.DAILY_SAFETY_LIMITS))}</p>
          `
    : '';

  /* A plan sold at one flat price has no term to choose. */
  if (!terms.length) {
    return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(id)}">
          ${featured ? `<span class="plan__flag">${esc(copy.ui.recommended)}</span>` : ''}
          <div class="plan__head">
            <h3 class="plan__name">${esc(plan.name)}</h3>
            <p class="plan__tagline">${esc(tagline)}</p>
          </div>
          <div class="plan__panel plan__panel--flat">
            <p class="plan__price">
              <span class="plan__amount">${esc(formatPrice(plan.price_cents, plan.currency))}</span>
              <span class="plan__cadence">${esc(plan.cadence === 'month' ? copy.ui.perMonth : `/ ${plan.cadence}`)}</span>
            </p>
          </div>
          ${longList(id, lines.length, copy, 'start')}<ul class="plan__includes">
            ${rollup}${includes(lines)}
          </ul>
          ${longList(id, lines.length, copy, 'end')}${note}<a class="${btn}" href="${esc(planUrl(appUrl, id))}"
            >${esc(copy.ui.startOn(plan.name))}</a
          >
        </article>`;
  }

  /*
   * A fieldset of radios, not ARIA tabs. ARIA tabs promise a script that
   * manages panels and focus; there is none here. A radio group is what this
   * actually is — native grouping, native arrow-key navigation, and it works
   * with scripting disabled.
   */
  const tabs = terms
    .map(
      ({ term }) => `<label class="plan__term" data-term="${esc(term)}">
              <input
                class="plan__term-input"
                type="radio"
                name="term-${esc(id)}"
                value="${esc(term)}"${term === defaultTerm ? ' checked' : ''}
              />
              <span>${esc(copy.ui.termTabs[term] ?? term)}</span>
            </label>`,
    )
    .join('\n            ');

  const panels = terms
    .map((entry) => termPanel(id, plan, catalog, entry, appUrl, copy))
    .join('\n          ');

  /* One call to action per term, each going to the checkout for that term. */
  const ctas = terms
    .map(
      ({ term }) => `<div class="plan__cta" data-panel="${esc(term)}">
            <a class="${btn}" href="${esc(checkoutUrl(appUrl, id, term))}"
              >${esc(copy.ui.startOn(plan.name))}</a
            >
          </div>`,
    )
    .join('\n          ');

  return `<article class="plan${featured ? ' plan--featured' : ''}" data-plan="${esc(id)}">
          ${featured ? `<span class="plan__flag">${esc(copy.ui.recommended)}</span>` : ''}
          <div class="plan__head">
            <h3 class="plan__name">${esc(plan.name)}</h3>
            <p class="plan__tagline">${esc(tagline)}</p>
          </div>
          <fieldset class="plan__terms">
            <legend class="sr-only">${esc(copy.ui.billingPeriodFor(plan.name))}</legend>
            ${tabs}
          </fieldset>
          ${panels}
          ${longList(id, lines.length, copy, 'start')}<ul class="plan__includes">
            ${rollup}${includes(lines)}
          </ul>
          ${longList(id, lines.length, copy, 'end')}${note}${ctas}
        </article>`;
}

/**
 * Buying resumes outright, rendered beside the subscriptions but distinct.
 *
 * Deliberately NOT a calculator. This page is built to static HTML and runs no
 * script, so a slider here would move without a total following it — a control
 * that looks live and is not is worse than a sentence. It states the unit price,
 * what a credit grants, and the minimum, then links to the page that can
 * actually compute.
 */
function creditsCard(
  catalog: PricingCatalog,
  ctaHref: string,
  copy: SiteCopy,
): string {
  const { CREDITS, formatPrice } = catalog;
  const [first, ...cheaper] = CREDITS.bands;
  const volume = cheaper
    .map((b) =>
      copy.ui.volumeTier(
        formatPrice(b.unit_price_cents, CREDITS.currency),
        b.from,
      ),
    )
    .join(', ');
  return `<article class="plan plan--oneoff" data-credits="unit">
          <span class="plan__flag plan__flag--oneoff">${esc(copy.ui.noSubscription)}</span>
          <h3 class="plan__name">${esc(copy.planText?.creditsName ?? CREDITS.name)}</h3>
          <p class="plan__price">
            <span class="plan__amount">${esc(formatPrice(first!.unit_price_cents, CREDITS.currency))}</span>
            <span class="plan__cadence">${esc(copy.ui.perResume)}</span>
          </p>
          <p class="plan__billed">${esc(copy.ui.creditsBilled(CREDITS.min_quantity))}</p>
          ${volume ? `<p class="plan__billed" data-credits="volume">${esc(copy.ui.creditsVolume(volume))}</p>` : ''}
          <ul class="plan__includes">
            ${includes(CREDITS.includes.map((line) => planLine(copy, line)))}
          </ul>
          <a class="btn btn--secondary btn--block" href="${esc(ctaHref)}"
            >${esc(copy.ui.creditsCta)}</a
          >
        </article>`;
}

/**
 * The pricing grid. Generated so the page can never advertise a price or an
 * allowance the product does not honor — the same discipline the in-app plans
 * page follows.
 *
 * The call to action leads INTO the app rather than starting a checkout: this
 * page holds no session, so it does not know who the visitor is and has no
 * account to attach a purchase to. What it CAN do is name the entry the visitor
 * chose, so the app page opens with it selected instead of asking again.
 *
 * Order, emphasis, and which plans may be shown at all come from the catalog, so
 * this renderer has no opinion about which plan matters and cannot advertise one
 * that has been retired from sale.
 */
export function renderPricing(
  catalog: PricingCatalog,
  appUrl: string,
  copy: SiteCopy = EN,
): string {
  const offered = catalog.offeredPlans();
  /*
   * The cheapest offered plan is the baseline every other card is written
   * against. Taken from `offeredPlans` — which the catalog orders price-ascending
   * — rather than named, so adding a tier between them needs no edit here.
   */
  const base = offered[0];
  const cards = offered
    .map(({ id, details }, i) =>
      planCard(
        id,
        details,
        catalog,
        appUrl,
        catalog.defaultTerm(id),
        catalog.orderedTerms(id),
        i === 0 || !base
          ? undefined
          : { name: base.details.name, includes: base.details.includes },
        copy,
      ),
    )
    .join('\n        ');
  return `<div class="plans">
        ${cards}
        ${creditsCard(catalog, creditsUrl(appUrl, catalog.CREDITS.min_quantity), copy)}
      </div>`;
}

/* -------------------------------------------------------------------- faq -- */

/** The figures the FAQ quotes, as the catalog states them. */
function faqFigures(catalog: PricingCatalog): FaqFigures {
  return {
    freeLimit: catalog.PLANS.free.limit,
    proLimit: catalog.PLANS.pro.limit,
    safety: catalog.DAILY_SAFETY_LIMITS,
  };
}

/**
 * The FAQ as native `<details>` — open-able with no script, and crawlable.
 *
 * Takes the catalog for the same reason the pricing renderers do: the copy
 * quotes allowances and safety limits, and those numbers have to come from the
 * catalog rather than from a static import this module cannot afford (see
 * `PricingCatalog` above, and `faqEntries` in `content.ts`).
 */
export function renderFaq(
  catalog: PricingCatalog,
  copy: SiteCopy = EN,
): string {
  return copy
    .faqEntries(faqFigures(catalog))
    .map(
      ({ q, a }) => `<details class="faq__item" name="faq">
          <summary>
            <span>${esc(q)}</span>
            <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 4v12M4 10h12" /></svg>
          </summary>
          <p>${esc(a)}</p>
        </details>`,
    )
    .join('\n        ');
}

/**
 * The hero's reassurance line, from the plan catalog.
 *
 * Generated rather than typed, and the reason is a bug this replaces: the page
 * read "Free for 3 a month" while `PLANS.free.limit` was 1 and the FAQ below it
 * said "one". The only copy on the page that was not rendered from the catalog
 * was the only copy that was wrong.
 */
export function renderHeroTrust(copy: SiteCopy = EN): string {
  return copy.ui.heroTrust
    .split(' · ')
    .map((fact) => `<li>${esc(fact)}</li>`)
    .join('');
}

const GIFT =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="8" width="17" height="4.5" rx="1" /><path d="M5 12.5V20h14v-7.5M12 8v12M12 8S10.5 4 8.25 4a2 2 0 0 0 0 4M12 8s1.5-4 3.75-4a2 2 0 0 1 0 4" /></svg>';

/**
 * The line under the hero's call to action: the free allowance, rendered from
 * the catalog so a change to `PLANS.free.limit` cannot leave it stale.
 */
export function renderHeroProof(
  catalog: Pick<PricingCatalog, 'PLANS'>,
  copy: SiteCopy = EN,
): string {
  const { limit } = catalog.PLANS.free;
  const figure = esc(copy.ui.heroProofFigure(limit));
  const line = esc(copy.ui.heroProof(limit)).replace(
    figure,
    `<strong>${figure}</strong>`,
  );
  return `<p class="hero__proof">${GIFT}<span>${line}</span></p>`;
}

/**
 * The recorded walkthrough is hidden for now. Turning this on brings back the
 * section under the story and its `VideoObject`, which must only describe a
 * video the page really shows.
 */
const SHOW_WALKTHROUGH = false as boolean;

/* ------------------------------------------------------------- menu ------ */

const CHEVRON =
  '<svg class="menu__chevron" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>';

const MENU_ICONS: Record<string, string> = {
  resume:
    '<rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 8h6M9 12h6M9 16h3" />',
  board: '<path d="m4 7 5 5-5 5M11 7l5 5-5 5M18 7l3 5-3 5" />',
  calendar:
    '<rect x="4" y="5" width="16" height="16" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" />',
  reminders: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4" />',
  letter:
    '<rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" />',
  assessments:
    '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 12l2 2 4-4" />',
  examples:
    '<rect x="3" y="4" width="8" height="16" rx="2" /><rect x="13" y="4" width="8" height="16" rx="2" />',
  guide:
    '<path d="M12 6c-2-2-5-2-8-2v15c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v15" />',
  blog: '<path d="M5 19 16 8l3 3L8 22H5zM14 6l2-2 4 4-2 2" />',
  ats: '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6zM9 12l2 2 4-4" />',
  work: '<rect x="3" y="8" width="18" height="12" rx="3" /><path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18" />',
  affiliates:
    '<circle cx="9" cy="8" r="4" /><path d="M2 21c0-4 3-6 7-6s7 2 7 6M17 5a4 4 0 0 1 0 6M19 15c2 1 3 3 3 6" />',
};

function renderMenuItems(group: SiteCopy['menu']['groups'][number]): string {
  return group.items
    .map(
      (item) => `<li><a class="menu__item" href="${esc(item.href)}">
        <span class="menu__icon menu__icon--${esc(item.icon)}"><svg viewBox="0 0 24 24" aria-hidden="true">${MENU_ICONS[item.icon] ?? ''}</svg></span>
        <span class="menu__text"><strong>${esc(item.text)}</strong><span>${esc(item.body)}</span></span>
      </a></li>`,
    )
    .join('');
}

/**
 * The masthead's menus, the same on every page. Native popovers: a click opens
 * one and closes the other, and Escape or a click outside closes it, with no
 * script. Below the width where the row fits, one button opens everything. A
 * home link carries a query so it reloads the page and the open menu goes with it.
 */
export function renderNav(copy: SiteCopy = EN): string {
  const { menu } = copy;
  const buttons = menu.groups
    .map(
      (g) =>
        `<button class="menu__button" type="button" popovertarget="menu-${esc(g.id)}">${esc(g.title)}${CHEVRON}</button>`,
    )
    .join('');
  const panels = menu.groups
    .map(
      (g) => `<div class="menu__panel" id="menu-${esc(g.id)}" popover>
        <ul class="menu__grid">${renderMenuItems(g)}</ul>
      </div>`,
    )
    .join('');
  const everything = menu.groups
    .map(
      (g) =>
        `<p class="menu__heading">${esc(g.title)}</p><ul class="menu__grid">${renderMenuItems(g)}</ul>`,
    )
    .join('');
  return `<nav class="masthead__nav" aria-label="${esc(menu.label)}">
          ${buttons}
          <a href="${esc(menu.pricing.href)}">${esc(menu.pricing.text)}</a>
        </nav>
        ${panels}
        <button class="menu__toggle" type="button" popovertarget="menu-all" aria-label="${esc(menu.open)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
        <div class="menu__panel menu__panel--all" id="menu-all" popover>
          <button class="menu__close" type="button" popovertarget="menu-all" popovertargetaction="hide" aria-label="${esc(menu.close)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg></button>
          ${everything}
          <a class="menu__pricing" href="${esc(menu.pricing.href)}">${esc(menu.pricing.text)}</a>
        </div>`;
}

/* ------------------------------------------------------------ story ------ */

/** One screen of the product: a window frame, marked as sample data. */
function shot(
  name: string,
  alt: string,
  copy: SiteCopy,
  loading: 'eager' | 'lazy',
): string {
  const load =
    loading === 'eager'
      ? 'fetchpriority="high"'
      : 'loading="lazy" decoding="async"';
  return `<div class="window window--${name}">
    <img src="${shotPath(name, copy.lang)}" width="1600" height="1000" alt="${esc(alt)}" ${load} />
  </div>
  <figcaption class="window__note">${esc(copy.story.sample)}</figcaption>`;
}

/** The hero's tabs, in the order a search starts; the first opens selected. */
const HERO_TABS = [
  'resume',
  'board',
  'calendar',
  'reminders',
  'letter',
  'assessments',
] as const;

const TAB_ICONS: Record<(typeof HERO_TABS)[number], string> = {
  resume:
    '<rect x="5" y="3" width="14" height="18" rx="3" /><path d="M9 8h6M9 12h6M9 16h3" />',
  board: '<path d="m4 7 5 5-5 5M11 7l5 5-5 5M18 7l3 5-3 5" />',
  calendar:
    '<rect x="4" y="5" width="16" height="16" rx="3" /><path d="M4 10h16M9 3v4M15 3v4" />',
  reminders: '<path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4" />',
  letter:
    '<rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" />',
  assessments:
    '<path d="M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 12l2 2 4-4" />',
};

/** The chapters in tab order, however the story orders them. */
function heroTabs(copy: SiteCopy) {
  return HERO_TABS.flatMap((name) => {
    const chapter = copy.story.chapters.find((c) => c.shot === name);
    return chapter ? [{ name, chapter }] : [];
  });
}

/**
 * The tabs that choose the hero's screen. Radios revealed by the stylesheet, as
 * the pricing terms are, so they work with no script and from the keyboard. The
 * inputs sit beside the tabs and the panel because the stylesheet needs `~`.
 */
export function renderAreas(copy: SiteCopy = EN): string {
  const tabs = heroTabs(copy);
  const inputs = tabs
    .map(
      ({ name }, i) =>
        `<input class="tabs__input" type="radio" name="hero-tab" id="hero-tab-${name}"${i === 0 ? ' checked' : ''} />`,
    )
    .join('');
  const labels = tabs
    .map(
      ({
        name,
        chapter,
      }) => `<label class="tabs__tab tabs__tab--${name}" for="hero-tab-${name}">
        <svg viewBox="0 0 24 24" aria-hidden="true">${TAB_ICONS[name]}</svg>
        <span>${esc(chapter.tab)}</span>
      </label>`,
    )
    .join('');
  return `${inputs}<div class="tabs" role="group" aria-label="${esc(copy.story.tabs)}">${labels}</div>`;
}

/** One screen per tab, on the strong panel beside the promise. */
export function renderHeroShot(copy: SiteCopy = EN): string {
  const slides = heroTabs(copy)
    .map(({ name, chapter }) => {
      if (name === 'resume') return heroResumeSlide(copy, chapter.title);
      return `<figure class="hero-panel__slide hero-panel__slide--${name}">
      <figcaption>${esc(chapter.title)}</figcaption>
      <div class="window window--${name}">
        <img src="${shotPath(name, copy.lang)}" width="1600" height="1000" alt="${esc(chapter.alt)}" loading="lazy" />
      </div>
      <p class="hero-panel__chip">${esc(chapter.chip)}</p>
      <p class="window__note">${esc(copy.story.sample)}</p>
    </figure>`;
    })
    .join('');
  return `<div class="hero-panel">${slides}</div>`;
}

/*
 * The first screen is the product's result rather than a photo of it: a
 * tailored resume in the Contemporary template, drawn by the template itself
 * (`renderTemplatePaper`), with the posting it was made for, the match it
 * reached and what changed floating round it. Markup, so it is sharp at any
 * size and costs no image request on the page's first paint.
 */
function heroResumeSlide(copy: SiteCopy, title: string): string {
  const r = copy.heroResume;
  const { after } = HERO_RESUME_SCORE;
  /* The ring's arc: a circle of radius 15.9 has a circumference of ~100. */
  const ring = `<svg class="hero-cv__ring" viewBox="0 0 36 36" aria-hidden="true">
            <circle class="hero-cv__ring-track" cx="18" cy="18" r="15.9" />
            <circle class="hero-cv__ring-fill" cx="18" cy="18" r="15.9" pathLength="100" stroke-dasharray="${after} 100" />
          </svg>`;
  const changes = r.changes.items
    .map((item) => `<li>${CHECK} ${esc(item)}</li>`)
    .join('');
  return `<figure class="hero-panel__slide hero-panel__slide--resume">
      <figcaption>${esc(title)}</figcaption>
      <div class="hero-cv" role="img" aria-label="${esc(r.label)}">
        <div class="hero-cv__sheet">
          <p class="hero-cv__template">${esc(r.template)} · ${esc(copy.story.sample)}</p>
          <div class="tp tp--contemporary">
${renderTemplatePaper('contemporary', r.resume, copy.lang)}
          </div>
        </div>
        <div class="hero-cv__card hero-cv__card--job">
          <span class="hero-cv__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" /></svg></span>
          <span class="hero-cv__job">
            <span class="hero-cv__eyebrow">${esc(r.job.label)}</span>
            <strong>${esc(r.job.title)}</strong>
            <span class="hero-cv__meta">${esc(r.job.org)}</span>
          </span>
        </div>
        <div class="hero-cv__card hero-cv__card--score">
          <div class="hero-cv__dial">
            ${ring}
            <strong>${after}%</strong>
          </div>
          <p class="hero-cv__score">
            <span class="hero-cv__eyebrow">${esc(r.score.label)}</span>
            <span class="hero-cv__up">${esc(r.score.from)}</span>
          </p>
          <p class="hero-cv__met"><span>${esc(r.met.label)}</span><strong>${esc(r.met.value)}</strong></p>
        </div>
        <div class="hero-cv__card hero-cv__card--changes">
          <p class="hero-cv__eyebrow">${esc(r.changes.title)}</p>
          <ul>${changes}</ul>
        </div>
      </div>
    </figure>`;
}

/**
 * The product, one screen at a time: an ordered stack of chapters, each with its
 * text and its screen. `site.css` alternates their sides and slides them in.
 */
export function renderStory(copy: SiteCopy = EN): string {
  const { story } = copy;
  const cards = story.chapters
    .map(
      (
        c,
        i,
      ) => `<li class="story__card story__card--${i + 1}" id="${esc(c.id)}">
        <div class="story__copy">
          <p class="section__eyebrow">${esc(c.area)}</p>
          <h3>${esc(c.title)}</h3>
          <p>${esc(c.body)}</p>
          <ul class="story__points">${c.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        </div>
        <figure class="story__shot">${shot(c.shot, c.alt, copy, 'lazy')}</figure>
      </li>`,
    )
    .join('');
  return `<header class="section__head story__head">
      <p class="section__eyebrow">${esc(story.eyebrow)}</p>
      <h2 id="story-title">${esc(story.title)}</h2>
      <p class="lede">${esc(story.lede)}</p>
    </header>
    <ol class="story__stack">${cards}</ol>
    ${SHOW_WALKTHROUGH ? renderWalkthrough(copy) : ''}`;
}

/** What Free holds, from the numbers the meter enforces. */
export function renderPricingLede(
  catalog: Pick<PricingCatalog, 'PLANS'>,
  copy: SiteCopy = EN,
): string {
  const { limit, assessments } = catalog.PLANS.free;
  if (assessments === null) throw new Error('Free has an assessment limit');
  return esc(copy.story.freeLine(limit, assessments));
}

/* ---------------------------------------------------------- problem ------ */

/** Three beats, as plain type under a hairline — no card, no chip, no icon. */
export function renderProblem(copy: SiteCopy = EN): string {
  const pair = copy.heroDemo.rewrite.pairs[0];
  return copy.problem
    .map((item) => {
      /*
       * The demo's own before and after, so the claim is shown rather than
       * asserted. Its `<mark>`s are dropped: here it is prose, not a posting.
       */
      const example =
        item.example && pair
          ? `<p class="beat__eg"><s>${esc(pair.before)}</s><span>${esc(
              pair.after.replace(/<\/?mark>/g, ''),
            )}</span></p>`
          : '';
      const l = copy.problemLabels;
      const words = item.words
        ? `<div class="beat__eg beat__words"><div><small>${esc(l.yours)}</small><b class="beat__tag">${esc(item.words[0])}</b></div><div aria-hidden="true" class="beat__arrow">→</div><div><small>${esc(l.posting)}</small><b class="beat__tag beat__tag--match">${esc(item.words[1])}</b></div></div>`
        : '';
      const parse = item.parse
        ? `<div class="beat__eg beat__parse"><small>${esc(l.jumbled)}</small><code>${esc(item.parse.jumbled)}</code><small>${esc(l.clean)}</small><span>${esc(item.parse.clean)}</span></div>`
        : '';
      /* The article that goes deeper: the home page's links into the blog. */
      const guide = item.read
        ? `<a class="beat__more" href="${esc(articlePath(item.read, copy.lang))}">${esc(
            ARTICLE_COPY[copy.lang][item.read].title,
          )} →</a>`
        : '';
      return `<article class="beat">
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.body)}</p>
          ${words}${example}${parse}
          ${guide}
        </article>`;
    })
    .join('\n        ');
}

/**
 * The career profile band: its three points, beside a decorative profile that
 * shows roles gathered from different sources and the next application
 * starting from it. The mock is `aria-hidden`; the points carry the meaning.
 */
export function renderCareerProfile(copy: SiteCopy = EN): string {
  const c = copy.careerProfile;
  const roles = c.mock.roles
    .map(
      (r, i) => `<li${i === 0 ? ' class="cp__new"' : ''}>
                <span class="cp__role"><strong>${esc(r.role)}</strong> · ${esc(r.org)}</span>
                <span class="cp__src">${esc(r.source)}</span>
              </li>`,
    )
    .join('');
  const points = c.points
    .map(
      (p) => `<li>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.body)}</p>
            </li>`,
    )
    .join('');
  return `<figure class="cp" aria-hidden="true">
            <p class="cp__head"><span>${esc(c.mock.title)}</span><span class="cp__meta">${esc(c.mock.meta)}</span></p>
            <ul class="cp__roles">${roles}</ul>
            <p class="cp__next"><span>${esc(c.mock.next)}</span><strong>${esc(c.mock.start)} →</strong></p>
          </figure>
          <ul class="profile__points">${points}</ul>`;
}

/**
 * The job application tracker band: its points beside a decorative board — a
 * few applications across three stages, one with its next interview and the
 * meeting to join. The board is `aria-hidden`; the points carry the meaning.
 */
export function renderTracker(copy: SiteCopy = EN): string {
  const points = copy.tracker.points
    .map(
      (p) => `<li>
              <h3>${esc(p.title)}</h3>
              <p>${esc(p.body)}</p>
            </li>`,
    )
    .join('');
  return `${renderTrackerBoard(copy)}
          <ul class="profile__points">${points}</ul>`;
}

/**
 * The decorative board on its own — the home page band and the tracker page
 * draw the same one, so the product looks the same wherever it is described.
 */
export function renderTrackerBoard(copy: SiteCopy = EN): string {
  const t = copy.tracker;
  const columns = t.mock.columns
    .map((col) => {
      const cards = col.cards
        .map(
          (card) => `<li class="tk__card">
                  <strong>${esc(card.role)}</strong>
                  <span>${esc(card.org)}</span>${
                    card.next
                      ? `
                  <span class="tk__next"><span>${esc(card.next)}</span>${
                    card.join ? `<b>${esc(card.join)}</b>` : ''
                  }</span>`
                      : ''
                  }
                </li>`,
        )
        .join('');
      return `<li class="tk__col">
              <p class="tk__stage">${esc(col.stage)} <span>${col.cards.length}</span></p>
              <ul>${cards}</ul>
            </li>`;
    })
    .join('');
  return `<figure class="tk" aria-hidden="true">
            <p class="cp__head"><span>${esc(t.mock.title)}</span><span class="cp__meta">${esc(t.mock.meta)}</span></p>
            <ul class="tk__board">${columns}</ul>
          </figure>`;
}

/**
 * The honesty band, in the same plain shape as `renderProblem`.
 *
 * It sits between how the product works and what it produces, which is where
 * the reader's doubt actually is: they have just understood that an AI will
 * rewrite their resume, and the next question is whether it will make things up
 * about them. Answering it there is worth more than answering it in the FAQ,
 * which is below the price.
 */
/**
 * The comparison, as a real table: a screen reader announces each cell with
 * its row and column, and a crawler reads the facts in order. Resume Graph's
 * column is marked so the eye finds it; on a phone the table stacks by row.
 */
export function renderComparison(copy: SiteCopy = EN): string {
  const c = copy.comparison;
  const head = c.cols
    .map(
      (col, i) =>
        `<th scope="col"${i === 0 ? ' class="cmp__us"' : ''}>${esc(col)}</th>`,
    )
    .join('');
  const rows = c.rows
    .map(
      ([label, ...cells]) =>
        `<tr><th scope="row">${esc(label)}</th>${cells
          .map(
            (cell, i) =>
              `<td data-col="${esc(c.cols[i])}"${i === 0 ? ' class="cmp__us"' : ''}>${esc(cell)}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('\n            ');
  return `<table class="cmp">
          <caption>${esc(c.caption)}</caption>
          <thead><tr><td></td>${head}</tr></thead>
          <tbody>
            ${rows}
          </tbody>
        </table>`;
}

/**
 * The fit band: a close resume and a distant one, each with a small before and
 * after meter. The meters are decoration — their lengths are illustrative and
 * carry no figure — so they are hidden, and each card's sentence carries the
 * meaning.
 */
export function renderFit(copy: SiteCopy = EN): string {
  const c = copy.fit;
  const meter = (
    kind: string,
  ) => `<div class="fit__meter fit__meter--${kind}" aria-hidden="true">
            <p><span>${esc(c.before)}</span><span class="fit__bar fit__bar--before"></span></p>
            <p><span>${esc(c.after)}</span><span class="fit__bar fit__bar--after"></span></p>
          </div>`;
  const cases = c.cases
    .map(
      (item) => `<article class="fit">
          ${meter(item.kind)}
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.body)}</p>
        </article>`,
    )
    .join('\n        ');
  return `<div class="fits">
        ${cases}
      </div>
      <p class="bridge">${esc(c.foot)}</p>`;
}

export function renderProof(kb: Rulebook, copy: SiteCopy = EN): string {
  return copy.proof
    .map(
      (item) => `<article class="beat">
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.body)}</p>
          ${PROOF_EXAMPLE[item.example](kb, copy)}
        </article>`,
    )
    .join('\n        ');
}

/**
 * What each beat shows under its sentence. The first two are the hero demo's
 * own question and requirements, so the band shows the same application the
 * visitor just watched rather than a second, invented one.
 */
const PROOF_EXAMPLE: Record<
  SiteCopy['proof'][number]['example'],
  (kb: Rulebook, copy: SiteCopy) => string
> = {
  question: (_, copy) => {
    const q = copy.heroDemo.question;
    return `<div class="proof__eg">
            <p class="proof__panel">${esc(q.text)}</p>
            <p class="proof__panel proof__panel--answer"><span class="proof__label">${esc(q.answerLabel)}</span>${esc(q.answer)}</p>
          </div>`;
  },
  gaps: (_, copy) => {
    const rows = copy.heroDemo.requirements.rows;
    const shown = [
      rows.find((r) => r.coverage === 'strong'),
      rows.find((r) => r.coverage === 'partial'),
      rows.find((r) => r.coverage === 'none'),
    ].filter((r) => r !== undefined);
    return `<ul class="proof__eg">${shown
      .map(
        (r) =>
          `<li class="proof__panel proof__req" data-coverage="${esc(r.coverage)}"><span>${esc(r.text)}</span><span class="proof__tag">${esc(copy.coverageLabel[r.coverage])}</span></li>`,
      )
      .join('')}</ul>`;
  },
  rules: (kb, copy) => renderRules(kb, copy),
};

/**
 * The rulebook's size, read from it, and a few of its rules with their
 * articles. The rulebook is passed in, like the pricing catalog: this module is
 * loaded with the Vite config, before `@resumegraph/core` is built.
 */
function renderRules(kb: Rulebook, copy: SiteCopy): string {
  const { rules } = kb;
  const areas = new Set(rules.map((r) => r.dimension)).size;
  const examples = copy.rules.examples
    .map(
      (e) =>
        `<li><a class="proof__panel" href="${esc(articlePath(e.read, copy.lang))}">${esc(e.text)}</a></li>`,
    )
    .join('');
  return `<p class="rules__count">${esc(copy.rules.count(rules.length, areas))}</p>
          <ul class="proof__eg">${examples}</ul>
          <a class="beat__more" href="${esc(blogPath(copy.lang))}">${esc(copy.rules.more)} →</a>`;
}

/**
 * The subscribe band.
 *
 * A real form, posting to a hosted list provider — not to this site. That is
 * what keeps the page's own promise intact: it stores nothing, it holds no
 * session, and the provider owns the address, the confirmation and the
 * unsubscribe. `firebase.json` names that provider in `form-action`; the CSP is
 * static and cannot read the environment, so provider and policy are TWO edits
 * and a test fails when only one is made.
 *
 * Returns EMPTY when no destination is configured. A form whose action is a
 * guess takes an email address, posts it into nothing, and tells the visitor it
 * worked — which is a worse thing to ship than no band at all, on a page whose
 * whole argument is that it does not invent things.
 *
 * `method="post"`, no script, no fetch: `connect-src` is `'none'` here and the
 * page carries exactly one known script. The browser's own validation does the
 * work — `type="email"` and `required` — so an empty or malformed address never
 * leaves the page and no JavaScript is needed to say so.
 */
export function renderSubscribe(
  subscribeUrl: string | null,
  copy: SiteCopy = EN,
): string {
  if (!subscribeUrl) return '';
  const c = copy.subscribe;
  return `<section class="sub" aria-labelledby="sub-title">
        <div class="sub__inner">
          <h2 class="sub__title" id="sub-title">${esc(c.title)}</h2>
          <p class="sub__body">${esc(c.body)}</p>
          <form
            class="sub__form"
            action="${esc(subscribeUrl)}"
            method="post"
            target="_blank"
            rel="noopener"
          >
            <label class="sr-only" for="sub-email">${esc(c.label)}</label>
            <input
              class="sub__field"
              id="sub-email"
              type="email"
              name="email"
              autocomplete="email"
              spellcheck="false"
              required
              placeholder="${esc(c.placeholder)}"
            />
            <button class="btn btn--invert sub__go" type="submit">${esc(
              c.cta,
            )}</button>
          </form>
          <p class="sub__note">${esc(c.note)}</p>
        </div>
      </section>`;
}

/* ---------------------------------------------------- illustrations ------ */

/*
 * The mocks.
 *
 * Ordinary markup styled by the same tokens as the rest of the page — not
 * screenshots, which go stale in silence and read to a screen reader as nothing,
 * and not SVG scenes, which cannot reflow. Each is `role="img"` carrying the
 * illustration's meaning as its accessible name, so assistive technology gets
 * the picture rather than a stream of decorative fragments.
 *
 * Their content is invented for the page — see the note in `content.ts`. A page
 * whose promise is "it will not fabricate your experience" cannot illustrate
 * itself with somebody's real resume.
 */

/** A window chrome strip, so a mock reads as a surface rather than a table. */
function mockHead(title: string, meta?: string): string {
  return `<p class="mock__head">
              <span class="mock__title">${esc(title)}</span>
              ${meta ? `<span class="mock__meta">${esc(meta)}</span>` : ''}
            </p>`;
}

/** Illustration 1 — the posting, split into what a screener scores. */
function requirementMock(label: string, copy: SiteCopy): string {
  const m = copy.requirementMock;
  const rows = m.rows
    .map(
      (row) => `<li class="req" data-coverage="${esc(row.coverage)}">
                <span class="req__kind">${esc(row.kind)}</span>
                <span class="req__text">${esc(row.text)}</span>
                <span class="req__state">${esc(copy.coverageLabel[row.coverage])}</span>
              </li>`,
    )
    .join('\n              ');
  return `<figure class="mock mock--req" role="img" aria-label="${esc(label)}">
            ${mockHead(m.posting, m.meta)}
            <ul class="req-list">
              ${rows}
            </ul>
          </figure>`;
}

/** Illustration 2 — the interview, in the candidate's own words. */
function interviewMock(label: string, copy: SiteCopy): string {
  const m = copy.interviewMock;
  return `<figure class="mock mock--ask" role="img" aria-label="${esc(label)}">
            ${mockHead(m.title, m.progress)}
            <p class="ask__q">${esc(m.question)}</p>
            <div class="ask__a">
              <span class="ask__label">${esc(m.answerLabel)}</span>
              <p>${esc(m.answer)}</p>
            </div>
            <p class="ask__note">
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>
              ${esc(m.note)}
            </p>
          </figure>`;
}

/**
 * Illustration 3 — the match report.
 *
 * The mark and the text are each ONE element. `.audit__row` is a two-column
 * grid, and the row copy carries an `<em>` around the quoted requirement — so
 * emitting it as a bare run beside the mark produced FOUR grid items for two
 * columns, and the quoted phrase dropped into the next row and wrapped one word
 * per line down the whole card. Same trap `emphasiseFigure` documents above.
 *
 * The row text carries `<em>` around the quoted requirement, so it is
 * INTERPOLATED rather than escaped. That is safe only because the strings are
 * repo-authored constants in `content.ts` and never reach here from input; the
 * page holds no session and takes no field, so there is no input to reach it.
 */
function auditMock(label: string, copy: SiteCopy): string {
  const rows = copy.auditMock.rows
    .map(
      (row) => `<p class="audit__row audit__row--${row.state}">
              <span class="audit__mark" aria-hidden="true">${row.state === 'ok' ? '✓' : '↗'}</span>
              <span class="audit__text">${row.text}</span>
            </p>`,
    )
    .join('\n            ');
  return `<figure class="mock mock--audit audit" role="img" aria-label="${esc(label)}">
            ${rows}
            <p class="audit__foot">${esc(copy.auditMock.foot)}</p>
          </figure>`;
}

const CHECK =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9" /></svg>';

/**
 * The recorded walkthrough, after the story. Plain click-to-play: nothing loads
 * until the visitor asks, and it needs no script.
 */
export function renderWalkthrough(copy: SiteCopy = EN): string {
  const video = copy.heroVideo;
  if (!video) return '';
  const sources = video.sources
    .map(
      (s) =>
        `<source src="${esc(s.src)}"${s.media ? ` media="${esc(s.media)}"` : ''} type="video/mp4" />`,
    )
    .join('');
  return `<div class="walkthrough">
      <h3>${esc(copy.story.watch)}</h3>
      <video controls playsinline preload="none" poster="${esc(video.poster)}" aria-label="${esc(video.label)}">${sources}</video>
    </div>`;
}

/**
 * The hero's demo: the posting read, its gaps found, one question answered, two
 * bullets rewritten, and the finished resume rendered in a real template — five
 * scenes stacked in one grid cell and looped by the stylesheet, so the product
 * is seen working before a word below the fold is read. No script: every scene
 * is in the markup, and with reduced motion the stylesheet shows only the last.
 *
 * The last scene is the gallery's own panel for that template
 * (`renderTemplatePaper`), so the hero and the gallery cannot draw it two ways.
 *
 * The posting lines and the rewrites carry `<mark>` and are interpolated, not
 * escaped — safe for the reason `auditMock` gives.
 */
export function renderHeroDemo(copy: SiteCopy = EN): string {
  const m = copy.heroDemo;
  const { before, after } = HERO_DEMO_SCORE;
  const steps = m.steps
    .map(
      (step, i) => `<li class="demo__step">
                <span class="demo__fill"></span>
                <span class="demo__num">${i + 1}</span>
                <span class="demo__step-label">${esc(step)}</span>
              </li>`,
    )
    .join('\n              ');
  const lines = m.posting.lines
    .map((line) => `<li>${line}</li>`)
    .join('\n                  ');
  const reqs = m.requirements.rows
    .map(
      (row) => `<li class="demo__req" data-coverage="${esc(row.coverage)}">
                  <span class="demo__kind">${esc(row.kind)}</span>
                  <span class="demo__req-text">${esc(row.text)}</span>
                  <span class="demo__tag">${esc(copy.coverageLabel[row.coverage])}</span>
                </li>`,
    )
    .join('\n                ');
  /* The question closes the posting's gap; the next one is its partial match. */
  const gap = m.requirements.rows.find((r) => r.coverage === 'none');
  const next = m.requirements.rows
    .filter((r) => r.coverage === 'partial')
    .at(-1);
  const pairs = m.rewrite.pairs
    .map(
      (pair, i) => `<div class="demo__pair">
                  <p class="demo__before"><span class="demo__label">${esc(m.rewrite.before)}</span><span class="demo__was">${esc(pair.before)}</span></p>
                  <p class="demo__after"><span class="demo__label">${esc(
                    i === 0
                      ? `${m.rewrite.after} · ${m.rewrite.fresh}`
                      : m.rewrite.after,
                  )}</span>${pair.after}</p>
                </div>`,
    )
    .join('\n                ');
  const paper = renderTemplatePaper(
    HERO_DEMO_TEMPLATE,
    m.result.resume,
    copy.lang,
  );
  return `<figure class="demo" role="img" aria-label="${esc(m.label)}">
          <div class="demo__window">
            <div class="demo__chrome">
              <span class="demo__dots"><span></span><span></span><span></span></span>
              <span class="demo__title">${esc(m.window)}</span>
              <span class="demo__actions">${m.result.actions
                .map((a) => `<span>${esc(a)}</span>`)
                .join('')}</span>
            </div>
            <ol class="demo__rail">
              ${steps}
            </ol>
            <div class="demo__stage">
              <div class="demo__scene demo__scene--posting">
                <div class="demo__post">
                  <p class="demo__post-title">${esc(m.posting.title)}</p>
                  <p class="demo__post-meta">${esc(m.posting.company)}</p>
                  <ul class="demo__lines">
                  ${lines}
                  </ul>
                </div>
                <div class="demo__cv">
                  <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5h7l3.5 3.5v11.5h-10.5z M12 2.5V6h3.5 M8 10h5 M8 13h5" /></svg>
                  <p class="demo__cv-name">
                    <span class="demo__cv-label">${esc(m.posting.resume.label)}</span>
                    ${esc(m.posting.resume.file)}
                  </p>
                  <p class="demo__cv-meta">${esc(m.posting.resume.meta)}</p>
                </div>
                <p class="demo__status">
                  <span class="demo__scan"><span></span></span>
                  ${esc(m.posting.status)}
                </p>
              </div>

              <div class="demo__scene demo__scene--gaps">
                <div class="demo__head">
                  <p class="demo__head-title">${esc(m.requirements.title)}</p>
                  <p class="demo__score">${esc(m.requirements.scoreLabel)} <strong>${before}%</strong></p>
                </div>
                <ul class="demo__reqs">
                ${reqs}
                </ul>
              </div>

              <div class="demo__scene demo__scene--answer">
                <p class="demo__progress">${esc(m.question.progress)}</p>
                <p class="demo__target">${esc(copy.coverageLabel.none)} · ${esc(gap?.text ?? '')}</p>
                <p class="demo__q">${esc(m.question.text)}</p>
                <div class="demo__a">
                  <p class="demo__a-label">${esc(m.question.answerLabel)}</p>
                  <span class="demo__typing"><span></span><span></span><span></span></span>
                  <p class="demo__a-text">${esc(m.question.answer)}</p>
                </div>
                <p class="demo__note">${CHECK} ${esc(m.question.note)}</p>
                <p class="demo__next"><span class="demo__label">${esc(m.question.next)}</span>${esc(next?.text ?? '')}</p>
              </div>

              <div class="demo__scene demo__scene--rewrite">
                <p class="demo__head-title">${esc(m.rewrite.title)}</p>
                ${pairs}
              </div>

              <div class="demo__scene demo__scene--matched">
                <p class="demo__template">${CHECK} ${esc(m.result.template)}</p>
                <div class="demo__sheet">
                  <div class="tp tp--${HERO_DEMO_TEMPLATE}">
${paper}
                  </div>
                </div>
                <div class="demo__match">
                  <p class="demo__match-head">
                    <span>${esc(m.result.scoreLabel)}</span>
                    <span class="demo__match-num"><s>${before}%</s> <strong>${after}%</strong></span>
                  </p>
                  <svg class="demo__meter" viewBox="0 0 100 6" preserveAspectRatio="none" aria-hidden="true">
                    <rect class="demo__meter-track" width="100" height="6" />
                    <rect class="demo__meter-before" width="${before}" height="6" />
                    <rect class="demo__meter-gain" x="${before}" width="${after - before}" height="6" />
                  </svg>
                  <p class="demo__receipt">${CHECK} ${esc(m.result.receipt)}</p>
                </div>
              </div>
            </div>
          </div>
        </figure>`;
}

const FIGURES: Record<
  'requirements' | 'interview' | 'audit',
  (label: string, copy: SiteCopy) => string
> = {
  requirements: requirementMock,
  interview: interviewMock,
  audit: auditMock,
};

/**
 * The page's spine: three numbered steps, each beside the surface that performs
 * it. Alternation is CSS's job (`:nth-child(even)`), so the reading order in the
 * markup stays copy-then-illustration on every row — which is the order it must
 * be read in when the columns collapse.
 */
export function renderShowcase(copy: SiteCopy = EN): string {
  return copy.showcase
    .map(
      (item) => `<article class="show">
        <div class="show__copy">
          <p class="show__step">
            <span class="show__num">${esc(item.step)}</span>
            <span class="show__time">${esc(item.time)}</span>
          </p>
          <h3>${esc(item.title)}</h3>
          <p class="show__body">${esc(item.body)}</p>
        </div>
        <div class="show__figure">
          ${FIGURES[item.figure](item.label, copy)}
        </div>
      </article>`,
    )
    .join('\n      ');
}

/* --------------------------------------------------------- included ------ */

/** The slice of `@resumegraph/core` the included band reads. */
export interface LanguageCatalog {
  TRANSLATION_LANGUAGES: readonly { code: string; name: string }[];
}

const DOC_ICON =
  '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 2.5h7l3.5 3.5v11.5h-10.5z M12 2.5V6h3.5 M8 10h5 M8 13h5" /></svg>';

/**
 * What comes after the match: the letter, another language, and the file.
 * Each card is its sentence plus a small decorative mock, so the card reads
 * the same with the mock hidden.
 *
 * The language count and names come from the catalog. The names shown are the
 * Latin-script ones: the site ships Latin font subsets only.
 */
export function renderIncluded(
  catalog: LanguageCatalog,
  copy: SiteCopy = EN,
): string {
  const c = copy.included;
  const langs = catalog.TRANSLATION_LANGUAGES;
  const other: Locale = copy.lang === 'en' ? 'es' : 'en';
  const nameOf = (code: string) =>
    langs.find((l) => l.code === code)?.name ?? code;
  const more = langs.filter(
    (l) =>
      l.code !== copy.lang &&
      l.code !== other &&
      /^[\p{Script=Latin} ]+$/u.test(l.name),
  );
  const shown = more.slice(0, 4);
  const rest = langs.length - 2 - shown.length;
  return `<li class="inc">
          <div class="inc__mock inc__mock--letter" aria-hidden="true">
            <p class="inc__greet">${esc(c.letter.greeting)}</p>
            <p class="inc__line">${esc(c.letter.line)}</p>
            <span class="inc__bar"></span>
            <span class="inc__bar inc__bar--short"></span>
          </div>
          <h3>${esc(c.letter.title)}</h3>
          <p>${esc(c.letter.body)}</p>
          <a class="beat__more" href="${esc(PAGE_PATHS.coverLetterGuide[copy.lang])}">${esc(c.letter.more)} →</a>
        </li>
        <li class="inc">
          <div class="inc__mock inc__mock--lang" aria-hidden="true">
            <p class="inc__pair"><span>${esc(nameOf(copy.lang))}</span><span class="inc__arrow">→</span><span class="inc__on">${esc(nameOf(other))}</span></p>
            <p class="inc__langs">${shown.map((l) => `<span>${esc(l.name)}</span>`).join('')}<span>+${rest}</span></p>
          </div>
          <h3>${esc(c.translate.title)}</h3>
          <p>${esc(c.translate.body(langs.length))}</p>
        </li>
        <li class="inc">
          <div class="inc__mock inc__mock--file" aria-hidden="true">
            ${DOC_ICON}
            <p class="inc__file">${esc(c.export.file)}</p>
            <span class="inc__btn">${esc(c.export.action)}</span>
          </div>
          <h3>${esc(c.export.title)}</h3>
          <p>${esc(c.export.body)}</p>
        </li>`;
}

/* -------------------------------------------------------- affiliate ------ */

/**
 * The programme's terms, in one place so the page and the tests agree
 * (`pricing-revision`, #101).
 *
 * The rate depends on what the referral buys, and is paid on their purchases in
 * a limited number of months — not for life, because a lifetime share of a
 * subscription on a heavily used plan costs more than it earns. The headline,
 * the rate cards, the worked examples and the terms list all read this, so a
 * rate or a condition changes here and nowhere else.
 */
export const AFFILIATE = {
  rates: [
    { purchase: 'monthly', percent: 30 },
    { purchase: 'longer', percent: 20 },
    { purchase: 'credits', percent: 25 },
  ] as const,
  /** Commission is paid on purchases in this many months from the first one. */
  months: 12,
  /** A purchase counts when made within this many days of following the link. */
  withinDays: 60,
  /** Held this long, the refund window, before it is payable. */
  holdDays: 30,
  /** Paid once the balance reaches this. */
  minimumPayoutCents: 5000,
  email: 'affiliates@resumegraph.io',
};

export type AffiliatePurchase = (typeof AFFILIATE.rates)[number]['purchase'];

/** The best rate on offer — what the headline promises. */
export const TOP_RATE = Math.max(...AFFILIATE.rates.map((r) => r.percent));

/**
 * The affiliate headline.
 *
 * Built from `AFFILIATE` rather than typing "30%" into the page. It is the
 * single most prominent number on the site that is not a price, and a headline
 * promising a rate the cards below contradict is the worst place for that drift.
 * The rate is the payoff, so it carries the brand colour, as the hero's does.
 */
export function renderAffiliateHeadline(locale: Locale): string {
  return locale === 'es'
    ? `Recomienda una vez. <em>Gana hasta un ${TOP_RATE} %</em> de lo que paguen tus referidos en sus primeros ${AFFILIATE.months} meses.`
    : `Refer once. <em>Earn up to ${TOP_RATE}%</em> of what your referrals pay in their first ${AFFILIATE.months} months.`;
}

/** The page's meta description, from the same terms as the page. */
export function renderAffiliateDescription(locale: Locale): string {
  const [monthly, longer, credits] = AFFILIATE.rates;
  return locale === 'es'
    ? `Gana hasta un ${TOP_RATE} % de lo que paguen tus referidos en sus primeros ${AFFILIATE.months} meses: ${monthly.percent} % en planes mensuales, ${longer.percent} % en trimestrales y anuales, ${credits.percent} % en créditos.`
    : `Earn up to ${TOP_RATE}% of what your referrals pay in their first ${AFFILIATE.months} months: ${monthly.percent}% on monthly plans, ${longer.percent}% on quarterly and annual, ${credits.percent}% on credits.`;
}

/**
 * What a referral is actually worth, computed from the catalog.
 *
 * DERIVED, not typed. Every amount comes from `PLANS` and `CREDITS`, so a price
 * change moves the examples with it and this page can never quote different
 * money from the pricing page — in front of the one audience that will do the
 * arithmetic.
 *
 * One card per rate, each worked against the purchase it rates: the featured
 * plan's monthly term, its longest term, and a purchase at the start of the
 * second credit band.
 */
export function renderAffiliateExample(
  catalog: PricingCatalog,
  copy: SiteCopy = EN,
): string {
  const { formatPrice, CREDITS } = catalog;
  const offered = catalog.offeredPlans();
  const entry =
    offered.find(({ details }) => details.featured) ??
    offered[offered.length - 1];
  if (!entry) return '';

  const currency = entry.details.currency;
  const money = (cents: number) => formatPrice(cents, currency);
  const cut = (cents: number, percent: number) =>
    Math.round((cents * percent) / 100);
  const terms = catalog.orderedTerms(entry.id);
  const monthly = terms.find((t) => t.details.months === 1)?.details;
  const longest = terms.reduce<(typeof terms)[number] | undefined>(
    (best, t) => (!best || t.details.months > best.details.months ? t : best),
    undefined,
  )?.details;
  const band = CREDITS.bands[1] ?? CREDITS.bands[0]!;
  const creditsAmount = band.from * band.unit_price_cents;

  const example = (purchase: AffiliatePurchase, percent: number): string => {
    if (purchase === 'monthly' && monthly) {
      const each = cut(monthly.billed_cents, percent);
      return copy.affiliate.exampleMonthly(
        money(each),
        money(each * AFFILIATE.months),
        AFFILIATE.months,
        entry.details.name,
      );
    }
    if (purchase === 'longer' && longest) {
      return copy.affiliate.exampleLonger(
        money(cut(longest.billed_cents, percent)),
        money(longest.billed_cents),
        longest.months,
        entry.details.name,
      );
    }
    return copy.affiliate.exampleCredits(
      money(cut(creditsAmount, percent)),
      band.from,
      money(creditsAmount),
    );
  };

  const cards = AFFILIATE.rates
    .map(
      (rate, i) => `<article class="rate${i === 0 ? ' rate--lead' : ''}">
            <p class="rate__figure">${rate.percent}%</p>
            <h3>${esc(copy.affiliate.rateTitle(rate.purchase))}</h3>
            <p>${esc(copy.affiliate.rateBody(rate.percent, AFFILIATE.months))}</p>
            <p class="rate__example">${esc(example(rate.purchase, rate.percent))}</p>
          </article>`,
    )
    .join('\n          ');

  return `<div class="rates">
          ${cards}
        </div>
        <p class="rates__note">
          ${esc(copy.affiliate.note(entry.details.name))}
          <a href="${copy.lang === 'es' ? '/es#precios' : '/#pricing'}"
            >${copy.lang === 'es' ? 'página de precios' : 'pricing page'}</a
          >.
        </p>`;
}

/**
 * The conditions, as a list read from `AFFILIATE`: the window, the duration,
 * what earns, and how and when it is paid.
 */
export function renderAffiliateTerms(
  catalog: PricingCatalog,
  copy: SiteCopy = EN,
): string {
  const t = copy.affiliate.terms;
  const items = [
    t.window(AFFILIATE.withinDays),
    t.duration(AFFILIATE.months),
    t.paidOnly,
    t.kept(AFFILIATE.holdDays),
    t.payout(catalog.formatPrice(AFFILIATE.minimumPayoutCents)),
  ];
  return `<ul>
          ${items.map((item) => `<li>${esc(item)}</li>`).join('\n          ')}
        </ul>`;
}

/* ----------------------------------------------------------- footer ------ */

/**
 * The footer's link columns. `%APP_URL%` is left in place: the config's
 * `transformIndexHtml` replaces every occurrence in the finished HTML, so a link
 * written here is resolved by the same substitution as one written in
 * `index.html` — one rule, not two.
 */
export function renderFooterColumns(copy: SiteCopy = EN): string {
  return copy.footerColumns
    .map(
      (col) => `<div class="site-foot__col">
            <p class="site-foot__col-title">${esc(col.title)}</p>
            <nav aria-label="${esc(col.title)}">
              ${col.links
                .map((l) => `<a href="${esc(l.href)}">${esc(l.text)}</a>`)
                .join('\n              ')}
            </nav>
          </div>`,
    )
    .join('\n          ');
}

/* ---------------------------------------------------- payment marks ------ */

/*
 * The app checkout's acceptance marks (`PaymentMarks.tsx`), drawn the same way:
 * inline SVG on a 48x32 grid, no brand files and no remote images, so the row
 * costs no request and tells no third party who is reading. Each chip carries
 * the network's name as text for assistive tech.
 */
const PAY_MARKS: readonly { name: string; wide?: boolean; svg: string }[] = [
  {
    name: 'Visa',
    svg: `<svg class="pay-marks__svg" viewBox="0 0 48 32" aria-hidden="true"><text x="24" y="21" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="14" font-style="italic" font-weight="700" letter-spacing="0.5" fill="#1434CB">VISA</text></svg>`,
  },
  {
    name: 'Mastercard',
    svg: `<svg class="pay-marks__svg" viewBox="0 0 48 32" aria-hidden="true"><circle cx="18" cy="16" r="9" fill="#EB001B"/><circle cx="30" cy="16" r="9" fill="#F79E1B"/><path d="M24 9.292A9 9 0 0 1 24 22.708A9 9 0 0 1 24 9.292Z" fill="#FF5F00"/></svg>`,
  },
  {
    name: 'American Express',
    svg: `<svg class="pay-marks__svg" viewBox="0 0 48 32" aria-hidden="true"><rect x="4" y="6" width="40" height="20" rx="3" fill="#006FCF"/><text x="24" y="19.5" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="8" font-weight="700" letter-spacing="0.3" fill="#ffffff">AMEX</text></svg>`,
  },
  {
    name: 'PayPal',
    svg: `<svg class="pay-marks__svg" viewBox="0 0 48 32" aria-hidden="true"><text x="24" y="20.5" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="11" font-style="italic" font-weight="700"><tspan fill="#003087">Pay</tspan><tspan fill="#009CDE">Pal</tspan></text></svg>`,
  },
  {
    name: '3-D Secure',
    wide: true,
    svg: `<svg class="pay-marks__svg" viewBox="0 0 68 32" aria-hidden="true"><g fill="none" stroke="#1f2937" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="15" width="9" height="7" rx="1.5"/><path d="M8 15v-2a2.5 2.5 0 0 1 5 0v2"/></g><text x="42" y="21" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="7.5" font-weight="700" fill="#1f2937">3-D SECURE</text></svg>`,
  },
];

const LOCK = `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`;

/** The footer's "secure payment" marks, in the checkout's own drawing. */
export function renderPayMarks(copy: SiteCopy = EN): string {
  const marks = PAY_MARKS.map(
    (mk) =>
      `<li class="pay-marks__mark${mk.wide ? ' pay-marks__mark--wide' : ''}">${mk.svg}<span class="pay-marks__sr">${esc(mk.name)}</span></li>`,
  ).join('');
  /* At the end of the legal line; the note is the block's title on hover. */
  return `<section class="pay-marks" aria-label="${esc(copy.payMarks.heading)}" title="${esc(copy.payMarks.note)}">
          <p class="pay-marks__heading">${LOCK}${esc(copy.payMarks.heading)}</p>
          <ul class="pay-marks__row">${marks}</ul>
        </section>`;
}

/* ------------------------------------------------------- social ---------- */

/*
 * The networks' own logos, from Simple Icons (CC0, traced from each brand's
 * published mark). Muted at rest and in the brand's colour on hover, set in
 * the stylesheet by `data-network` (the CSP refuses a style attribute). Inline
 * like the payment marks, so the footer loads nothing from those networks.
 */

const SOCIAL_ICON: Record<(typeof SOCIAL_LINKS)[number]['network'], string> = {
  linkedin: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`,
  x: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"/></svg>`,
};

/** The footer's social icons, for every network with a URL set. Empty if none. */
export function renderSocialLinks(copy: SiteCopy = EN): string {
  const set = SOCIAL_LINKS.filter((s) => s.url);
  if (!set.length) return '';
  const links = set
    .map(
      (s) =>
        `<a class="social__link" data-network="${s.network}" href="${esc(s.url)}" rel="me noopener" target="_blank" aria-label="${esc(copy.socialLabel(s.name))}">${SOCIAL_ICON[s.network]}</a>`,
    )
    .join('');
  return `<nav class="social" aria-label="${esc(PRODUCT_NAME)}">${links}</nav>`;
}

/* ------------------------------------------------- template gallery ------ */

/**
 * What the gallery needs from `@resumegraph/core`, passed in, never imported — the
 * same reason `PricingCatalog` and `Rulebook` are passed in above.
 */
export interface TemplateCatalog {
  TEMPLATES: Record<string, { name: string; ats: readonly string[] }>;
}

/**
 * The template gallery: every template the product ships, as a filled resume.
 *
 * These previews are marketing's OWN markup, not the real renderers, and that is
 * a decision rather than an oversight. `@resumekit/react` is React plus
 * Craft.js, and its export test records what happens when you reach for the
 * obvious shortcut: `renderToStaticMarkup` "produces a document of exactly the
 * right shape with every field `undefined`, because Craft.js populates node
 * props in an effect and the server renderer runs none. It does not throw." A
 * static build that server-rendered them would ship four blank resumes and pass
 * every check.
 *
 * The process for adding one is `docs/marketing-template-previews.md`.
 *
 * So each panel echoes its template's SIGNATURE — Harvard's centred name over
 * ruled headings, Executive's colour band and monogram, Meridian's crown band
 * over two columns, Cobalt's crest beside a serif name. They are interpretations
 * and they go stale if a template is redesigned; the SET cannot drift, because
 * `render.spec.ts` asserts it against the catalog in both directions, but the
 * APPEARANCE is guarded by review. Redesign a template, revisit its panel.
 *
 * The resume body is `aria-hidden`. It is illustrative filler, and reading four
 * invented resumes aloud is noise to somebody who came here to choose a layout —
 * the template name, its ATS guarantee and the action carry the meaning. A
 * crawler still reads every word of it, which is the point: this is the only
 * on-topic prose on the page that talks about resumes as documents.
 *
 * Scrolling is the browser's. A carousel library would be a second <script>,
 * which the CSP refuses and which `render.spec.ts` fails, and native scrolling
 * brings momentum, touch, trackpad and keyboard behaviour that no library
 * reimplements as well.
 */

export function renderTemplateGallery(
  catalog: TemplateCatalog,
  appUrl: string,
  copy: SiteCopy = EN,
): string {
  const g = copy.templateGallery;
  /*
   * The templates this page SHOWS, which is the set it has panels for — not
   * the whole catalog.
   *
   * The two were one list while the catalog was four templates. They are not
   * the same question: the app offers every template it can render, and the
   * landing page is a shop window with a weight budget (`render.spec.ts`
   * asserts the gallery's gzipped size). A panel is hand-built markup, so
   * showing all of them would cost several times that budget to say the same
   * thing the chooser says better.
   *
   * The direction that still MUST hold is the other one: a panel naming a
   * template the app cannot open would advertise something that does not
   * exist, so an unknown id is a build failure rather than a dead card.
   */
  const ids = Object.keys(g.previews);

  const panels = ids
    .map((id) => {
      const tpl = catalog.TEMPLATES[id];
      if (!tpl) throw new Error(`Gallery preview for unknown template ${id}`);
      /*
       * Opens "start a new resume" in the app with this template carried
       * through it, whether the visitor starts blank or uploads a resume.
       */
      const href = templateUrl(appUrl, id);
      return `<li class="tpl" data-template="${esc(id)}">
              <div class="tpl__frame">
                <img class="tpl__img" src="${esc(templateImagePath(id, copy.lang))}" width="${TEMPLATE_IMAGE_SIZE.width}" height="${TEMPLATE_IMAGE_SIZE.height}" alt="" loading="lazy" decoding="async" />
                <a class="tpl__pick btn btn--primary btn--sm" href="${esc(href)}"
                  >${esc(g.selectLabel)}<span class="sr-only">: ${esc(
                    tpl.name,
                  )}</span></a
                >
              </div>
              <div class="tpl__label"><h3 class="tpl__title"><a class="tpl__name" href="${esc(
                PAGE_PATHS[`example:${id}`][copy.lang],
              )}">${esc(tpl.name)}</a></h3>${
                /*
                 * Derived, not decided here: a template earns the badge by
                 * declaring format guarantees in the catalog. One that declared
                 * none would show none, rather than the page claiming something
                 * `libs/core` does not.
                 */
                tpl.ats.length
                  ? `<a class="tpl__badge" href="${esc(
                      articlePath('ats-format', copy.lang),
                    )}" aria-label="${esc(g.atsBadgeFor(tpl.name))}">${esc(
                      g.atsBadge,
                    )}</a>`
                  : ''
              }</div>
            </li>`;
    })
    .join('\n            ');

  return `<header class="section__head">
          <p class="section__eyebrow">${esc(g.eyebrow)}</p>
          <h2>${esc(g.heading)}</h2>
          <p class="lede">${esc(g.lede)}</p>
        </header>
        <ul class="tpls" data-prev="${esc(g.prev)}" data-next="${esc(g.next)}">
            ${panels}
        </ul>`;
}

/* ------------------------------------------------------------- blog ------ */

/** What the blog renderers need from `@resumegraph/core`, passed in, never imported. */
export interface Rulebook {
  version: string;
  rules: readonly {
    id: string;
    dimension: string;
    statement: string;
    rationale: string;
  }[];
}

export function articleFor(key: ArticleKey): Article {
  const found = ARTICLES.find((a) => a.key === key);
  if (!found) throw new Error(`No article for ${key}`);
  return found;
}

/** "4 September 2026" / "4 de septiembre de 2026". */
export function articleDate(key: ArticleKey, locale: Locale): string {
  const iso = ARTICLE_COPY[locale][key].updated;
  const [y, m, d] = iso.split('-').map(Number);
  const months =
    locale === 'es'
      ? [
          'enero',
          'febrero',
          'marzo',
          'abril',
          'mayo',
          'junio',
          'julio',
          'agosto',
          'septiembre',
          'octubre',
          'noviembre',
          'diciembre',
        ]
      : [
          'January',
          'February',
          'March',
          'April',
          'May',
          'June',
          'July',
          'August',
          'September',
          'October',
          'November',
          'December',
        ];
  return locale === 'es'
    ? `Actualizado el ${d} de ${months[m - 1]} de ${y}`
    : `Updated ${d} ${months[m - 1]} ${y}`;
}

export function articlePath(key: ArticleKey, locale: Locale): string {
  const a = articleFor(key);
  return locale === 'es' ? `/es/blog/${a.slug.es}` : `/blog/${a.slug.en}`;
}

export function blogPath(locale: Locale): string {
  return locale === 'es' ? '/es/blog' : '/blog';
}

/**
 * One rule, as the product states it.
 *
 * The English text is the rulebook's own, verbatim — not a paraphrase. A blog
 * that restates its source in nicer words is a second copy that starts drifting
 * the moment either is edited, and this one has to be checkable against the
 * system that acts on it.
 */
function ruleCard(rule: Rulebook['rules'][number], locale: Locale): string {
  const es = RULE_ES[rule.id];
  if (locale === 'es' && !es) {
    throw new Error(`Rule "${rule.id}" has no Spanish rendering (src/blog.ts)`);
  }
  const statement = locale === 'es' ? es.statement : rule.statement;
  const rationale = locale === 'es' ? es.rationale : rule.rationale;
  const why = locale === 'es' ? 'Por qué' : 'Why';
  return `<li class="rule" id="${esc(rule.id)}">
            <p class="rule__statement">${esc(statement)}</p>
            <p class="rule__why"><span>${why}</span> ${esc(rationale)}</p>
          </li>`;
}

/** One article: framing, then the dimension's rules, then what the product does. */
export function renderArticle(
  kb: Rulebook,
  key: ArticleKey,
  locale: Locale,
): string {
  const article = articleFor(key);
  const copy = ARTICLE_COPY[locale][key];
  const rules = kb.rules.filter((r) => r.dimension === article.dimension);
  if (!rules.length) {
    throw new Error(`Rulebook has no rules for dimension ${article.dimension}`);
  }
  const label = BLOG_COPY[locale].rulesLabel(rules.length);
  const t =
    locale === 'es'
      ? {
          applies: 'Qué hace el producto',
          rules: 'Las reglas que aplica el producto',
          sources: 'Fuentes',
        }
      : {
          applies: 'What the product does',
          rules: 'The rules the product applies',
          sources: 'Sources',
        };

  /*
   * Context is optional and its absence is the honest default — but where it
   * exists it must be cited, so the two render together and are asserted
   * together. An article states the rules the product applies, then what the
   * outside evidence says about them, then what the product does. Where those
   * disagree the article says so; see the length article.
   */
  /*
   * The article proper: prose in sections, each with its own H2. Written as an
   * article rather than as a list of rules with a paragraph attached, because
   * the two are read for different reasons — somebody arrives with a question
   * and wants it answered, and only then wants the reference.
   */
  const body = copy.sections
    .map(
      (sec) => `<h2>${esc(sec.heading)}</h2>
        ${sec.paragraphs.map((para) => `<p>${esc(para)}</p>`).join('\n        ')}`,
    )
    .join('\n        ');
  const sources = copy.sources?.length
    ? `<h2>${esc(t.sources)}</h2>
        <ul class="sources">
          ${copy.sources
            .map(
              (src) => `<li>
            <a href="${esc(src.url)}" rel="nofollow noopener" target="_blank"
              >${esc(src.title)}</a
            >
            <span>${esc(src.publisher)}, ${esc(src.year)}</span>
          </li>`,
            )
            .join('\n          ')}
        </ul>`
    : '';

  /*
   * Where to go next: two related articles, then the home page's steps — the
   * page that sells, and indexable, unlike the app. Without this every article
   * was a dead end that linked only back to the index.
   */
  const blog = BLOG_COPY[locale];
  const related = `<h2>${esc(blog.keepReading)}</h2>
        <ul class="related">
          ${article.related
            .map((k) => {
              const r = ARTICLE_COPY[locale][k];
              return `<li><a href="${esc(articlePath(k, locale))}">${esc(r.title)}</a>
            <p>${esc(r.description)}</p></li>`;
            })
            .join('\n          ')}
          <li><a href="${esc(PAGE_PATHS.coverLetterGuide[locale])}">${esc(blog.guide.title)}</a>
            <p>${esc(blog.guide.description)}</p></li>
        </ul>
        <p class="related__cta"><a href="${locale === 'es' ? '/es#como' : '/#how'}">${esc(blog.cta)} →</a></p>`;

  /*
   * Order matters. The article answers the question first; the verbatim rules
   * follow it as the reference they are. Putting the rule cards on top made the
   * page open like a specification, which is not what somebody arriving from a
   * search came to read.
   */
  return `<p class="legal__lede">${esc(copy.lede)}</p>
        ${body}
        <h2>${esc(t.applies)}</h2>
        <p>${esc(copy.outro)}</p>
        <h2>${esc(t.rules)}</h2>
        <p class="rules__count">${esc(label)}</p>
        <ul class="rules">
          ${rules.map((r) => ruleCard(r, locale)).join('\n          ')}
        </ul>
        ${sources}
        ${related}`;
}

/** The index: every article, with the number of rules behind it. */
export function renderBlogIndex(kb: Rulebook, locale: Locale): string {
  const c = BLOG_COPY[locale];
  const items = ARTICLES.map((a) => {
    const copy = ARTICLE_COPY[locale][a.key];
    const n = kb.rules.filter((r) => r.dimension === a.dimension).length;
    return `<li class="post">
            <a href="${esc(articlePath(a.key, locale))}">
              <h2>${esc(copy.title)}</h2>
            </a>
            <p>${esc(copy.description)}</p>
            <p class="post__meta">${esc(c.rulesLabel(n))}</p>
          </li>`;
  }).join('\n          ');
  return `<p class="legal__lede">${esc(c.lede)}</p>
        <ul class="posts">
          ${items}
        </ul>`;
}

/**
 * `Article` structured data, plus the breadcrumb into the blog.
 *
 * `dateModified` is the rulebook's VERSION, not a build timestamp: the article
 * changes when the rules change, and a date that moved on every deploy would
 * tell a search engine the content was updated when nothing was.
 */
export function renderArticleLd(
  kb: Rulebook,
  key: ArticleKey,
  locale: Locale,
): string {
  const copy = ARTICLE_COPY[locale][key];
  const url = new URL(articlePath(key, locale), SITE_URL).toString();
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Article',
        headline: copy.title,
        description: copy.description,
        inLanguage: locale,
        url,
        mainEntityOfPage: url,
        author: { '@type': 'Organization', name: PRODUCT_NAME },
        publisher: {
          '@id': `${new URL('/', SITE_URL).toString()}#organization`,
        },
        /* A date, which is what a search result can show, rather than a rulebook
           version, which means nothing outside this repository. */
        datePublished: copy.updated,
        dateModified: copy.updated,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: PRODUCT_NAME,
            item: canonicalFor('home', locale),
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: BLOG_COPY[locale].title,
            item: new URL(blogPath(locale), SITE_URL).toString(),
          },
          { '@type': 'ListItem', position: 3, name: copy.title, item: url },
        ],
      },
    ],
  });
  return `<script type="application/ld+json">${json.replace(/</g, '\\u003c')}</script>`;
}

/* -------------------------------------------------------------- seo ------ */

/** The absolute URL of one page in one language. */
export function canonicalFor(page: PageKey, locale: Locale): string {
  return new URL(PAGE_PATHS[page][locale], SITE_URL).toString();
}

/**
 * The `hreflang` cluster for one page.
 *
 * Emitted on BOTH languages and listing BOTH, including a self-reference. That
 * reciprocity is the part search engines actually check: a Spanish page that
 * claims an English alternate which does not claim it back is treated as an
 * unverified assertion and the cluster is dropped, which is the failure mode
 * where a translation quietly competes with its own original instead of
 * consolidating with it.
 *
 * `x-default` points at English — it is the version served to a visitor whose
 * language nothing here matches.
 */
export function renderHreflang(page: PageKey, locale: Locale): string {
  const alt = (l: Locale) =>
    `<link rel="alternate" hreflang="${l}" href="${esc(canonicalFor(page, l))}" />`;
  return [
    `<link rel="canonical" href="${esc(canonicalFor(page, locale))}" />`,
    alt('en'),
    alt('es'),
    `<link rel="alternate" hreflang="x-default" href="${esc(canonicalFor(page, 'en'))}" />`,
    `<meta property="og:locale" content="${locale === 'es' ? 'es_ES' : 'en_US'}" />`,
    `<meta property="og:locale:alternate" content="${locale === 'es' ? 'en_US' : 'es_ES'}" />`,
    `<meta property="og:url" content="${esc(canonicalFor(page, locale))}" />`,
    /*
     * An absolute URL, because a social crawler does not resolve relative ones —
     * a relative `og:image` is simply dropped and the card renders blank, which
     * is indistinguishable from having shipped no image at all.
     *
     * Dimensions are declared so the card reserves the right box before the
     * image arrives, and `og:image:alt` because a card is content too.
     */
    `<meta property="og:image" content="${esc(new URL(`/og-${locale}.png`, SITE_URL).toString())}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta property="og:image:alt" content="${esc(LOCALES[locale].tagline)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image" content="${esc(new URL(`/og-${locale}.png`, SITE_URL).toString())}" />`,
  ].join('\n    ');
}

/**
 * The language toggle: a pill showing the language you would switch TO.
 *
 * It links the SAME page in the other language, not that language's home page.
 * Sending a reader from the Spanish terms to the English front door loses their
 * place and, for a crawler, weakens the very pair the hreflang cluster just
 * declared.
 *
 * `hreflang` and an explicit `lang` on the anchor so assistive technology
 * announces the label in the language it is written in.
 */
export function renderLangToggle(page: PageKey, locale: Locale): string {
  const other: Locale = locale === 'en' ? 'es' : 'en';
  /*
   * `?lang=` marks the choice as EXPLICIT, and the inline preference script
   * records it. Without it a Spanish-browser visitor who chooses English is sent
   * back to Spanish on their next visit to the root — the site would be
   * overriding a decision the person had already made, which is the failure that
   * makes language auto-detection feel broken rather than helpful.
   *
   * The canonical on the destination has no query, so this parameter creates no
   * competing URL.
   */
  const href = `${canonicalFor(page, other)}?lang=${other}`;
  return `<a
          class="lang"
          href="${esc(href)}"
          hreflang="${other}"
          lang="${other}"
          aria-label="${esc(LANG_NAME[other])}"
          ><svg class="lang__globe" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.25" /><path d="M2.75 10h14.5M10 2.75c2 2 3 4.5 3 7.25s-1 5.25-3 7.25c-2-2-3-4.5-3-7.25s1-5.25 3-7.25z" /></svg>${esc(LANG_LABEL[other])}</a
        >`;
}

/**
 * `BreadcrumbList` for a page that is not the home page.
 *
 * It is what lets a result show "resumegraph.io › Affiliates" instead of a bare
 * URL, and it tells a crawler how the pages relate — which a flat site with no
 * directory structure otherwise has no way to express.
 *
 * Localised: the trail on a Spanish page climbs to the Spanish home.
 */
export function renderBreadcrumbs(
  page: PageKey,
  locale: Locale,
  name: string,
): string {
  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: PRODUCT_NAME,
        item: canonicalFor('home', locale),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name,
        item: canonicalFor(page, locale),
      },
    ],
  });
  return `<script type="application/ld+json">${json.replace(/</g, '\\u003c')}</script>`;
}

/* -------------------------------------------------------- structured data -- */

/**
 * `SoftwareApplication` + `FAQPage` JSON-LD.
 *
 * The offers come from the plan catalog and the questions from the same array
 * the visible FAQ renders, so a rich result can never quote a price or an answer
 * the page no longer gives.
 */
export function renderStructuredData(
  catalog: PricingCatalog & LanguageCatalog,
  appUrl: string,
  copy: SiteCopy = EN,
): string {
  /*
   * Each offer points at its own entry, so a rich result's "buy" link lands
   * where the visible card's does rather than at the app's front door — and a
   * retired plan appears in neither, because `offeredPlans` is what both read.
   *
   * A subscription's `price` is what is actually BILLED on its default term,
   * not the per-month rate. A rich result showing $22.95 for a charge of $68.85
   * is the same deception the visible card is written to avoid, in a place the
   * buyer cannot see the correction.
   */
  const offers = [
    ...catalog.offeredPlans().map(({ id, details }) => {
      const term = catalog.defaultTerm(id);
      const billed = term
        ? catalog.orderedTerms(id).find((t) => t.term === term)?.details
        : undefined;
      return {
        '@type': 'Offer',
        name: details.name,
        price: ((billed?.billed_cents ?? details.price_cents) / 100).toFixed(2),
        priceCurrency: details.currency,
        category: id,
        url: term ? checkoutUrl(appUrl, id, term) : planUrl(appUrl, id),
      };
    }),
    {
      '@type': 'Offer',
      name: catalog.CREDITS.name,
      price: (catalog.CREDITS.bands[0]!.unit_price_cents / 100).toFixed(2),
      priceCurrency: catalog.CREDITS.currency,
      category: 'credits',
      url: creditsUrl(appUrl, catalog.CREDITS.min_quantity),
    },
  ];

  /*
   * `Organization` and `WebSite` are declared ONCE, on the home page of each
   * language, and referenced by `@id` from everywhere else. Repeating the full
   * entity on every page invites a search engine to reconcile several copies of
   * the same thing; one node with a stable id is what lets the pages be read as
   * one site rather than as eight unrelated documents.
   */
  const orgId = `${new URL('/', SITE_URL).toString()}#organization`;
  const siteId = `${new URL('/', SITE_URL).toString()}#website`;

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': orgId,
      name: PRODUCT_NAME,
      url: SITE_URL,
      /*
       * The raster, not the favicon. Google renders this one in knowledge
       * panels and wants a real image it can resize; the SVG is the site icon,
       * sized for a 16px tab, and is the wrong asset for that job even though
       * the two are the same logo.
       */
      logo: new URL('/logo.png', SITE_URL).toString(),
      /* The profiles the footer links to; absent until one is set. */
      ...(SOCIAL_LINKS.some((s) => s.url) && {
        sameAs: SOCIAL_LINKS.filter((s) => s.url).map((s) => s.url),
      }),
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      name: PRODUCT_NAME,
      url: canonicalFor('home', copy.lang),
      inLanguage: copy.lang,
      publisher: { '@id': orgId },
    },
    {
      '@type': 'SoftwareApplication',
      name: PRODUCT_NAME,
      publisher: { '@id': orgId },
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: canonicalFor('home', copy.lang),
      description: copy.description,
      inLanguage: copy.lang,
      featureList: copy.features(catalog.TRANSLATION_LANGUAGES.length),
      offers,
      screenshot: new URL(shotPath('board', copy.lang), SITE_URL).toString(),
    },
    {
      '@type': 'FAQPage',
      inLanguage: copy.lang,
      mainEntity: copy.faqEntries(faqFigures(catalog)).map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ];

  /*
   * The hero walkthrough, so the page can surface as a video result. Built from
   * the constant the player reads: the thumbnail and file are the ones served.
   */
  const video = SHOW_WALKTHROUGH ? copy.heroVideo : undefined;
  if (video) {
    const full = video.sources.find((s) => !s.media) ?? video.sources[0];
    graph.push({
      '@type': 'VideoObject',
      name: video.name,
      description: video.description,
      thumbnailUrl: new URL(video.poster, SITE_URL).toString(),
      uploadDate: video.uploadDate,
      duration: video.duration,
      ...(full && { contentUrl: new URL(full.src, SITE_URL).toString() }),
      inLanguage: video.language,
      publisher: { '@id': orgId },
    });
  }

  const json = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
  // `</script>` inside JSON would close the tag early; escaping the slash is the
  // standard defence and leaves the JSON semantically identical.
  return `<script type="application/ld+json">${json.replace(/</g, '\\u003c')}</script>`;
}
