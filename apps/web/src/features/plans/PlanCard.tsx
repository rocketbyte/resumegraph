import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatPrice,
  planTerms,
  planUpgradeFrom,
  termSaving,
  type BillingTerm,
  type CheckoutItem,
  type PlanDetails,
  type PlanId,
  type SubscriptionView,
} from '@cvgs/core';
import { Button, Icon } from '../../ui/index.js';
import { PlanLine } from './PlanLine.js';
import { TermPrice, TermTabs } from './TermTabs.js';

export interface PlanCardProps {
  id: PlanId;
  details: PlanDetails;
  /** The caller holds this PLAN. Which term they hold is `subscription.term`. */
  isCurrent: boolean;
  /**
   * The caller's subscription, when they hold one. With it, "current" means
   * the plan AND the term held: another term of the same plan is a switch, not
   * something the caller already has.
   */
  subscription?: SubscriptionView | null;
  /**
   * Move the held subscription onto `term`. Resolves once the provider's
   * approval page has been opened or the change applied; rejects on failure.
   * Absent where switching is not offered.
   */
  onSwitchTerm?: (term: BillingTerm) => Promise<void>;
  term: BillingTerm;
  onTerm: (term: BillingTerm) => void;
  onStart: (item: CheckoutItem) => void;
  /**
   * List only what this plan ADDS over the next cheaper one, under a line
   * naming it.
   *
   * Off by default, because the full list is the right shape where a card
   * stands alone. On where the cards are read side by side, which is the only
   * place the repetition is visible and the only place it costs anything.
   */
  differential?: boolean;
  /**
   * Positioning to show INSTEAD of the catalog's tagline — who this plan is
   * for, in the reader's own terms.
   *
   * Optional so the in-app `/plans` grid keeps the catalog's own line. The
   * upgrade page overrides it because it has room to say something sharper,
   * and because saying it inside the card keeps it attached to the card when
   * the grid rewraps.
   */
  audience?: string;
}

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : at.toLocaleDateString();
}

