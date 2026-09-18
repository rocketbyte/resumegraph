import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CREDITS,
  defaultTerm,
  offeredPlans,
  parseCheckoutIntent,
  planDetails,
  planTerms,
  type BillingTerm,
  type CheckoutItem,
  type UsageView,
} from '@cvgs/core';
import { checkoutPath } from '../features/plans/checkoutPath.js';
import { CreditsCard } from '../features/plans/CreditsCard.js';
import { PlanCard } from '../features/plans/PlanCard.js';
import '../features/plans/plans.css';

export interface PlansProps {
  /** The caller's plan and credits. `null` while it is still loading. */
  usage: UsageView | null;
  /** True when the entitlement lookup failed; prices still render regardless. */
  usageError?: boolean;
  onRetryUsage?: () => void;
  /** Injected for tests; the navigation to the checkout page. */
  navigate?: (path: string) => void;
  /** Moves the held subscription onto another term; see `PlanCard`. */
  onSwitchTerm?: (term: BillingTerm) => Promise<void>;
}

/**
 * The one place the catalog is presented for a decision — a PAGE, not a modal.
 *
 * #26 was right that there must be exactly one surface. It was wrong that a
 * dialog could be it: the screen where money is decided needs an address that
 * can be linked from an ad, shared in a thread, and read by a crawler, and a
 * dialog cannot have one.
 *
 * What #26 established is kept intact — one surface, catalog-driven order and
 * emphasis, the current plan marked and not purchasable, and no second list of
 * the same plans anywhere else in the app.
 *
 * The address SELECTS and never buys. `?plan=pro&term=annual` opens this page
 * with that card and tab chosen; the buyer presses the button. A URL that
 * redirects somebody to a payment provider is not a thing a link should be able
 * to do to them.
 */
export function Plans({
  usage,
  usageError,
  onRetryUsage,
  navigate = (path) => {
    window.location.href = path;
  },
  onSwitchTerm,
}: PlansProps) {
  const [params] = useSearchParams();
  const intent = useMemo(
    () =>
      parseCheckoutIntent({
        plan: params.get('plan'),
        term: params.get('term'),
        credits: params.get('credits'),
      }),
    [params],
  );

  const cards = offeredPlans();
  const paid = cards.find(({ id }) => planTerms(id));

  const [term, setTerm] = useState<BillingTerm>(
    intent?.kind === 'subscription'
      ? intent.term
      : (paid && defaultTerm(paid.id)) || 'quarterly',
  );
  /*
   * A `?credits=` address no longer has to REVEAL anything — the card is always
   * on screen — so it only carries the quantity in.
   */
  const [quantity, setQuantity] = useState(
    intent?.kind === 'credits' ? intent.quantity : CREDITS.min_quantity,
  );
  /*
   * Pressing a plan goes to the checkout page; it does not start a checkout.
   * The screen where money is decided shows the amount that will be charged
   * BEFORE anything is charged, and a button on a comparison grid is not that
   * screen. Nothing here can fail, so there is no busy or error state to hold.
   */
  function start(item: CheckoutItem): void {
    navigate(checkoutPath(item));
  }

  /* Prices do not depend on who is asking, so they render before we know. */
  const currentPlan = usage?.plan;

  return (
    <div className="section plans-page">
      <header className="plans-page__head">
        <h1 className="plans-page__title">Choose your plan</h1>
        <p className="muted">
          You’ll approve the payment on PayPal — we never see your card.
        </p>
        {usageError && (
          <p className="plans-page__notice" role="alert">
            Couldn’t load your current plan. The prices below are correct —
            it&rsquo;s only which one you&rsquo;re on that isn&rsquo;t shown.{' '}
            <button
              type="button"
              className="ui-btn ui-btn--secondary ui-btn--sm"
              onClick={onRetryUsage}
              aria-label="Retry loading your plan"
            >
              Retry
            </button>
          </p>
        )}
      </header>

      <div className="plans">
        {cards.map(({ id, details }) => (
          <PlanCard
            key={id}
            id={id}
            details={details}
            isCurrent={currentPlan === id}
            subscription={usage?.subscription}
            onSwitchTerm={onSwitchTerm}
            term={term}
            onTerm={setTerm}
            onStart={start}
          />
        ))}

        {/*
         * Buying outright, last in the row. Last because it is the answer to an
         * objection rather than the offer being made — a shopper who wants a
         * plan should meet the plans first, and one who does not still finds
         * this without a click.
         *
         * `paid` guards it only so the break-even message has something to
         * compare against; there is no catalog in which credits exist and no
         * plan does.
         */}
        {paid && (
          <CreditsCard
            quantity={quantity}
            onQuantity={setQuantity}
            plan={paid.id}
            term={term}
            onStart={start}
          />
        )}
      </div>

      {/*
       * A caller on a retired plan is told what they hold, without being told it
       * is a problem to fix. They are grandfathered, not broken.
       */}
      {currentPlan && !cards.some((c) => c.id === currentPlan) && (
        <p className="plans-page__grandfathered" role="status">
          You’re on {planDetails(currentPlan).name}, which we no longer sell. It
          keeps working exactly as it does today, for as long as you want it.
        </p>
      )}
    </div>
  );
}
