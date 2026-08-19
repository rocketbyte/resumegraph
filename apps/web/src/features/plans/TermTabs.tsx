import { useRef } from 'react';
import {
  BILLING_TERMS,
  formatPrice,
  orderedTerms,
  termSaving,
  type BillingTerm,
  type PlanId,
} from '@cvgs/core';

export interface TermTabsProps {
  plan: PlanId;
  selected: BillingTerm;
  onSelect: (term: BillingTerm) => void;
  /** The on-demand option sits in the same row — it is a way to pay, not a plan. */
  onDemandSelected?: boolean;
  onSelectOnDemand?: () => void;
}

const LABELS: Record<BillingTerm, string> = {
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual',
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
  onDemandSelected = false,
  onSelectOnDemand,
}: TermTabsProps) {
  const terms = orderedTerms(plan);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  /** All tabs including On demand, so arrow keys traverse the whole row. */
  const all: { key: string; label: string; active: boolean; pick: () => void }[] =
    [
      ...terms.map(({ term }) => ({
        key: term,
        label: LABELS[term],
        active: !onDemandSelected && selected === term,
        pick: () => onSelect(term),
      })),
      ...(onSelectOnDemand
        ? [
            {
              key: 'on-demand',
              label: 'On demand',
              active: onDemandSelected,
              pick: onSelectOnDemand,
            },
          ]
        : []),
    ];

  /* Roving arrow keys are what makes this a tablist rather than buttons in a row. */
  function onKeyDown(e: React.KeyboardEvent, index: number): void {
    const delta =
      e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const next = (index + delta + all.length) % all.length;
    all[next].pick();
    refs.current[next]?.focus();
  }

  return (
    <div className="plan__terms" role="tablist" aria-label="Billing period">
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

  const saving = termSaving(plan, term);
  const every =
    details.months === 1 ? 'month' : `${details.months} months`;

  return (
    <div className="plan__pricing">
      <p className="plan__price">
        <span className="plan__amount">
          {formatPrice(details.per_month_cents)}
        </span>
        <span className="plan__cadence">/mo</span>
      </p>

      {/* Not a footnote. This is the number that appears on the statement. */}
      <p className="plan__billed">
        {formatPrice(details.billed_cents)} billed every {every}
      </p>

      {saving && (
        /* Derived, never typed — a price change cannot leave a false claim. */
        <p className="plan__saving">
          Save {formatPrice(saving.saved_cents)} ({saving.saved_percent.toFixed(0)}
          %) against paying monthly
        </p>
      )}
    </div>
  );
}

export { BILLING_TERMS };
