import { useCallback, useRef, useState } from 'react';
import {
  PayPalButtons,
  PayPalCardFieldsProvider,
  PayPalScriptProvider,
} from '@paypal/react-paypal-js';
import {
  PaymentDeclinedError,
  type Checkout,
  type CheckoutItem,
} from '@resumegraph/core';
import { CheckoutRefusedError } from '../../api.js';
import { CardFields } from './CardFields.js';
import { processorNote } from './checkoutCopy.js';
import { m, useLocale } from '../../i18n/index.js';

export interface CheckoutPaymentProps {
  item: CheckoutItem;
  /** True while the selection cannot be bought — an out-of-range quantity. */
  disabled?: boolean;
  /*
   * The port's own type, not a copy of its shape. `approval_url` is OPTIONAL
   * there — a card stored to be billed later completes entirely in this page
   * and has no provider-hosted route — and a local re-declaration that insists
   * on it would compile until the day an adapter legitimately omits it.
   */
  onStartCheckout: (item: CheckoutItem) => Promise<Checkout>;
  /** Rejects with `PaymentDeclinedError` when the funding source was refused. */
  onConfirm: (reference: string) => Promise<boolean>;
}

/**
 * The provider's PUBLIC client id — safe in the bundle by construction; it
 * identifies the merchant, it authorizes nothing.
 *
 * Read per render rather than at module load so an unconfigured deployment is
 * an ordinary state the component can report, and so tests can exercise both.
 */
function clientId(): string | undefined {
  return import.meta.env.VITE_PAYPAL_CLIENT_ID as string | undefined;
}

/**
 * Taking the payment, without ever handling a card.
 *
 * Every field a buyer types a card number into is a document served by the
 * provider and embedded as a frame. This file renders containers and mounts the
 * provider's SDK into them — it defines no card input, reads no card value, and
 * transmits none. That is what keeps the product out of scope as a processor of
 * payment data, and it is why the fields below look like a form but are not one.
 *
 * Card fields complete ONE-TIME purchases only: the provider's card component
 * takes `createOrder`, and its approval callback returns an order. Subscriptions
 * are completed by the provider's own control, which accepts `createSubscription`
 * and offers card entry inside its own flow. Rendering card fields for a
 * subscription would present a payment method that fails on submission.
 */
