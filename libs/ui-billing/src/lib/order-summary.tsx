import { type ReactNode } from 'react';
import {
  CREDITS,
  creditsAmountCents,
  creditUnitPriceCents,
  formatPrice,
  moreCreditsForTheSame,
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

const TERM_CADENCE: Record<BillingTerm, string> = {
  monthly: 'every month',
  quarterly: 'every 3 months',
  annual: 'every 12 months',
};

/**
 * Every word the summary prints. The library is shared and carries no catalog
 * of its own, so a surface that speaks another language passes its words in;
 * the English defaults are what a surface that passes nothing gets.
 */
export interface OrderSummaryLabels {
  title: string;
  plan: string;
  billingPeriod: string;
  rate: string;
  chargedToday: string;
  item: string;
  quantity: string;
  unitPrice: string;
  total: string;
  /** What one on-demand credit buys. */
  grants: string;
  term: (term: BillingTerm) => string;
  perMonth: (price: string) => string;
  renews: (price: string, term: BillingTerm) => string;
  unavailable: (plan: string) => string;
  quantityRange: (min: number, max: number) => string;
  creditsNote: (grants: string) => string;
  /** A larger quantity costs the same as the one chosen. */
  moreForSame: (count: number, price: string) => string;
  takeMore: (count: number) => string;
  price: (cents: number) => string;
}

export const ORDER_SUMMARY_LABELS: OrderSummaryLabels = {
  title: 'Order summary',
  plan: 'Plan',
  billingPeriod: 'Billing period',
  rate: 'Rate',
  chargedToday: 'Charged today',
  item: 'Item',
  quantity: 'How many resumes?',
  unitPrice: 'Unit price',
  total: 'Total',
  grants: CREDITS.grants,
  term: (term) => TERM_LABELS[term],
  perMonth: (price) => `${price} / month`,
  renews: (price, term) =>
    `Then ${price} ${TERM_CADENCE[term]} until you cancel.`,
  unavailable: (plan) => `${plan} is not offered on that billing period.`,
  quantityRange: (min, max) => `Choose between ${min} and ${max} resumes.`,
  creditsNote: (grants) =>
    `${grants}. Credits are used only after your monthly allowance runs out, and they never expire.`,
  moreForSame: (count, price) => `${count} resumes cost the same: ${price}.`,
  takeMore: (count) => `Get ${count} instead`,
  price: (cents) => formatPrice(cents),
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
  labels?: OrderSummaryLabels;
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
  labels: t = ORDER_SUMMARY_LABELS,
}: OrderSummaryProps) {
  return (
    <section className="order-summary" aria-labelledby="order-summary-title">
      {/*
       * `aria-labelledby` rather than `aria-label`: the name is now on screen,
       * and a visible heading plus an invisible one of the same text is two
       * names for one region.
       */}
      <h2 id="order-summary-title" className="order-summary__title">
        {t.title}
      </h2>
      {item.kind === 'subscription' ? (
        <SubscriptionLines plan={item.plan} term={item.term} t={t} />
      ) : (
        <CreditLines
          quantity={item.quantity}
          onQuantity={onQuantity}
          onPurchasable={onPurchasable}
          t={t}
        />
      )}
      {action && <div className="order-summary__action">{action}</div>}
    </section>
  );
}

function SubscriptionLines({
  plan,
  term,
  t,
}: {
  t: OrderSummaryLabels;
  plan: Extract<CheckoutItem, { kind: 'subscription' }>['plan'];
  term: BillingTerm;
}) {
  const details = orderedTerms(plan).find((t) => t.term === term)?.details;
  const name = planDetails(plan).name;

  // A term the plan does not offer is a caller error, not something to guess at.
  if (!details) {
    return (
      <p className="order-summary__unavailable" role="status">
        {t.unavailable(name)}
      </p>
    );
  }

  return (
    <>
      <Row label={t.plan} value={name} />
      <Row label={t.billingPeriod} value={t.term(term)} />
      <Row
        label={t.rate}
        value={t.perMonth(t.price(details.per_month_cents))}
      />
      {/*
       * The number that appears on the statement, at the same size as the rate
       * above it. Not a footnote — see the component doc.
       */}
      <Row
        label={t.chargedToday}
        value={t.price(details.billed_cents)}
        emphasis
      />
      <p className="order-summary__note">
        {t.renews(t.price(details.billed_cents), term)}
      </p>
    </>
  );
}

function CreditLines({
  quantity,
  onQuantity,
  onPurchasable,
  t,
}: {
  t: OrderSummaryLabels;
  quantity: number;
  onQuantity?: (quantity: number) => void;
  onPurchasable?: (purchasable: boolean) => void;
}) {
  const valid = isValidCreditQuantity(quantity);
  // Derived from the catalog on every render, so a quantity change cannot leave
  // a stale total on screen for even one frame.
  const total = creditsAmountCents(quantity);
  const more = valid ? moreCreditsForTheSame(quantity) : null;

  function change(next: number) {
    onQuantity?.(next);
    onPurchasable?.(isValidCreditQuantity(next));
  }

  return (
    <>
      <Row label={t.item} value={t.grants} />

      <div className="order-summary__qty">
        <label className="order-summary__qty-label" htmlFor="order-qty">
          {t.quantity}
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

      <Row
        label={t.unitPrice}
        value={t.price(
          creditUnitPriceCents(valid ? quantity : CREDITS.min_quantity),
        )}
      />

      {valid ? (
        <Row label={t.total} value={t.price(total)} emphasis />
      ) : (
        /*
         * Refused, never clamped. Clamping would show — and then charge — a
         * total for a quantity the buyer never named.
         */
        <p id="order-qty-error" className="order-summary__error" role="status">
          {t.quantityRange(CREDITS.min_quantity, CREDITS.max_quantity)}
        </p>
      )}

      {more !== null && (
        <p className="order-summary__note" role="status">
          {t.moreForSame(more, t.price(total))}{' '}
          {onQuantity && (
            <button
              type="button"
              className="order-summary__more"
              onClick={() => change(more)}
            >
              {t.takeMore(more)}
            </button>
          )}
        </p>
      )}

      <p className="order-summary__note">{t.creditsNote(t.grants)}</p>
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
