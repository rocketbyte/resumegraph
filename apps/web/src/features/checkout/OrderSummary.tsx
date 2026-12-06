import { type ReactNode } from 'react';
import {
  CREDITS,
  creditsAmountCents,
  creditUnitPriceCents,
  discountedCents,
  discountItemOf,
  discountPercent,
  formatPrice,
  moreCreditsForTheSame,
  isValidCreditQuantity,
  orderedTerms,
  planDetails,
  type BillingTerm,
  type CheckoutItem,
  type DiscountTier,
} from '@resumegraph/core';
import { cn } from '@/lib/utils';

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
 * Every word the summary prints. The summary carries no message catalog of its
 * own, so the page passes its words in (`orderSummaryLabels.ts`); the English
 * defaults are what a caller that passes nothing gets.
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
  /**
   * The referral discount's row (#160), naming what it covers: the first
   * month, 3 months or year of a plan's term, or a credits order.
   */
  referralDiscount: (percent: number, term?: BillingTerm) => string;
  /** The coupon's row (#164): the whole price off. */
  coupon: string;
  freeNote: (plan: string) => string;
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
  referralDiscount: (percent, term) =>
    term === 'monthly'
      ? `Referral discount, first month (${percent}%)`
      : term === 'quarterly'
        ? `Referral discount, first 3 months (${percent}%)`
        : term === 'annual'
          ? `Referral discount, first year (${percent}%)`
          : `Referral discount (${percent}%)`,
  coupon: 'Coupon, free forever',
  freeNote: (plan) =>
    `No card needed. ${plan} stays free for as long as you keep your account.`,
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
  /**
   * The buyer is owed the referral discount on this purchase, at this tier
   * (#160). A tier, not an amount — the figure comes from `REFERRAL` and the
   * catalog like every other one here, and the server applies the same rule.
   */
  referralDiscount?: DiscountTier | null;
  /** A coupon made this plan free, forever (#164): nothing is charged. */
  free?: boolean;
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
  referralDiscount = null,
  free = false,
}: OrderSummaryProps) {
  const percent = referralDiscount
    ? discountPercent(discountItemOf(item), referralDiscount)
    : null;
  return (
    <section
      className="grid gap-(--space-3) rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) shadow-(--shadow-md)"
      aria-labelledby="order-summary-title"
    >
      {/*
       * `aria-labelledby` rather than `aria-label`: the name is now on screen,
       * and a visible heading plus an invisible one of the same text is two
       * names for one region.
       */}
      <h2
        id="order-summary-title"
        className="text-(length:--text-xs) font-bold tracking-(--tracking-caps) uppercase text-(--color-text-subtle)"
      >
        {t.title}
      </h2>
      {item.kind === 'subscription' ? (
        <SubscriptionLines
          plan={item.plan}
          term={item.term}
          t={t}
          percent={percent}
          free={free}
        />
      ) : (
        <CreditLines
          percent={percent}
          quantity={item.quantity}
          onQuantity={onQuantity}
          onPurchasable={onPurchasable}
          t={t}
        />
      )}
      {action && <div className="mt-(--space-2)">{action}</div>}
    </section>
  );
}

/** The discount's row: what comes off, stated before the total it changes. */
function DiscountRow({
  t,
  cents,
  percent,
  term,
}: {
  t: OrderSummaryLabels;
  cents: number;
  percent: number;
  /** The plan's term, so the row says which payment it takes off; none for credits. */
  term?: BillingTerm;
}) {
  return (
    <Row
      label={t.referralDiscount(percent, term)}
      value={`−${t.price(cents - discountedCents(cents, percent))}`}
      tone="accent"
    />
  );
}

