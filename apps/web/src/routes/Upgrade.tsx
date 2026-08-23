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
import { Icon } from '../ui/index.js';
import { CreditsCard } from '../features/plans/CreditsCard.js';
import { PlanCard } from '../features/plans/PlanCard.js';
import { UpgradeContext } from '../features/plans/UpgradeContext.js';
import {
  AUDIENCE,
  CARD_NETWORKS,
  PRICING_FAQ,
  PROMISES,
} from '../features/plans/upgradeCopy.js';
import '../features/plans/plans.css';
import '../features/plans/upgrade.css';

export interface UpgradeProps {
  usage: UsageView | null;
  onStart: (item: CheckoutItem) => void;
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
export function Upgrade({ usage, onStart, onBack }: UpgradeProps) {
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
      <div className="upgrade__bar">
        <button type="button" className="upgrade__back" onClick={goBack}>
          <Icon name="arrow_back" size={18} />
          Back
        </button>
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
        {/*
         * The reader's own numbers, before anything is sold to them. Somebody
         * comfortably inside their allowance is told so rather than nudged —
         * which is what makes it worth believing when it says they are out.
         */}
        <UpgradeContext usage={usage} />
      </header>

      <div className="plans upgrade__plans">
        {cards.map(({ id, details }) => (
          <div key={id} className="upgrade__slot">
            {/*
             * Who it is for, ABOVE the card. A shopper scanning three prices is
             * really asking "which of these is me?", and answering that first
             * makes the number underneath mean something.
             */}
            <p className="upgrade__audience">
              {AUDIENCE[id] ?? details.tagline}
            </p>
            <PlanCard
              id={id}
              details={details}
              isCurrent={currentPlan === id}
              term={term}
              onTerm={setTerm}
              onStart={onStart}
              /* Side by side, so only the difference between them is listed. */
              differential
            />
          </div>
        ))}

        {paid && (
          <div className="upgrade__slot">
            <p className="upgrade__audience">{AUDIENCE['credits']}</p>
            <CreditsCard
              quantity={quantity}
              onQuantity={setQuantity}
              plan={paid.id}
              term={term}
              onStart={onStart}
            />
          </div>
        )}
      </div>

      {/*
       * The three things a reader is quietly worried about, answered before
       * they have to go looking. Placed after the prices rather than before:
       * reassurance means nothing until there is something to be reassured
       * about.
       */}
      <ul className="upgrade__promises">
        {PROMISES.map(({ title, body }) => (
          <li key={title} className="upgrade__promise">
            <Icon name="check" size={18} />
            <div>
              <h2 className="upgrade__promise-title">{title}</h2>
              <p className="upgrade__promise-body">{body}</p>
            </div>
          </li>
        ))}
      </ul>

      {/*
       * "Which cards do you take?" is a real question, and an unanswered one
       * costs a sale at the last step. Placed under the options, where it is
       * asked, rather than in a footer nobody reaches.
       */}
      <p className="upgrade__payments">
        Pay by {CARD_NETWORKS.slice(0, -1).join(', ')} or{' '}
        {CARD_NETWORKS[CARD_NETWORKS.length - 1]}, or with a PayPal account.
        Card details are entered on PayPal’s own page and never reach us.
      </p>

      <section className="upgrade__faq" aria-labelledby="upgrade-faq-title">
        <h2 id="upgrade-faq-title" className="upgrade__faq-title">
          Before you decide
        </h2>
        {/*
         * Native `<details>`: it is open-able without script, keyboard
         * operable, and findable by the browser's own in-page search — which is
         * how somebody looking for the cancellation answer will actually look
         * for it.
         */}
        {PRICING_FAQ.map(({ q, a }) => (
          <details key={q} className="upgrade__faq-item">
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      {currentPlan && !cards.some((c) => c.id === currentPlan) && (
        <p className="upgrade__grandfathered" role="status">
          You’re on {planDetails(currentPlan).name}, which we no longer sell. It
          keeps working exactly as it does today, for as long as you want it.
        </p>
      )}
    </div>
  );
}
