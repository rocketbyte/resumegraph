import { useRef } from 'react';
import {
  BILLING_TERMS,
  orderedTerms,
  type BillingTerm,
  type PlanId,
} from '@resumegraph/core';
import { formatMoney } from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';
import { cn } from '@/lib/utils';

export interface TermTabsProps {
  plan: PlanId;
  selected: BillingTerm;
  onSelect: (term: BillingTerm) => void;
  /** The featured card's track takes the accent's tint. */
  featured?: boolean;
}

const LABELS: Record<BillingTerm, () => string> = {
  monthly: m.order_term_monthly,
  quarterly: m.order_term_quarterly,
  annual: m.order_term_annual,
};

/**
 * The billing terms, as a real tablist.
 *
 * Every term is equally reachable and equally styled. Nothing is hidden behind
 * an extra click and nothing is greyed out as the wrong answer — the nudge in
 * this design is which term is pre-selected, and that is as far as it goes.
 */
export function TermTabs({
  plan,
  selected,
  onSelect,
  featured,
}: TermTabsProps) {
  const terms = orderedTerms(plan);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  /*
   * Terms only. Buying outright is no longer one of these: it is not a billing
   * period, and sitting it in a row labelled "Billing period" made a way of
   * paying look like a fourth cadence. It has its own card now.
   */
  const all = terms.map(({ term }) => ({
    key: term,
    label: LABELS[term](),
    active: selected === term,
    pick: () => onSelect(term),
  }));

  /* Roving arrow keys are what makes this a tablist rather than buttons in a row. */
  function onKeyDown(e: React.KeyboardEvent, index: number): void {
    const delta = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + all.length) % all.length;
    all[next].pick();
    refs.current[next]?.focus();
  }

  return (
    <div
      className={cn(
        'flex gap-(--space-1) overflow-x-auto rounded-(--radius-full) border border-(--color-border) bg-(--color-surface-2) p-(--space-1)',
        featured &&
          'bg-[color-mix(in_srgb,var(--color-accent)_10%,transparent)]',
      )}
      role="tablist"
      aria-label={m.plans_billing_period()}
    >
      {all.map((tab, i) => (
        <button
          key={tab.key}
          ref={(el) => {
            refs.current[i] = el;
          }}
          type="button"
          role="tab"
          aria-selected={tab.active}
          tabIndex={tab.active ? 0 : -1}
          className={cn(
            'flex-1 cursor-pointer rounded-(--radius-full) bg-transparent px-(--space-1) py-[0.4rem] text-center text-(length:--text-xs) whitespace-nowrap text-(--color-text-muted) transition-[background-color,color] duration-140 ease-[ease] motion-reduce:transition-none',
            tab.active &&
              'bg-(--color-accent) font-semibold text-(--color-on-accent)',
          )}
          onClick={tab.pick}
          onKeyDown={(e) => onKeyDown(e, i)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export interface TermPriceProps {
  plan: PlanId;
  term: BillingTerm;
  /** The first payment at the referral price (#160), when the buyer has one. */
  referral?: { percent: number; cents: number } | null;
}

/**
 * The price of one term: the per-month rate AND what is actually billed.
 *
 * Both, always, adjacent, at a size difference that does not hide one of them.
 * Quoting $20.95/mo for a plan that charges $251.40 today is the most common
 * pricing-page deception, and it works right up until the bank notification.
 *
 * With a referral discount the rate shown is the first payment's, beside the
 * catalog rate struck through, and the billed line says what the first payment
 * is and what every renewal after it costs — the discount is on one payment,
 * and the reader is told so in numbers rather than fine print.
 */
export function TermPrice({ plan, term, referral = null }: TermPriceProps) {
  const details = orderedTerms(plan).find((t) => t.term === term)?.details;
  if (!details) return null;
  const perMonth = referral
    ? Math.round(referral.cents / details.months)
    : details.per_month_cents;

  return (
    <div className="grid gap-(--space-1)">
      <p className="flex flex-wrap items-baseline gap-(--space-2)">
        {referral && (
          <s className="text-(length:--text-lg) text-(--color-text-subtle)">
            <span className="sr-only">{m.plans_price_was()}</span>
            {formatMoney(details.per_month_cents)}
          </s>
        )}
        <span className="text-(length:--text-2xl) leading-(--leading-tight) font-bold tracking-[-0.03em]">
          {formatMoney(perMonth)}
        </span>
        <span className="text-(length:--text-sm) text-(--color-text-muted)">
          {m.plans_per_month_short()}
        </span>
      </p>

      {/* Not a footnote. This is the number that appears on the statement. */}
      <p className="text-(length:--text-sm) text-(--color-text-muted)">
        {referral
          ? m.plans_referral_billed({
              price: formatMoney(referral.cents),
              full: formatMoney(details.billed_cents),
              months: details.months,
            })
          : m.plans_billed_every({
              price: formatMoney(details.billed_cents),
              months: details.months,
            })}
      </p>
      {/*
       * The saving is NOT repeated here. It moved to a chip beside the plan
       * name, where the card's two badges share one slot — stating it twice
       * would put two "Save …" strings on one card, each derived from the same
       * figure, and give a reader two chances to read the smaller one.
       */}
    </div>
  );
}

export { BILLING_TERMS };
