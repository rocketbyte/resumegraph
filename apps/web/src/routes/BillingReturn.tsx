import { useEffect, useRef, useState } from 'react';
import { PaymentDeclinedError, type UsageView } from '@resumegraph/core';
import { useBilling } from '../features/billing/BillingProvider.js';
import { m } from '../i18n/index.js';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { GlassPanel } from '@/components/GlassPanel';
import { PAGE } from '@/components/page';

export interface BillingReturnProps {
  /**
   * Applies the approved checkout; resolves with whether anything changed, and
   * rejects with `PaymentDeclinedError` when the funding source was refused.
   */
  onConfirm: (reference: string, change?: 'term') => Promise<boolean>;
  /** Back to the account screen. */
  onDone: () => void;
  /** Injectable for tests; the provider's query string on return. */
  search?: string;
}

type State =
  'confirming' | 'processing' | 'applied' | 'nothing' | 'declined' | 'error';

/** Whether the account now shows what the buyer approved. */
function landed(usage: UsageView | null, termChange: boolean): boolean {
  const subscription = usage?.subscription;
  if (!subscription) return false;
  return termChange
    ? subscription.pending_term !== undefined
    : subscription.status === 'active';
}

/**
 * Where the provider sends the buyer after approval.
 *
 * This is the fast half of a two-path design: the webhook is what makes the
 * purchase durable, but waiting for it would show someone who just paid a screen
 * still saying "Free". Confirming here applies the entitlement immediately, and
 * because both paths derive the same event id, whichever lands second changes
 * nothing.
 *
 * A buyer who cancelled at the provider arrives here too, with no reference.
 * That is not a failure and must not read like one.
 *
 * A subscriber switching billing term returns here too, marked `change=term`.
 * Nothing was bought, so the page speaks of their billing, not a purchase.
 */
export function BillingReturn({
  onConfirm,
  onDone,
  search = window.location.search,
}: BillingReturnProps) {
  const [state, setState] = useState<State>('confirming');
  const termChange = new URLSearchParams(search).get('change') === 'term';
  /*
   * The provider sends the buyer here only after they approved. A
   * subscription it has not finished activating is therefore still on its
   * way, not abandoned: the page waits for its notification rather than
   * telling somebody who just subscribed that nothing happened.
   */
  const subscription = new URLSearchParams(search).has('subscription_id');
  const billing = useBilling();
  const usage = billing?.usage ?? null;
  const settling = billing?.settling ?? false;
  // React 18 mounts twice in StrictMode; confirming twice would be harmless
  // (applying is idempotent) but would show the buyer a flicker of two answers.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(search);
    // PayPal returns `subscription_id` for a subscription and `token` for an
    // order. Reading both keeps the page provider-shaped in one place instead
    // of pushing a provider detail into the API contract.
    const reference =
      params.get('subscription_id') ?? params.get('token') ?? '';

    if (!reference) {
      setState('nothing');
      return;
    }
    (termChange ? onConfirm(reference, 'term') : onConfirm(reference))
      .then((applied) =>
        setState(
          applied
            ? 'applied'
            : subscription && billing
              ? 'processing'
              : 'nothing',
        ),
      )
      .catch((error: unknown) =>
        setState(error instanceof PaymentDeclinedError ? 'declined' : 'error'),
      );
    // Mount-only: `billing` is read to decide, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onConfirm, search, termChange, subscription]);

  useEffect(() => {
    if (state !== 'processing') return;
    if (landed(usage, termChange)) setState('applied');
    else if (!settling) setState(termChange ? 'nothing' : 'error');
  }, [state, usage, settling, termChange]);

  return (
    <div data-slot="page" className={PAGE}>
      <GlassPanel className="flex flex-col gap-(--space-4) items-stretch">
        {state === 'confirming' && (
          <p role="status">
            <Spinner />{' '}
            {termChange
              ? m.return_confirming_change()
              : m.return_confirming_purchase()}
          </p>
        )}

        {state === 'processing' && (
          <p role="status">
            <Spinner /> {m.return_processing()}
          </p>
        )}

        {termChange && state === 'applied' && (
          <>
            <h1>{m.return_switch_title()}</h1>
            <p className="text-(--color-text-muted)">
              {m.return_switch_body()}
            </p>
          </>
        )}

        {termChange && state === 'nothing' && (
          <>
            <h1>{m.return_unchanged_title()}</h1>
            <p className="text-(--color-text-muted)">
              {m.return_unchanged_body()}
            </p>
          </>
        )}

        {!termChange && state === 'applied' && (
          <>
            <h1>{m.return_thanks_title()}</h1>
            <p className="text-(--color-text-muted)">
              {m.return_thanks_body()}
            </p>
          </>
        )}

        {!termChange && state === 'nothing' && (
          <>
            <h1>{m.return_nothing_title()}</h1>
            <p className="text-(--color-text-muted)">
              {m.return_nothing_body()}
            </p>
          </>
        )}

        {state === 'declined' && (
          <>
            <h1>{m.return_declined_title()}</h1>
            <p className="text-(--color-text-muted)">
              {m.return_declined_body()}
            </p>
          </>
        )}

        {state === 'error' && (
          <>
            <h1>{m.return_error_title()}</h1>
            <p className="text-(--color-text-muted)">{m.return_error_body()}</p>
          </>
        )}

        {state !== 'confirming' && state !== 'processing' && (
          <Button onClick={onDone}>{m.return_back()}</Button>
        )}
      </GlassPanel>
    </div>
  );
}
