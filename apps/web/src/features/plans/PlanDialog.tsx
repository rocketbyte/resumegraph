import { useEffect, useRef, useState } from 'react';
import {
  isPurchasablePlan,
  orderedPacks,
  orderedPlans,
  type CheckoutItem,
  type UsageView,
} from '@cvgs/core';
import { Dialog } from '../../ui/index.js';
import { PlanCard } from './PlanCard.js';
import './plans.css';

export interface PlanDialogProps {
  /** The caller's plan and credits. `null` while it is still loading. */
  usage: UsageView | null;
  /**
   * The entry named in the address, already validated against the catalog by
   * `parseCheckoutIntent`. `null` means "no usable choice was expressed", which
   * is a normal state, not a failure.
   */
  intent?: CheckoutItem | null;
  /** Starts a checkout; resolves with the provider URL to navigate to. */
  onCheckout: (item: CheckoutItem) => Promise<string>;
  onClose: () => void;
  /** Injected for tests; the browser navigation that leaves for the provider. */
  navigate?: (url: string) => void;
}

/** Identifies an entry for the busy state, across both catalogs. */
function itemId(item: CheckoutItem): string {
  return item.kind === 'subscription' ? item.plan : item.pack;
}

/**
 * The one place the catalog is presented for a decision.
 *
 * Opened by the `/plans` route, so it is linkable, and reached from Settings and
 * the sidebar alike — a second list of the same plans somewhere else is exactly
 * the drift this replaces.
 *
 * When the address named a specific entry, this does not re-ask the question the
 * visitor already answered on the pricing page: it starts that checkout on
 * arrival. See `startedFor` below for the four conditions that gate it.
 */
export function PlanDialog({
  usage,
  intent = null,
  onCheckout,
  onClose,
  navigate = (url) => {
    window.location.href = url;
  },
}: PlanDialogProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /*
   * Which intent has already been acted on. A ref, not state, for the reason
   * `BillingReturn` uses one: StrictMode mounts effects twice, and two approval
   * flows for one arrival is two chances to be charged.
   */
  const startedFor = useRef<string | null>(null);

  async function start(item: CheckoutItem): Promise<void> {
    setBusy(itemId(item));
    setError(null);
    try {
      navigate(await onCheckout(item));
    } catch {
      setError('Couldn’t start checkout. Nothing was charged — try again.');
      setBusy(null);
    }
  }

  useEffect(() => {
    if (!intent) return;
    // Wait rather than decide: with usage unknown we cannot tell an upgrade
    // from a re-purchase of the plan the caller already pays for.
    if (!usage) return;
    if (intent.kind === 'subscription' && intent.plan === usage.plan) return;

    const key = `${intent.kind}:${itemId(intent)}`;
    if (startedFor.current === key) return;
    startedFor.current = key;
    void start(intent);
    // `start` is stable enough for this one-shot effect; the ref is what
    // actually guarantees it runs once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intent, usage]);

  const currentPlan = usage?.plan;

  return (
    <Dialog open onClose={onClose} title="Choose your plan">
      <p className="muted plans__lede">
        You’ll approve the payment on PayPal — we never see your card.
      </p>

      <div className="plans">
        {orderedPlans().map(({ id, details }) => (
          <PlanCard
            key={id}
            name={details.name}
            tagline={details.tagline}
            price_cents={details.price_cents}
            currency={details.currency}
            cadence={details.cadence}
            includes={details.includes}
            featured={details.featured}
            current={currentPlan === id}
            /*
             * Free is the absence of a subscription, so "choosing" it is
             * cancelling — an action that lives on the account screen, where the
             * end date can be stated. Offering it here as a purchase would model
             * a $0 checkout the provider would have to invent.
             */
            note={
              !isPurchasablePlan(id) && currentPlan !== id
                ? 'Where your account returns if you cancel.'
                : undefined
            }
            busy={busy === id}
            disabled={busy !== null}
            onChoose={() => void start({ kind: 'subscription', plan: id })}
          />
        ))}

        {orderedPacks().map(({ id, details }) => (
          <PlanCard
            key={id}
            name={details.name}
            price_cents={details.price_cents}
            currency={details.currency}
            cadence={null}
            includes={details.includes}
            busy={busy === id}
            disabled={busy !== null}
            onChoose={() => void start({ kind: 'one_time', pack: id })}
          />
        ))}
      </div>

      {error && (
        <p className="plans__error" role="alert">
          {error}
        </p>
      )}
    </Dialog>
  );
}
