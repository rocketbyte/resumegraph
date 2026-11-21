import {
  CREDITS,
  creditBreakEvenQuantity,
  creditsAmountCents,
  creditUnitPriceCents,
  moreCreditsForTheSame,
  orderedTerms,
  planDetails,
  type BillingTerm,
  type PlanId,
} from '@resumegraph/core';
import { creditGrants, formatMoney } from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';
import { buttonVariants } from '@/components/ui/button';
import { percentText } from '../referral/format.js';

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
  /** The total at the referral price (#160), when the buyer has one. */
  referral?: { percent: number; cents: number } | null;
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
  referral = null,
}: OnDemandProps) {
  const total = creditsAmountCents(quantity);
  const more = moreCreditsForTheSame(quantity);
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
    <div className="grid gap-(--space-3)">
      <p className="flex items-baseline gap-(--space-2)">
        <span className="text-(length:--text-2xl) leading-(--leading-tight) font-bold tracking-[-0.03em]">
          {formatMoney(creditUnitPriceCents(quantity))}
        </span>
        <span className="text-(length:--text-sm) text-(--color-text-muted)">
          {m.plans_per_resume()}
        </span>
      </p>
      {/* Every band up front, so the cheaper price is known before it is reached. */}
      <p className="text-(--color-text-muted) text-(length:--text-xs)">
        {m.plans_volume_bands({
          bands: CREDITS.bands
            .map((b) =>
              m.plans_volume_band({
                price: formatMoney(b.unit_price_cents),
                from: b.from,
              }),
            )
            .join(' · '),
        })}
      </p>

      {/*
       * The control, boxed.
       *
       * A sunken panel rather than three loose rows: the number, the slider and
       * the running total are ONE instrument, and the buyer needs to see that
       * moving any part of it moves the price. Loose in the card they read as
       * three unrelated facts, and the total stopped looking like a consequence
       * of the number above it.
       */}
      <div className="grid gap-(--space-2) rounded-lg border border-(--color-border) bg-(--color-canvas-sunken) p-(--space-3)">
        <div className="flex items-center justify-between gap-(--space-3)">
          <label
            className="text-(length:--text-sm) text-(--color-text-muted)"
            htmlFor="ondemand-qty-num"
          >
            {m.plans_how_many()}
          </label>
          {/*
           * A paired number field, because a slider alone means only
           * steady-handed mouse users can buy 47 credits.
           */}
          <input
            id="ondemand-qty-num"
            type="number"
            className="h-10 w-[4.75rem] rounded-lg border border-(--color-border) bg-card px-(--space-2) text-center font-semibold text-inherit shadow-xs"
            aria-label={m.plans_number_of_resumes()}
            min={CREDITS.min_quantity}
            max={CREDITS.max_quantity}
            value={quantity}
            onChange={(e) => onQuantity(Number(e.target.value))}
          />
        </div>

        <input
          id="ondemand-qty"
          type="range"
          className="w-full min-w-0 flex-1 accent-(--color-accent)"
          aria-label={m.plans_how_many_slider()}
          min={CREDITS.min_quantity}
          max={CREDITS.max_quantity}
          /*
           * `step={1}`, NOT the coarse step a slider invites. The catalog
           * accepts any integer in range and the number field beside this can
           * express one, so snapping the slider to tens would make a quantity
           * reachable by typing but not by dragging.
           */
          step={1}
          value={quantity}
          /* The total, not the bare number: a slider position is not a price. */
          aria-valuetext={m.plans_qty_valuetext({
            count: quantity,
            total: formatMoney(referral?.cents ?? total),
          })}
          onChange={(e) => onQuantity(Number(e.target.value))}
        />

        <p className="flex flex-wrap items-baseline gap-(--space-2) text-(length:--text-sm)">
          {referral && (
            <s className="text-(--color-text-subtle)">
              <span className="sr-only">{m.plans_price_was()}</span>
              {formatMoney(total)}
            </s>
          )}
          <strong className="text-(length:--text-lg) font-bold tracking-(--tracking-tight) text-(--color-text)">
            {formatMoney(referral?.cents ?? total)}
          </strong>
          <span className="text-(length:--text-xs) text-(--color-text-muted)">
            {m.plans_total_for({ count: quantity })}
            {/*
             * The unit named as well as the friendly noun. "Resumes" is what
             * the buyer is thinking about; "credits" is what the meter spends
             * and what the account screen will call the balance, so a buyer
             * who later reads "7 credits left" can tell it is the same thing.
             */}
            <span className="text-(--color-text-muted)">
              {m.plans_total_credits({ count: quantity })}
            </span>
          </span>
        </p>
        {referral && (
          <p className="text-(length:--text-xs) font-semibold text-(--color-success-ink)">
            {m.plans_referral_credits({
              percent: percentText(referral.percent),
            })}
          </p>
        )}
      </div>

      {/*
       * The calculator's own note, under the control that enforces it.
       *
       * Deliberately fuller than a bare "Minimum 10 resumes": what a credit
       * buys, when it is spent, and that it does not expire are the three
       * things a buyer needs before naming a number, and stating the floor
       * without them refuses a quantity without saying why.
       */}
      <p className="text-(--color-text-muted) text-(length:--text-xs)">
        {m.plans_qty_min({ min: CREDITS.min_quantity, grants: creditGrants() })}
      </p>

      {more !== null && (
        <div
          className="grid justify-items-start gap-(--space-2) rounded-(--radius-md) border border-(--color-border) bg-(--color-surface) p-(--space-3) text-(length:--text-sm)"
          role="status"
        >
          <p>
            {m.plans_more_for_same({ count: more, total: formatMoney(total) })}
          </p>
          <button
            type="button"
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
            onClick={() => onQuantity(more)}
          >
            {m.plans_take_more({ count: more })}
          </button>
        </div>
      )}

      {subscriptionIsCheaper && (
        <div
          className="grid justify-items-start gap-(--space-2) rounded-(--radius-md) border border-(--color-border) bg-(--color-surface) p-(--space-3) text-(length:--text-sm)"
          role="status"
        >
          <p>
            {m.plans_breakeven({
              count: quantity,
              plan: planDetails(plan).name,
              price: perMonth !== undefined ? formatMoney(perMonth) : '',
              limit: planDetails(plan).limit,
            })}
          </p>
          {onChooseSubscription && (
            <button
              type="button"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
              onClick={onChooseSubscription}
            >
              {m.plans_compare({ plan: planDetails(plan).name })}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
