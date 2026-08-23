import {
  formatPrice,
  planTerms,
  planUpgradeFrom,
  type BillingTerm,
  type CheckoutItem,
  type PlanDetails,
  type PlanId,
} from '@cvgs/core';
import { Button, Icon } from '../../ui/index.js';
import { PlanLine } from './PlanLine.js';
import { TermPrice, TermTabs } from './TermTabs.js';

export interface PlanCardProps {
  id: PlanId;
  details: PlanDetails;
  isCurrent: boolean;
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
}

/** One card. Priced by term when the plan has terms; a flat price when not. */
export function PlanCard({
  id,
  details,
  isCurrent,
  term,
  onTerm,
  onStart,
  differential = false,
}: PlanCardProps) {
  const terms = planTerms(id);
  /*
   * `undefined` for the cheapest plan on sale, and for any plan that adds
   * nothing — both fall back to the full list rather than rendering a heading
   * over an empty one.
   */
  const upgrade = differential ? planUpgradeFrom(id) : undefined;
  const lines = upgrade ? upgrade.adds : details.includes;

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
          {isCurrent && <span className="plan__current-tag">Current plan</span>}
        </div>
        {/*
         * Positioning sits with the name, ahead of the number: who a plan is
         * for is what tells a shopper whether its price is even relevant.
         */}
        <p className="plan__tagline">{details.tagline}</p>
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
      {!terms ? (
        <p className="plan__note muted">
          {isCurrent
            ? 'This is your current plan.'
            : 'Where your account returns if you cancel.'}
        </p>
      ) : isCurrent ? (
        <p className="plan__note muted">This is your current plan.</p>
      ) : (
        <Button
          className="plan__cta"
          aria-label={`Subscribe to ${details.name}, billed ${term}`}
          onClick={() => onStart({ kind: 'subscription', plan: id, term })}
        >
          Choose {details.name}
        </Button>
      )}
    </article>
  );
}
