import {
  creditsAmountCents,
  type BillingTerm,
  type CheckoutItem,
  type PlanId,
} from '@resumegraph/core';
import { OnDemand } from './OnDemand.js';
import { PlanLine } from './PlanLine.js';
import {
  creditsName,
  formatMoney,
  planIncludes,
  planTagline,
} from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';
import { IconCheck } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

export interface CreditsCardProps {
  quantity: number;
  onQuantity: (quantity: number) => void;
  /** The plan the break-even message compares against, and at which term. */
  plan: PlanId;
  term: BillingTerm;
  onStart: (item: CheckoutItem) => void;
  /**
   * Positioning to show INSTEAD of the catalog's tagline. Optional for the
   * same reason as `PlanCard`'s: the in-app grid keeps the catalog's line, the
   * upgrade page says something sharper.
   */
  audience?: string;
}

/**
 * Buying resumes outright, as a card of its own.
 *
 * It used to be a fourth tab inside the paid plan's card, which put the answer
 * to "I don't want a subscription" inside the subscription — the one place a
 * buyer who does not want one has already stopped reading. The marketing page
 * has always shown it as a separate card; this makes the two surfaces agree.
 *
 * It is deliberately NOT styled as a lesser plan. On demand is a different way
 * to buy rather than a worse tier, so it carries its own flag instead of the
 * featured card's, and states the absence of a subscription as the feature it
 * is for the person choosing it.
 */
export function CreditsCard({
  quantity,
  onQuantity,
  plan,
  term,
  onStart,
  audience,
}: CreditsCardProps) {
  return (
    <article className="plan plan--oneoff">
      <header className="plan__head">
        <div className="plan__head-row">
          <h2 className="plan__name">{creditsName()}</h2>
          {/*
           * The one thing this card is FOR, said before the price. A shopper
           * who came here to avoid a subscription can stop reading after two
           * words.
           *
           * An inline chip rather than a ribbon above the card: the ribbon slot
           * belongs to RECOMMENDED, and two banners hanging over one row of
           * cards made the page look like it was recommending both.
           */}
          <span className="plan__oneoff-tag">{m.plans_no_subscription()}</span>
        </div>
        <p className="plan__tagline">{audience ?? planTagline('credits')}</p>
      </header>

      {/*
       * The price, the quantity control and the running total. Kept in its own
       * component because the total has to follow the slider on every frame —
       * a control that looks live and is not is worse than a sentence, which is
       * exactly why the marketing build renders a static version instead.
       *
       * No `onChooseSubscription`: the paid card is on screen beside this one
       * now, so a button offering to show it would lead nowhere the eye has not
       * already been. The comparison itself still appears — it is the honest
       * half — but as a statement rather than a detour.
       */}
      <OnDemand
        quantity={quantity}
        onQuantity={onQuantity}
        plan={plan}
        term={term}
      />

      <ul className="plan__includes">
        {planIncludes('credits').map((line) => (
          <li key={line}>
            <IconCheck size={18} />
            <span>
              <PlanLine text={line} />
            </span>
          </li>
        ))}
      </ul>

      <div className="plan__spacer" />

      <Button
        className="plan__cta"
        variant="outline"
        /* Names what it buys and for how much, not a bare verb. */ aria-label={m.plans_buy_credits_label(
          {
            count: quantity,
            price: formatMoney(creditsAmountCents(quantity)),
          },
        )}
        onClick={() => onStart({ kind: 'credits', quantity })}
      >
        {m.plans_buy_resumes({ count: quantity })}
      </Button>
    </article>
  );
}
