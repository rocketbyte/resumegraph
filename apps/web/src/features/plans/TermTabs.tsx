import { useRef } from 'react';
import {
  BILLING_TERMS,
  orderedTerms,
  type BillingTerm,
  type PlanId,
} from '@resumegraph/core';
import { formatMoney } from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';

export interface TermTabsProps {
  plan: PlanId;
  selected: BillingTerm;
  onSelect: (term: BillingTerm) => void;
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
export function TermTabs({ plan, selected, onSelect }: TermTabsProps) {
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
      className="plan__terms"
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
          className={`plan__term${tab.active ? ' plan__term--on' : ''}`}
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
}

/**
 * The price of one term: the per-month rate AND what is actually billed.
 *
 * Both, always, adjacent, at a size difference that does not hide one of them.
 * Quoting $20.95/mo for a plan that charges $251.40 today is the most common
 * pricing-page deception, and it works right up until the bank notification.
 */
export function TermPrice({ plan, term }: TermPriceProps) {
  const details = orderedTerms(plan).find((t) => t.term === term)?.details;
  if (!details) return null;

  return (
    <div className="plan__pricing">
      <p className="plan__price">
        <span className="plan__amount">
          {formatMoney(details.per_month_cents)}
        </span>
        <span className="plan__cadence">{m.plans_per_month_short()}</span>
      </p>

      {/* Not a footnote. This is the number that appears on the statement. */}
      <p className="plan__billed">
        {m.plans_billed_every({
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