/** One card. Priced by term when the plan has terms; a flat price when not. */
export function PlanCard({
  id,
  details,
  isCurrent,
  subscription,
  onSwitchTerm,
  term,
  onTerm,
  onStart,
  differential = false,
  audience,
}: PlanCardProps) {
  const terms = planTerms(id);
  /*
   * `undefined` for the cheapest plan on sale, and for any plan that adds
   * nothing — both fall back to the full list rather than rendering a heading
   * over an empty one.
   */
  const upgrade = differential ? planUpgradeFrom(id) : undefined;
  const lines = upgrade ? upgrade.adds : details.includes;
  const saving = terms ? termSaving(id, term) : null;
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState<string | null>(null);

  /*
   * The term held, when the caller subscribes to this plan. A record with no
   * term is monthly — that is what absence means. With no subscription on
   * record there is no term to compare, so the plan alone decides.
   */
  const complimentary = subscription?.complimentary === true;
  /*
   * A complimentary plan is billed on no term at all, so every tab of it is
   * simply the plan held.
   */
  const heldTerm =
    isCurrent && subscription && !complimentary
      ? (subscription.term ?? 'monthly')
      : null;
  const holdsSelected = isCurrent && (heldTerm === null || heldTerm === term);
  const pendingCancel = subscription?.cancel_at_period_end === true;
  const pastDue = isCurrent && subscription?.status === 'past_due';
  const renewsOn = formatDate(subscription?.current_period_end);
  /* A switch already approved, billed from the next renewal. */
  const pending = isCurrent ? subscription?.pending_term : undefined;
  const pendingOn = formatDate(pending?.effective_at) ?? renewsOn;
  const selectedIsPending = pending?.term === term;

  async function switchTerm(): Promise<void> {
    if (!onSwitchTerm) return;
    setSwitching(true);
    setSwitchError(null);
    try {
      await onSwitchTerm(term);
    } catch {
      setSwitchError(
        'Couldn’t start the switch. Your billing is unchanged — try again.',
      );
    } finally {
      setSwitching(false);
    }
  }

  return (
    <article className={`plan${details.featured ? ' plan--featured' : ''}`}>
      {/*
       * Which plan the shopper is being pointed at. Stated as our own
       * recommendation, not as a popularity claim: `featured` records an
       * editorial choice, and "most popular" would assert a fact about other
       * people's purchases that nothing on this page can substantiate.
       */}
      {details.featured && <span className="plan__flag">Recommended</span>}

      <header className="plan__head">
        <div className="plan__head-row">
          <h2 className="plan__name">{details.name}</h2>
          {/*
           * One slot, two possible occupants. A card the reader already holds
           * says so; otherwise a term that genuinely saves money says how much.
           * Never both: "current plan" and a discount side by side would be
           * selling something to somebody who has already bought it.
           */}
          {holdsSelected ? (
            <span className="plan__current-tag">Current plan</span>
          ) : selectedIsPending ? (
            <span className="plan__current-tag">
              {pendingOn ? `Starts ${pendingOn}` : 'Starts at renewal'}
            </span>
          ) : (
            saving && (
              /*
               * DERIVED, and carrying BOTH figures. The percentage alone is a
               * feeling; the amount is the thing a reader can check against
               * the billed total below. `termSaving` returns null when a term
               * is not actually cheaper, so no zero discount can appear here.
               */
              <span className="plan__save-tag">
                Save {formatPrice(saving.saved_cents)} (
                {saving.saved_percent.toFixed(0)}%)
              </span>
            )
          )}
        </div>
        {/*
         * Positioning sits with the name, ahead of the number: who a plan is
         * for is what tells a shopper whether its price is even relevant.
         */}
        <p className="plan__tagline">{audience ?? details.tagline}</p>
      </header>

      {terms ? (
        <>
          <TermPrice plan={id} term={term} />
          <TermTabs plan={id} selected={term} onSelect={onTerm} />
        </>
      ) : (
        <p className="plan__price">
          <span className="plan__amount">
            {formatPrice(details.price_cents)}
          </span>
        </p>
      )}

      {upgrade && (
        /*
         * Names the cheaper plan once so the list below can be only the
         * difference. Without it the reader is diffing two near-identical
         * columns by eye, which is work they will mostly decline to do.
         */
        <p className="plan__inherits">
          Everything in {upgrade.from.name}, plus:
        </p>
      )}

      <ul className="plan__includes">
        {lines.map((line) => (
          <li key={line}>
            <Icon name={details.featured ? 'sparkle' : 'check'} size={18} />
            <span>
              <PlanLine text={line} />
            </span>
          </li>
        ))}
      </ul>

      {/*
       * Free is never bought — holding it is the absence of a subscription, and
       * "choosing" it is cancellation, which lives on the account screen where
       * the end date can be stated.
       */}
      {/*
       * Pushes everything below to the card's floor. The cards stretch to a
       * shared height, so without this the buttons sit wherever each list
       * happens to end and the row of actions is ragged.
       */}
      <div className="plan__spacer" />

      {!terms ? (
        <p className="plan__note plan__note--boxed">
          {isCurrent
            ? 'This is your current plan.'
            : 'Where your account returns if you cancel.'}
        </p>
      ) : isCurrent && complimentary ? (
        /*
         * Granted, not bought: no provider bills it, so there is no term to
         * switch and nothing to cancel — only how long it lasts.
         */
        <p className="plan__note plan__note--boxed">
          {renewsOn
            ? `Your ${details.name} plan is complimentary until ${renewsOn}.`
            : `Your ${details.name} plan is complimentary.`}
        </p>
      ) : isCurrent && pendingCancel ? (
        /*
         * The provider cannot revise a cancelled subscription, so no term is
         * offered — only when the plan stops, on every tab.
         */
        <p className="plan__note plan__note--boxed">
          {renewsOn
            ? `Cancelled — your ${details.name} plan runs until ${renewsOn}.`
            : `Your ${details.name} plan is cancelled.`}
        </p>
      ) : pastDue ? (
        /*
         * The provider will not revise a subscription it is still collecting
         * on, and the one thing worth doing here is fixing the payment.
         */
        <p className="plan__note plan__note--boxed">
          Your last payment didn’t go through. Billing changes are available
          again once it’s settled.
        </p>
      ) : selectedIsPending ? (
        <p className="plan__note plan__note--boxed">
          {pendingOn
            ? `Switching to ${term} billing on ${pendingOn}. Nothing is charged until then.`
            : `Switching to ${term} billing at your next renewal.`}
        </p>
      ) : holdsSelected && pending && onSwitchTerm ? (
        <>
          <p className="plan__note plan__note--boxed">
            {pendingOn
              ? `Billed ${heldTerm} until ${pendingOn}, then ${pending.term}.`
              : `Billed ${heldTerm} until your next renewal, then ${pending.term}.`}
          </p>
          {/* Undoing is revising back onto the held term, before it bills. */}
          <Button
            variant="secondary"
            className="plan__cta"
            onClick={() => void switchTerm()}
            disabled={switching}
          >
            {switching ? 'Updating…' : `Keep ${heldTerm} billing`}
          </Button>
          {switchError && (
            <p className="plan__switch-error" role="alert">
              {switchError}
            </p>
          )}
        </>
      ) : holdsSelected ? (
        <>
          <p className="plan__note plan__note--boxed">
            {heldTerm
              ? `This is your current plan, billed ${heldTerm}.`
              : 'This is your current plan.'}
          </p>
          {/*
           * Where the subscription is managed. Cancelling lives there because it
           * states the date access ends before it acts.
           */}
          <Link className="plan__manage" to="/preferences">
            Manage or cancel subscription
          </Link>
        </>
      ) : isCurrent && onSwitchTerm ? (
        <>
          <Button
            className="plan__cta"
            onClick={() => void switchTerm()}
            disabled={switching}
          >
            {switching ? 'Opening PayPal…' : `Switch to ${term} billing`}
          </Button>
          {/*
           * The two facts a subscriber needs before switching: when it takes
           * effect, and that nothing moves today. Both are the provider's actual
           * behavior — it bills the new term from the next renewal, unprorated.
           */}
          <p className="plan__cta-note">
            {renewsOn
              ? `Starts at your next renewal on ${renewsOn}. Nothing is charged today.`
              : 'Starts at your next renewal. Nothing is charged today.'}
          </p>
          {switchError && (
            <p className="plan__switch-error" role="alert">
              {switchError}
            </p>
          )}
        </>
      ) : isCurrent ? (
        <p className="plan__note plan__note--boxed">
          This is your current plan.
        </p>
      ) : (
        <>
          <Button
            className="plan__cta"
            aria-label={`Subscribe to ${details.name}, billed ${term}`}
            onClick={() => onStart({ kind: 'subscription', plan: id, term })}
          >
            Choose {details.name}
          </Button>
          {/*
           * Under the button, where the commitment is made. Enforced, not
           * merely intended: cancelling preserves the period already paid for.
           */}
          <p className="plan__cta-note">Cancel whenever you want</p>
        </>
      )}
    </article>
  );
}
