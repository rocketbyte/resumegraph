import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CREDITS,
  creditsAmountCents,
  defaultTerm,
  formatPrice,
  offeredPlans,
  parseCheckoutIntent,
  planDetails,
  planTerms,
  type BillingTerm,
  type CheckoutItem,
  type PlanDetails,
  type PlanId,
  type UsageView,
} from '@cvgs/core';
import { Button, Icon } from '../ui/index.js';
import { OnDemand } from '../features/plans/OnDemand.js';
import { TermPrice, TermTabs } from '../features/plans/TermTabs.js';
import '../features/plans/plans.css';

export interface PlansProps {
  /** The caller's plan and credits. `null` while it is still loading. */
  usage: UsageView | null;
  /** True when the entitlement lookup failed; prices still render regardless. */
  usageError?: boolean;
  onRetryUsage?: () => void;
  /** Starts a checkout; resolves with the provider URL to navigate to. */
  onCheckout: (item: CheckoutItem) => Promise<string>;
  /** Injected for tests; the browser navigation that leaves for the provider. */
  navigate?: (url: string) => void;
}

/** Identifies an entry for the busy state. */
function itemId(item: CheckoutItem): string {
  return item.kind === 'subscription'
    ? `${item.plan}:${item.term}`
    : `credits:${item.quantity}`;
}

interface CardProps {
  id: PlanId;
  details: PlanDetails;
  isCurrent: boolean;
  term: BillingTerm;
  onTerm: (term: BillingTerm) => void;
  onDemand: boolean;
  onOnDemand: (on: boolean) => void;
  quantity: number;
  onQuantity: (quantity: number) => void;
  busy: string | null;
  onStart: (item: CheckoutItem) => void;
}

/** One card. Priced by term when the plan has terms; a flat price when not. */
function PlanCard({
  id,
  details,
  isCurrent,
  term,
  onTerm,
  onDemand,
  onOnDemand,
  quantity,
  onQuantity,
  busy,
  onStart,
}: CardProps) {
  const terms = planTerms(id);
  const lines = onDemand && terms ? CREDITS.includes : details.includes;

  return (
    <article className={`plan${details.featured ? ' plan--featured' : ''}`}>
      <div className="plan__head">
        <h2 className="plan__name">{details.name}</h2>
        {isCurrent && <span className="plan__current-tag">Current plan</span>}
      </div>

      {terms ? (
        <>
          {onDemand ? (
            <OnDemand
              quantity={quantity}
              onQuantity={onQuantity}
              plan={id}
              term={term}
              onChooseSubscription={() => onOnDemand(false)}
            />
          ) : (
            <TermPrice plan={id} term={term} />
          )}
          <TermTabs
            plan={id}
            selected={term}
            onSelect={(t) => {
              onTerm(t);
              onOnDemand(false);
            }}
            onDemandSelected={onDemand}
            onSelectOnDemand={() => onOnDemand(true)}
          />
        </>
      ) : (
        <p className="plan__price">
          <span className="plan__amount">
            {formatPrice(details.price_cents)}
          </span>
        </p>
      )}

      <p className="plan__tagline muted">{details.tagline}</p>

      <ul className="plan__includes">
        {lines.map((line) => (
          <li key={line}>
            <Icon name={details.featured ? 'sparkle' : 'check'} size={18} />
            {line}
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
      ) : onDemand ? (
        <Button
          className="plan__cta"
          loading={busy === `credits:${quantity}`}
          disabled={busy !== null}
          /* Names what it buys and for how much, not a bare verb. */
          aria-label={`Buy ${quantity} resume credits for ${formatPrice(
            creditsAmountCents(quantity),
          )}`}
          onClick={() => onStart({ kind: 'credits', quantity })}
        >
          Buy {quantity} resumes
        </Button>
      ) : isCurrent ? (
        <p className="plan__note muted">This is your current plan.</p>
      ) : (
        <Button
          className="plan__cta"
          loading={busy === `${id}:${term}`}
          disabled={busy !== null}
          aria-label={`Subscribe to ${details.name}, billed ${term}`}
          onClick={() => onStart({ kind: 'subscription', plan: id, term })}
        >
          Choose {details.name}
        </Button>
      )}
    </article>
  );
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
  onCheckout,
  navigate = (url) => {
    window.location.href = url;
  },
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
  const [onDemand, setOnDemand] = useState(intent?.kind === 'credits');
  const [quantity, setQuantity] = useState(
    intent?.kind === 'credits' ? intent.quantity : CREDITS.min_quantity,
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(item: CheckoutItem): Promise<void> {
    if (busy) return; // One activation is one checkout.
    setBusy(itemId(item));
    setError(null);
    try {
      navigate(await onCheckout(item));
    } catch {
      setError('Couldn’t start checkout. Nothing was charged — try again.');
      setBusy(null);
    }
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
            term={term}
            onTerm={setTerm}
            onDemand={onDemand}
            onOnDemand={setOnDemand}
            quantity={quantity}
            onQuantity={setQuantity}
            busy={busy}
            onStart={(item) => void start(item)}
          />
        ))}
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

      {error && (
        <p className="plans__error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
