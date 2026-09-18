import { useCallback, useState } from 'react';
import {
  PayPalButtons,
  PayPalCardFieldsProvider,
  PayPalScriptProvider,
} from '@paypal/react-paypal-js';
import {
  PaymentDeclinedError,
  type Checkout,
  type CheckoutItem,
} from '@cvgs/core';
import { CardFields } from './CardFields.js';
import { PROCESSOR_NOTE } from './checkoutCopy.js';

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
   * The reference comes from OUR server, which derives the amount from the
   * catalog. The browser never names a price — it asks for a checkout of an
   * item and receives a reference to one already priced.
   */
  const createReference = useCallback(async () => {
    setCancelled(false);
    setError(null);
    const checkout = await onStartCheckout(item);
    return checkout.reference;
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
        setError('That payment did not complete. You can try another card.');
      } catch (error) {
        if (error instanceof PaymentDeclinedError) {
          /*
           * Said HERE, on our page, rather than by reopening the provider's
           * form: its overlay covers the page, so the buyer would face the same
           * form again with this explanation hidden behind it. Their next click
           * starts a fresh order.
           */
          setError(
            'Your card was declined and you haven’t been charged. Try another card or payment method.',
          );
          return;
        }
        setError(
          'We could not confirm the payment. If you were charged, it will appear shortly.',
        );
      }
    },
    [onConfirm],
  );

  const id = clientId();

  if (!id) {
    /*
     * Payments unconfigured is a deployment state, not a crash. Everything else
     * on the page still renders, so the buyer can still read what they were
     * about to buy.
     */
    return (
      <section className="checkout-pay" aria-label="Payment">
        <p className="checkout-pay__unavailable" role="status">
          Payments aren’t available right now. Please try again later.
        </p>
      </section>
    );
  }

  if (done) {
    return (
      <section className="checkout-pay" aria-label="Payment">
        <p className="checkout-pay__done" role="status">
          Payment received — your account is being updated.
        </p>
      </section>
    );
  }

  const recurring = item.kind === 'subscription';

  return (
    <section className="checkout-pay" aria-label="Payment">
      <PayPalScriptProvider
        options={{
          clientId: id,
          // `subscription` intent also enables the vault the recurring flow needs.
          intent: recurring ? 'subscription' : 'capture',
          vault: recurring,
          components: recurring ? 'buttons' : 'buttons,card-fields',
        }}
      >
        {!recurring && (
          <PayPalCardFieldsProvider
            createOrder={createReference}
            onApprove={(data) => approve(data.orderID)}
            onError={() =>
              setError('That card could not be processed. Try another.')
            }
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
            <h2 className="checkout-pay__heading">Pay by card</h2>
            <CardFields disabled={disabled} />
            <p className="checkout-pay__or">or</p>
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
          onError={() =>
            setError('The payment could not be started. Please try again.')
          }
          onCancel={() => setCancelled(true)}
        />
      </PayPalScriptProvider>

      {cancelled && !error && (
        <p className="checkout-pay__cancelled" role="status">
          Payment cancelled — you haven’t been charged.
        </p>
      )}

      {error && (
        <p className="checkout-pay__error" role="alert">
          {error}
        </p>
      )}

      {/*
       * Who actually holds the card data, directly under the controls that
       * send it. Named rather than asserted: "your payment is secure" is
       * unfalsifiable, "processed by PayPal" is a fact about the integration.
       */}
      <p className="checkout-pay__processor">
        <LockIcon />
        {PROCESSOR_NOTE}
      </p>
    </section>
  );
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