function SubscriptionLines({
  plan,
  term,
  t,
  percent,
  free,
}: {
  t: OrderSummaryLabels;
  free: boolean;
  /** The referral discount's percentage, or null when none applies. */
  percent: number | null;
  plan: Extract<CheckoutItem, { kind: 'subscription' }>['plan'];
  term: BillingTerm;
}) {
  const details = orderedTerms(plan).find((t) => t.term === term)?.details;
  const name = planDetails(plan).name;

  // A term the plan does not offer is a caller error, not something to guess at.
  if (!details) {
    return (
      <p
        className="text-(length:--text-sm) text-(--color-text-muted)"
        role="status"
      >
        {t.unavailable(name)}
      </p>
    );
  }

  if (free) {
    return (
      <>
        <Row label={t.plan} value={name} />
        <Row
          label={t.coupon}
          value={`−${t.price(details.billed_cents)}`}
          tone="accent"
        />
        <Row label={t.chargedToday} value={t.price(0)} emphasis />
        <p className="text-(length:--text-xs) text-(--color-text-muted)">
          {t.freeNote(name)}
        </p>
      </>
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
      {percent !== null && (
        <DiscountRow
          t={t}
          cents={details.billed_cents}
          percent={percent}
          term={term}
        />
      )}
      <Row
        label={t.chargedToday}
        value={t.price(
          percent !== null
            ? discountedCents(details.billed_cents, percent)
            : details.billed_cents,
        )}
        emphasis
      />
      {/* Renewals are at the full price: only the first payment is discounted. */}
      <p className="text-(length:--text-xs) text-(--color-text-muted)">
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
  percent,
}: {
  t: OrderSummaryLabels;
  percent: number | null;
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

      <div className="flex items-center justify-between gap-(--space-3)">
        <label
          className="text-(length:--text-sm) text-(--color-text-muted)"
          htmlFor="order-qty"
        >
          {t.quantity}
        </label>
        <input
          id="order-qty"
          type="number"
          className="h-10 w-24 rounded-lg border border-(--color-border) bg-card px-(--space-3) text-right text-inherit tabular-nums shadow-xs aria-invalid:border-(--color-danger)"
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
        <>
          {percent !== null && (
            <DiscountRow t={t} cents={total} percent={percent} />
          )}
          <Row
            label={t.total}
            value={t.price(
              percent !== null ? discountedCents(total, percent) : total,
            )}
            emphasis
          />
        </>
      ) : (
        /*
         * Refused, never clamped. Clamping would show — and then charge — a
         * total for a quantity the buyer never named.
         */
        <p
          id="order-qty-error"
          className="text-(length:--text-sm) text-(--color-danger)"
          role="status"
        >
          {t.quantityRange(CREDITS.min_quantity, CREDITS.max_quantity)}
        </p>
      )}

      {more !== null && (
        <p
          className="text-(length:--text-xs) text-(--color-text-muted)"
          role="status"
        >
          {t.moreForSame(more, t.price(total))}{' '}
          {onQuantity && (
            <button
              type="button"
              className="cursor-pointer p-0 font-semibold text-(--color-accent) underline underline-offset-2"
              onClick={() => change(more)}
            >
              {t.takeMore(more)}
            </button>
          )}
        </p>
      )}

      <p className="text-(length:--text-xs) text-(--color-text-muted)">
        {t.creditsNote(t.grants)}
      </p>
    </>
  );
}

function Row({
  label,
  value,
  emphasis,
  tone,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
  tone?: 'accent';
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-(--space-4) text-(length:--text-sm)',
        emphasis &&
          'border-t border-(--color-border) pt-(--space-3) text-(length:--text-base)',
      )}
    >
      <span
        className={cn(
          'text-(--color-text-muted)',
          emphasis && 'font-bold text-(--color-text)',
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          'text-right font-semibold text-(--color-text) tabular-nums',
          tone === 'accent' && 'text-(--color-accent-ink)',
          emphasis &&
            'text-(length:--text-xl) font-bold tracking-(--tracking-tight)',
        )}
      >
        {value}
      </span>
    </div>
  );
}
