import {
  planDetails,
  termSaving,
  type BillingTerm,
  type CheckoutItem,
} from '@resumegraph/core';
import { PlanLine } from '../plans/PlanLine.js';
import { AUDIENCE } from '../plans/upgradeCopy.js';
import {
  creditsName,
  planIncludes,
  planTagline,
  unlimitedNote,
} from '../../i18n/core-text.js';
import { INCLUDES_HEADING } from './checkoutCopy.js';
import { m } from '../../i18n/index.js';
import { IconCheck } from '@tabler/icons-react';

export interface PlanInclusionsProps {
  /**
   * What is being bought. The same `CheckoutItem` the summary and the payment
   * element take, so all three describe one selection or none of them do.
   */
  item: CheckoutItem;
}

/**
 * What the buyer is actually getting, said in the catalog's own words.
 *
 * This is the persuasion on the page, and it is made entirely of true
 * sentences: every bullet is a string from `PLANS[...].includes`, rendered
 * rather than rewritten. `plans.spec.ts` asserts those strings match the caps
 * the meter enforces, so a bullet here cannot promise an allowance the product
 * refuses to honour — which is the whole reason the copy is not written locally
 * where it would be free to be more exciting than the product.
 *
 * It is a separate component from `OrderSummary` on purpose. The summary is
 * deliberately figure-only: it is the component
 * whose job is to be trusted about money, and giving it a marketing surface
 * would make "what does this cost" and "why is it good" one component's
 * problem. Here they are neighbours, which is what a checkout page is.
 *
 * The page it renders on must not import the catalog itself — `Checkout.spec`
 * asserts that, so the pricing rules stay in one place — which is why this
 * takes an item and does its own lookups instead of being handed the figures.
 */
export function PlanInclusions({ item }: PlanInclusionsProps) {
  return item.kind === 'subscription' ? (
    <SubscriptionInclusions plan={item.plan} term={item.term} />
  ) : (
    <CreditInclusions />
  );
}

/*
 * `Omit<..., 'kind'>`: the discriminant has already done its job at the call
 * site, and requiring it again would mean passing `kind` back in just to
 * satisfy the type.
 */
function SubscriptionInclusions({
  plan,
  term,
}: Omit<Extract<CheckoutItem, { kind: 'subscription' }>, 'kind'>) {
  const details = planDetails(plan);
  /*
   * DERIVED, never typed. A saving printed as a literal becomes false on the
   * next price change, on the one page whose entire job is to be trusted about
   * money. `termSaving` returns null when the term is not actually cheaper, so
   * a zero or negative "discount" can never reach the badge below.
   */
  const saving = termSaving(plan, term);
  const note = unlimitedNote(plan);

  return (
    <section
      className="grid gap-(--space-3) rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) shadow-(--shadow-sm)"
      aria-labelledby="checkout-value-title"
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <span className="rounded-(--radius-full) bg-(image:--gradient-accent) px-(--space-3) py-[0.15rem] text-(length:--text-xs) font-bold tracking-(--tracking-caps) uppercase text-(--color-on-accent)">
          {details.name}
        </span>
        {saving && (
          <span className="rounded-(--radius-full) bg-(--color-success-weak) px-(--space-2) py-[0.15rem] text-(length:--text-xs) font-semibold text-(--color-success-ink)">
            {m.saving_vs_monthly({
              percent: Math.round(saving.saved_percent),
            })}
          </span>
        )}
        <span className="ml-auto text-(length:--text-sm) font-semibold text-(--color-text-muted)">
          {termLabel(term)}
        </span>
      </header>

      {/*
       * Who this is for, in the reader's own terms — the same positioning the
       * upgrade page used to get them here. Repeating it rather than inventing
       * a second pitch keeps one product describing itself one way.
       */}
      <p className="text-(length:--text-lg) font-semibold tracking-(--tracking-snug) text-pretty text-(--color-text)">
        {AUDIENCE[plan] ?? planTagline(plan)}
      </p>

      <div className="mt-(--space-2) grid gap-(--space-4) border-t border-(--color-border) pt-(--space-4)">
        <h2
          id="checkout-value-title"
          className="text-(length:--text-xs) font-bold tracking-(--tracking-caps) uppercase text-(--color-text-subtle)"
        >
          {INCLUDES_HEADING.subscription}
        </h2>
        <Inclusions lines={planIncludes(plan)} />
        {note && (
          <p className="text-(length:--text-sm)/[1.5] text-(--color-text)">
            {note}
          </p>
        )}
      </div>
    </section>
  );
}

function CreditInclusions() {
  return (
    <section
      className="grid gap-(--space-3) rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) shadow-(--shadow-sm)"
      aria-labelledby="checkout-value-title"
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <span className="rounded-(--radius-full) bg-(image:--gradient-accent) px-(--space-3) py-[0.15rem] text-(length:--text-xs) font-bold tracking-(--tracking-caps) uppercase text-(--color-on-accent)">
          {creditsName()}
        </span>
        <span className="ml-auto text-(length:--text-sm) font-semibold text-(--color-text-muted)">
          {m.one_time()}
        </span>
      </header>

      <p className="text-(length:--text-lg) font-semibold tracking-(--tracking-snug) text-pretty text-(--color-text)">
        {AUDIENCE['credits'] ?? planTagline('credits')}
      </p>

      <div className="mt-(--space-2) grid gap-(--space-4) border-t border-(--color-border) pt-(--space-4)">
        <h2
          id="checkout-value-title"
          className="text-(length:--text-xs) font-bold tracking-(--tracking-caps) uppercase text-(--color-text-subtle)"
        >
          {INCLUDES_HEADING.credits}
        </h2>
        <Inclusions lines={planIncludes('credits')} />
      </div>
    </section>
  );
}

/**
 * The list itself, in two columns where there is room.
 *
 * Seven near-identical bullets in one narrow column read as fine print; the
 * same seven in two columns read as a set of things you get. The stylesheet
 * decides how many columns — this only decides the order, which is the
 * catalog's.
 */
function Inclusions({ lines }: { lines: readonly string[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,17rem),1fr))] gap-x-(--space-5) gap-y-(--space-3) p-0 text-(length:--text-sm) text-(--color-text) [&_strong]:font-bold">
      {lines.map((line) => (
        <li
          key={line}
          className="grid grid-cols-[1.35rem_1fr] items-start gap-(--space-3) leading-[1.45]"
        >
          <IconCheck
            size={18}
            className="mt-[0.05em] box-content size-[0.8rem] rounded-(--radius-full) bg-(--color-accent-fixed) p-[0.27rem] text-(--color-accent-ink)"
          />
          {/* Brings the leading quantity forward. Presentational only — it
              changes what is bold, never a word. */}
          <span>
            <PlanLine text={line} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * A term's name, derived rather than mapped.
 *
 * Every id in `BILLING_TERMS` is a single lower-case word, so capitalising it
 * reproduces the summary's labels exactly. A second lookup table here would be
 * a place for the two surfaces to disagree about what "quarterly" is called.
 */
function termLabel(term: BillingTerm): string {
  return term.charAt(0).toUpperCase() + term.slice(1);
}