export function CheckoutPayment({
  item,
  disabled,
  onStartCheckout,
  onConfirm,
}: CheckoutPaymentProps) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  /*
   * Cancelling is a DECISION, not a failure, so it is reported as a status and
   * never in the error tone — and it is cleared the moment another attempt
   * starts, or the notice would outlive the thing it describes.
   */
  const [cancelled, setCancelled] = useState(false);
  /*
   * Why the server would not open a checkout, held for the provider's `onError`:
   * a rejected `createSubscription` reaches the page only through that callback,
   * which would otherwise say "try again" about something retrying cannot fix.
   */
  const refusal = useRef<string | null>(null);

  /*
   * The reference comes from OUR server, which derives the amount from the
   * catalog. The browser never names a price — it asks for a checkout of an
   * item and receives a reference to one already priced.
   */
  const createReference = useCallback(async () => {
    setCancelled(false);
    setError(null);
    refusal.current = null;
    try {
      const checkout = await onStartCheckout(item);
      return checkout.reference;
    } catch (error) {
      if (error instanceof CheckoutRefusedError) {
        refusal.current = refusalMessage(error.code);
      }
      throw error;
    }
  }, [item, onStartCheckout]);

  /*
   * A completion here updates what the buyer sees. It grants nothing: the
   * server confirms against the provider before any entitlement moves, and a
   * browser that reported success it never achieved changes no state.
   */
  const approve = useCallback(
    async (reference: string) => {
      setError(null);
      try {
        /*
         * `onConfirm` resolves FALSE when the server confirmed and applied
         * nothing — a declined capture, or a checkout the provider never
         * completed. Discarding that answer is how a decline renders as
         * "Payment received": the browser is not the authority here, so the
         * only honest thing it can do is report what the server told it.
         */
        const applied = await onConfirm(reference);
        if (applied) {
          setDone(true);
          return;
        }
        setError(m.pay_did_not_complete());
      } catch (error) {
        if (error instanceof PaymentDeclinedError) {
          /*
           * Said HERE, on our page, rather than by reopening the provider's
           * form: its overlay covers the page, so the buyer would face the same
           * form again with this explanation hidden behind it. Their next click
           * starts a fresh order.
           */
          setError(m.pay_declined());
          return;
        }
        setError(m.pay_unconfirmed());
      }
    },
    [onConfirm],
  );

  const id = clientId();
  const locale = useLocale();

  if (!id) {
    /*
     * Payments unconfigured is a deployment state, not a crash. Everything else
     * on the page still renders, so the buyer can still read what they were
     * about to buy.
     */
    return (
      <section className="grid gap-(--space-3)" aria-label={m.pay_region()}>
        <p
          className="text-(length:--text-sm) text-(--color-text-muted)"
          role="status"
        >
          {m.pay_unavailable()}
        </p>
      </section>
    );
  }

  if (done) {
    return (
      <section className="grid gap-(--space-3)" aria-label={m.pay_region()}>
        <p
          className="text-(length:--text-sm) text-(--color-text-muted)"
          role="status"
        >
          {m.pay_received()}
        </p>
      </section>
    );
  }

  const recurring = item.kind === 'subscription';

  return (
    <section className="grid gap-(--space-3)" aria-label={m.pay_region()}>
      <PayPalScriptProvider
        options={{
          clientId: id,
          // `subscription` intent also enables the vault the recurring flow needs.
          intent: recurring ? 'subscription' : 'capture',
          vault: recurring,
          components: recurring ? 'buttons' : 'buttons,card-fields',
          // PayPal's own buttons speak the app's language too.
          locale: locale === 'es' ? 'es_MX' : 'en_US',
        }}
      >
        {!recurring && (
          <PayPalCardFieldsProvider
            createOrder={createReference}
            onApprove={(data) => approve(data.orderID)}
            onError={() => setError(m.pay_card_failed())}
          >
            {/*
             * The heading and the divider sit INSIDE the provider deliberately.
             * Advanced card processing is enabled per merchant account, and
             * where it is not the provider renders an empty element and never
             * mounts its children — so anything kept outside survives as a "Pay
             * by card" heading above an empty box, which is exactly what
             * shipped. Inside, the whole section leaves together and the
             * branded control below stands on its own.
             *
             * This is also why there is no eligibility callback here any more:
             * a child cannot report a state that prevents it from mounting.
             *
             * Four provider-origin frames in our own layout. There is no
             * `input` of ours here and there must never be one.
             */}
            <h2 className="text-(length:--text-sm) font-semibold">
              {m.pay_by_card()}
            </h2>
            <CardFields disabled={disabled} />
            <p className="flex items-center gap-(--space-3) text-(length:--text-xs) tracking-(--tracking-caps) uppercase text-(--color-text-subtle) before:h-px before:flex-1 before:bg-(--color-border) before:content-[''] after:h-px after:flex-1 after:bg-(--color-border) after:content-['']">
              or
            </p>
          </PayPalCardFieldsProvider>
        )}

        <PayPalButtons
          disabled={disabled}
          style={{ layout: 'vertical', label: 'pay' }}
          {...(recurring
            ? {
                createSubscription: createReference,
                onApprove: async (data) =>
                  approve(String(data.subscriptionID ?? '')),
              }
            : {
                createOrder: createReference,
                onApprove: async (data) => approve(String(data.orderID ?? '')),
              })}
          onError={() => setError(refusal.current ?? m.pay_start_failed())}
          onCancel={() => setCancelled(true)}
        />
      </PayPalScriptProvider>

      {cancelled && !error && (
        <p
          className="text-(length:--text-sm) text-(--color-text-muted)"
          role="status"
        >
          {m.pay_cancelled()}
        </p>
      )}

      {error && (
        <p
          className="text-(length:--text-sm) text-(--color-danger)"
          role="alert"
        >
          {error}
        </p>
      )}

      {/*
       * Who actually holds the card data, directly under the controls that
       * send it. Named rather than asserted: "your payment is secure" is
       * unfalsifiable, "processed by PayPal" is a fact about the integration.
       */}
      <p className="flex items-center justify-center gap-(--space-2) text-(length:--text-xs) font-medium text-(--color-text-subtle)">
        <LockIcon />
        {processorNote()}
      </p>
    </section>
  );
}

/** What to say about a refusal retrying cannot fix; null keeps the generic copy. */
function refusalMessage(code: string): string | null {
  if (code === 'already_subscribed') return m.pay_already_subscribed();
  if (code === 'subscription_past_due') return m.plans_past_due();
  return null;
}

/** The padlock beside the processor line. Inherits its colour from the text. */
function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="12"
      height="12"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
