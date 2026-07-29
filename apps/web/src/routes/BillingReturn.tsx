import { useEffect, useRef, useState } from 'react';
import { Button, GlassPanel, Spinner } from '../ui/index.js';

export interface BillingReturnProps {
  /** Applies the approved checkout; resolves with whether anything changed. */
  onConfirm: (reference: string) => Promise<boolean>;
  /** Back to the account screen. */
  onDone: () => void;
  /** Injectable for tests; the provider's query string on return. */
  search?: string;
}

type State = 'confirming' | 'applied' | 'nothing' | 'error';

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
 */
export function BillingReturn({
  onConfirm,
  onDone,
  search = window.location.search,
}: BillingReturnProps) {
  const [state, setState] = useState<State>('confirming');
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
    onConfirm(reference)
      .then((applied) => setState(applied ? 'applied' : 'nothing'))
      .catch(() => setState('error'));
  }, [onConfirm, search]);

  return (
    <div className="section">
      <GlassPanel className="account__card">
        {state === 'confirming' && (
          <p role="status">
            <Spinner /> Confirming your purchase…
          </p>
        )}

        {state === 'applied' && (
          <>
            <h1>Thank you — you’re all set.</h1>
            <p className="muted">
              Your account has been updated. A receipt is on its way from
              PayPal.
            </p>
          </>
        )}

        {state === 'nothing' && (
          <>
            <h1>Nothing was charged.</h1>
            <p className="muted">
              You didn’t complete the payment, so your plan is unchanged. You
              can pick a plan again whenever you like.
            </p>
          </>
        )}

        {state === 'error' && (
          <>
            <h1>We couldn’t confirm that yet.</h1>
            <p className="muted">
              If you completed the payment it will still land — PayPal notifies
              us separately, and your account updates as soon as it does.
              Nothing is lost.
            </p>
          </>
        )}

        {state !== 'confirming' && (
          <Button onClick={onDone}>Back to account</Button>
        )}
      </GlassPanel>
    </div>
  );
}
