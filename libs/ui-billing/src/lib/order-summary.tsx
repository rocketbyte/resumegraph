import { type ReactNode } from 'react';
import {
  CREDITS,
  creditsAmountCents,
  formatPrice,
  isValidCreditQuantity,
  orderedTerms,
  planDetails,
  type BillingTerm,
  type CheckoutItem,
} from '@cvgs/core';
import './order-summary.css';

const TERM_LABELS: Record<BillingTerm, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual',
};

/** How often the term bills, in words, for the sentence that states the charge. */
const TERM_CADENCE: Record<BillingTerm, string> = {
  monthly: 'every month',
  quarterly: 'every 3 months',
  annual: 'every 12 months',
};

export interface OrderSummaryProps {
  /**
   * What is being bought. A catalog selection and nothing else — deliberately
   * the same `CheckoutItem` the API takes, so a summary cannot describe
   * something a checkout could not start.
   *
   * There is no price, total, saving or currency prop, and there must never be
   * one: every figure below is derived from the catalog. A caller that could
   * pass a number could pass a wrong one, and this is the component whose whole
   * job is to be trusted about money.
   */
  item: CheckoutItem;
  /** Receives the new quantity when the buyer edits an on-demand purchase. */
  onQuantity?: (quantity: number) => void;
  /**
   * Whether the current selection can be paid for. Reported rather than
   * enforced here: the component knows the catalog's bounds, the surface owns
   * the payment control.
   */
  onPurchasable?: (purchasable: boolean) => void;
  /**
   * What pressing the button does. The component renders what a selection IS;
   * the surface supplies what acting on it DOES, so a page with no session
   * renders the same summary as one that can take a payment.
   */
  action?: ReactNode;
}

/**
 * What the buyer is about to pay for, and what it will actually cost.
 *
 * Two shapes over one catalog: a subscription, or an on-demand quantity the
 * buyer can still change. Both state the amount that leaves a bank account, at
 * the same weight as any rate beside it — quoting $22.95/mo for a plan that
 * charges $68.85 today is the deception this component exists to not commit.
 */
export function OrderSummary({
  item,
  onQuantity,
  onPurchasable,
  action,
}: OrderSummaryProps) {
  return (
    <section className="order-summary" aria-labelledby="order-summary-title">
      {/*
       * `aria-labelledby` rather than `aria-label`: the name is now on screen,
       * and a visible heading plus an invisible one of the same text is two
       * names for one region.
       */}
      <h2 id="order-summary-title" className="order-summary__title">
        Order summary
      </h2>
      {item.kind === 'subscription' ? (
        <SubscriptionLines plan={item.plan} term={item.term} />
      ) : (
        <CreditLines
          quantity={item.quantity}
          onQuantity={onQuantity}
          onPurchasable={onPurchasable}
        />
      )}
      {action && <div className="order-summary__action">{action}</div>}
    </section>
  );
}

function SubscriptionLines({
  plan,
  term,
}: {
  plan: Extract<CheckoutItem, { kind: 'subscription' }>['plan'];
  term: BillingTerm;
}) {
  const details = orderedTerms(plan).find((t) => t.term === term)?.details;
  const name = planDetails(plan).name;

  // A term the plan does not offer is a caller error, not something to guess at.
  if (!details) {
    return (
      <p className="order-summary__unavailable" role="status">
        {name} is not offered on that billing period.
      </p>
    );
  }

  return (
    <>
      <Row label="Plan" value={name} />
      <Row label="Billing period" value={TERM_LABELS[term]} />
      <Row
        label="Rate"
        value={`${formatPrice(details.per_month_cents)} / month`}
      />
      {/*
       * The number that appears on the statement, at the same size as the rate
       * above it. Not a footnote — see the component doc.
       */}
      <Row
        label="Charged today"
        value={formatPrice(details.billed_cents)}
        emphasis
      />
      <p className="order-summary__note">
        Then {formatPrice(details.billed_cents)} {TERM_CADENCE[term]} until you
        cancel.
      </p>
    </>
  );
}

function CreditLines({
  quantity,
  onQuantity,
  onPurchasable,
}: {
  quantity: number;
  onQuantity?: (quantity: number) => void;
  onPurchasable?: (purchasable: boolean) => void;
}) {
  const valid = isValidCreditQuantity(quantity);
  // Derived from the catalog on every render, so a quantity change cannot leave
  // a stale total on screen for even one frame.
  const total = creditsAmountCents(quantity);

  function change(next: number) {
    onQuantity?.(next);
    onPurchasable?.(isValidCreditQuantity(next));
  }

  return (
    <>
      <Row label="Item" value={CREDITS.grants} />

      <div className="order-summary__qty">
        <label className="order-summary__qty-label" htmlFor="order-qty">
          How many resumes?
        </label>
        <input
          id="order-qty"
          type="number"
          className="order-summary__qty-input"
          min={CREDITS.min_quantity}
          max={CREDITS.max_quantity}
          step={1}
          value={Number.isFinite(quantity) ? quantity : ''}
          aria-invalid={!valid}
          aria-describedby={valid ? undefined : 'order-qty-error'}
          onChange={(e) => change(Number(e.target.value))}
        />
      </div>

      <Row label="Unit price" value={formatPrice(CREDITS.unit_price_cents)} />

      {valid ? (
        <Row label="Total" value={formatPrice(total)} emphasis />
      ) : (
        /*
         * Refused, never clamped. Clamping would show — and then charge — a
         * total for a quantity the buyer never named.
         */
        <p id="order-qty-error" className="order-summary__error" role="status">
          Choose between {CREDITS.min_quantity} and {CREDITS.max_quantity}{' '}
          resumes.
        </p>
      )}

      <p className="order-summary__note">
        {CREDITS.grants}. Credits are used only after your monthly allowance
        runs out, and they never expire.
      </p>
    </>
  );
}

function Row({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
}) {
  return (
    <div
      className={`order-summary__row${
        emphasis ? ' order-summary__row--emphasis' : ''
      }`}
    >
      <span className="order-summary__label">{label}</span>
      <span className="order-summary__value">{value}</span>
    </div>
  );
}
