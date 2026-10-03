import {
  planDetails,
  termSaving,
  type BillingTerm,
  type CheckoutItem,
} from '@cvgs/core';
import { Icon } from '../../ui/index.js';
import { PlanLine } from '../plans/PlanLine.js';
import { AUDIENCE } from '../plans/upgradeCopy.js';
import {
  creditsName,
  planIncludes,
  planTagline,
} from '../../i18n/core-text.js';
import { INCLUDES_HEADING } from './checkoutCopy.js';
import { m } from '../../i18n/index.js';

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
 * It lives in `apps/web` rather than in `libs/ui-billing` on purpose. The
 * summary in that library is deliberately figure-only: it is the component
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

  return (
    <section className="checkout-value" aria-labelledby="checkout-value-title">
      <header className="checkout-value__head">
        <span className="checkout-value__plan">{details.name}</span>
        {saving && (
          <span className="checkout-value__saving">
            {m.saving_vs_monthly({
              percent: Math.round(saving.saved_percent),
            })}
          </span>
        )}
        <span className="checkout-value__term">{termLabel(term)}</span>
      </header>

      {/*
       * Who this is for, in the reader's own terms — the same positioning the
       * upgrade page used to get them here. Repeating it rather than inventing
       * a second pitch keeps one product describing itself one way.
       */}
      <p className="checkout-value__audience">
        {AUDIENCE[plan] ?? planTagline(plan)}
      </p>

      <div className="checkout-value__body">
        <h2 id="checkout-value-title" className="checkout-value__title">
          {INCLUDES_HEADING.subscription}
        </h2>
        <Inclusions lines={planIncludes(plan)} />
      </div>
    </section>
  );
}

function CreditInclusions() {
  return (
    <section className="checkout-value" aria-labelledby="checkout-value-title">
      <header className="checkout-value__head">
        <span className="checkout-value__plan">{creditsName()}</span>
        <span className="checkout-value__term">{m.one_time()}</span>
      </header>

      <p className="checkout-value__audience">
        {AUDIENCE['credits'] ?? planTagline('credits')}
      </p>

      <div className="checkout-value__body">
        <h2 id="checkout-value-title" className="checkout-value__title">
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
    <ul className="checkout-value__list">
      {lines.map((line) => (
        <li key={line}>
          <Icon name="check" size={18} />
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
