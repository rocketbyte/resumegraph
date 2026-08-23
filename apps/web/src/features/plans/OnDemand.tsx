import {
  CREDITS,
  creditBreakEvenQuantity,
  creditsAmountCents,
  formatPrice,
  orderedTerms,
  planDetails,
  type BillingTerm,
  type PlanId,
} from '@cvgs/core';

export interface OnDemandProps {
  quantity: number;
  onQuantity: (quantity: number) => void;
  /** The plan compared against, for the break-even message. */
  plan: PlanId;
  term: BillingTerm;
  /**
   * Offers the subscription when it would cost less. OPTIONAL: where the paid
   * card is already on screen beside this one, the offer is the message itself
   * and a button would only point at something the buyer can already see.
   */
  onChooseSubscription?: () => void;
}

/**
 * Buy exactly as many resumes as you need.
 *
 * "I only need one resume" is the single largest reason a job seeker bounces off
 * a subscription, and this is the answer to it. The buyer names a number rather
 * than picking from bundles we guessed at, and the total is on screen the whole
 * time.
 */
export function OnDemand({
  quantity,
  onQuantity,
  plan,
  term,
  onChooseSubscription,
}: OnDemandProps) {
  const total = creditsAmountCents(quantity);
  const breakEven = creditBreakEvenQuantity(plan, term) ?? Infinity;
  const perMonth = orderedTerms(plan).find((t) => t.term === term)?.details
    .per_month_cents;

  /*
   * The honest comparison, in BOTH directions.
   *
   * Above the break-even the subscription costs less and the page says so —
   * a buyer who works that out for themselves does not just churn, they stop
   * believing the rest of the page. Below it, on demand genuinely is cheaper
   * and the page must not claim otherwise.
   */
  const subscriptionIsCheaper = quantity > breakEven;

  return (
    <div className="plan__ondemand">
      <p className="plan__price">
        <span className="plan__amount">
          {formatPrice(CREDITS.unit_price_cents)}
        </span>
        <span className="plan__cadence">per resume</span>
      </p>

      <label className="plan__qty-label" htmlFor="ondemand-qty">
        How many resumes do you need?
      </label>

      <div className="plan__qty">
        <input
          id="ondemand-qty"
          type="range"
          className="plan__slider"
          min={CREDITS.min_quantity}
          max={CREDITS.max_quantity}
          step={1}
          value={quantity}
          /* The total, not the bare number: a slider position is not a price. */
          aria-valuetext={`${quantity} resumes, ${formatPrice(total)} total`}
          onChange={(e) => onQuantity(Number(e.target.value))}
        />
        {/*
         * A paired number field, because a slider alone means only steady-handed
         * mouse users can buy 47 credits.
         */}
        <input
          type="number"
          className="plan__qty-input"
          aria-label="Number of resumes"
          min={CREDITS.min_quantity}
          max={CREDITS.max_quantity}
          value={quantity}
          onChange={(e) => onQuantity(Number(e.target.value))}
        />
      </div>

      <p className="plan__total">
        <strong>{formatPrice(total)}</strong> for {quantity} resumes
        <span className="muted"> — {quantity} credits</span>
      </p>

      {/* Stated where the buyer meets it, rather than refusing without saying why. */}
      <p className="muted plan__qty-min">
        Minimum {CREDITS.min_quantity} resumes. {CREDITS.grants}, and credits
        are used only after your monthly allowance runs out. They never expire.
      </p>

      {subscriptionIsCheaper && (
        <div className="plan__breakeven" role="status">
          <p>
            At {quantity} resumes a month, {planDetails(plan).name} costs less —{' '}
            {perMonth !== undefined && formatPrice(perMonth)}/mo for{' '}
            {planDetails(plan).limit} resumes.
          </p>
          {onChooseSubscription && (
            <button
              type="button"
              className="ui-btn ui-btn--secondary ui-btn--sm"
              onClick={onChooseSubscription}
            >
              Compare {planDetails(plan).name}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
