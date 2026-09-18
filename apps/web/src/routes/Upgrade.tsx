import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { BackBar } from '../ui/index.js';
import { CreditsCard } from '../features/plans/CreditsCard.js';
import { PlanCard } from '../features/plans/PlanCard.js';
import { UpgradeContext } from '../features/plans/UpgradeContext.js';
import { AUDIENCE } from '../features/plans/upgradeCopy.js';
import '../features/plans/plans.css';
import '../features/plans/upgrade.css';

export interface UpgradeProps {
  usage: UsageView | null;
  onStart: (item: CheckoutItem) => void;
  /** Moves the held subscription onto another term; see `PlanCard`. */
  onSwitchTerm?: (term: BillingTerm) => Promise<void>;
  /** Injected for tests; how leaving the page happens. */
  onBack?: () => void;
}

/**
 * The page where a plan is chosen.
 *
 * Deliberately WITHOUT the app's chrome. Every other screen is a workspace and
 * belongs inside the rail; this one is a decision, and the sidebar beside it is
 * a column of invitations to go and do something else instead. Taking it away
 * is not a trick — the way back is the first thing on the page, and larger and
 * plainer than the rail's own affordance was.
 *
 * The selling here is meant to be honest, which is a constraint on the copy
 * rather than a lack of ambition: state who each option is for, show the full
 * amount before it is charged, say plainly what happens if the reader changes
 * their mind, and answer the question they are stuck on. What is absent is
 * absent on purpose — no invented customer counts, no testimonials we cannot
 * source, no countdown. See `upgradeCopy.ts`.
 */
export function Upgrade({
  usage,
  onStart,
  onSwitchTerm,
  onBack,
}: UpgradeProps) {
  const [params] = useSearchParams();
  const navigate = useNavigate();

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
  const [quantity, setQuantity] = useState(
    intent?.kind === 'credits' ? intent.quantity : CREDITS.min_quantity,
  );

  const currentPlan = usage?.plan;

  /*
   * Back goes to wherever they came from, not to a fixed screen: this page is
   * reachable from the sidebar, from a run that hit its limit, and from a link.
   * Sending everyone to the same place would strand two of those three.
   */
  const goBack = onBack ?? (() => navigate(-1));

  return (
    <div className="upgrade">
      {/*
       * The way out and the reader's own numbers share the top line. The usage
       * pill is chrome — where you stand — rather than part of the pitch, and
       * under the headline it had begun to read as the page's opening argument.
       */}
      <div className="upgrade__bar">
        <BackBar onBack={goBack} />
        <UpgradeContext usage={usage} />
      </div>

      <header className="upgrade__head">
        {/*
         * The headline names the DECISION, not the product. Somebody on this
         * page already knows what the product is — they clicked through from
         * inside it — and a second pitch reads as stalling.
         */}
        <h1 className="upgrade__title">Pick the plan that fits your search</h1>
        <p className="upgrade__lede">
          Every option writes resumes the same way, grounded in your own
          experience. What changes is how many you need and how you would rather
          pay.
        </p>
      </header>

      <div className="plans upgrade__plans">
        {cards.map(({ id, details }) => (
          /*
           * Who it is for, INSIDE the card, as its tagline. It used to sit in a
           * reserved line above each card, which needed a min-height hack to
           * keep three cards starting level and still drifted from the card it
           * described whenever the grid rewrapped.
           */
          <PlanCard
            key={id}
            id={id}
            details={details}
            isCurrent={currentPlan === id}
            subscription={usage?.subscription}
            onSwitchTerm={onSwitchTerm}
            term={term}
            onTerm={setTerm}
            onStart={onStart}
            audience={AUDIENCE[id]}
            /* Side by side, so only the difference between them is listed. */
            differential
          />
        ))}

        {paid && (
          <CreditsCard
            quantity={quantity}
            onQuantity={setQuantity}
            plan={paid.id}
            term={term}
            onStart={onStart}
            audience={AUDIENCE['credits']}
          />
        )}
      </div>

      {/*
       * The page's last line. Currency because every figure above is bare, and
       * the way out because a pricing page that never says how to leave is
       * quietly hoping you will not ask.
       */}
      <p className="upgrade__footnote">
        Prices in USD. Change or cancel your plan any time from settings.
      </p>

      {currentPlan && !cards.some((c) => c.id === currentPlan) && (
        <p className="upgrade__grandfathered" role="status">
          You’re on {planDetails(currentPlan).name}, which we no longer sell. It
          keeps working exactly as it does today, for as long as you want it.
        </p>
      )}
    </div>
  );
}
