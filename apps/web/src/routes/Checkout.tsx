import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  parseCheckoutIntent,
  type Checkout as StartedCheckout,
  type CheckoutItem,
} from '@cvgs/core';
import { OrderSummary } from '@cvgs/ui-billing';
import { CheckoutPayment } from '../features/checkout/CheckoutPayment.js';
import '../features/checkout/checkout.css';

export interface CheckoutProps {
  /** Starts a checkout at the provider; resolves with both completion routes. */
  /*
   * The port's own type, not a copy of its shape. `approval_url` is OPTIONAL
   * there — a card stored to be billed later completes entirely in this page
   * and has no provider-hosted route — and a local re-declaration that insists
   * on it would compile until the day an adapter legitimately omits it.
   */
  onStartCheckout: (item: CheckoutItem) => Promise<StartedCheckout>;
  /** Applies an approved checkout. Resolves true when it actually applied. */
  onConfirm: (reference: string) => Promise<boolean>;
  /** Injected for tests; the browser navigation that leaves for the provider. */
  navigate?: (url: string) => void;
}

/**
 * Where a selection becomes a payment.
 *
 * The link names WHAT is being bought; every amount comes from the catalog,
 * here and again on the server when the checkout starts. There is no parameter
 * in which a price can be named, which is what makes a hand-edited link
 * harmless rather than a discount — editing the plan selects a different
 * catalog entry at its own real price.
 *
 * This page owns none of the arithmetic. `OrderSummary` derives every figure
 * and reports whether the current selection can be bought; the page's single
 * responsibility is turning a confirmed selection into a payment.
 */
export function Checkout({
  onStartCheckout,
  onConfirm,
  navigate,
}: CheckoutProps) {
  const [params] = useSearchParams();

  /*
   * The same parser the plans page uses. Everything ambiguous — an unknown id,
   * a retired plan, a term the plan does not offer, both a plan and a quantity,
   * a quantity out of range — resolves to no selection, which is an ordinary
   * state for this page and never an error.
   */
  const intent = useMemo(
    () =>
      parseCheckoutIntent({
        plan: params.get('plan'),
        term: params.get('term'),
        credits: params.get('credits'),
      }),
    [params],
  );

  /* An on-demand quantity the buyer has changed since arriving. */
  const [quantity, setQuantity] = useState<number | null>(null);
  const [purchasable, setPurchasable] = useState(true);

  const item: CheckoutItem | null = useMemo(() => {
    if (!intent) return null;
    if (intent.kind === 'credits' && quantity !== null) {
      return { ...intent, quantity };
    }
    return intent;
  }, [intent, quantity]);

  if (!item) {
    return (
      <section className="checkout-page">
        <header className="checkout-page__head">
          <h1 className="checkout-page__title">Checkout</h1>
        </header>
        {/*
         * A stale or hand-edited link is an ordinary event, not a failure. No
         * error tone, no report to error tracking — just the way back to the
         * one page where a plan can be chosen.
         */}
        <p className="checkout-page__empty">
          This link doesn’t name anything we can sell right now — it may be for
          a plan we’ve retired. <Link to="/plans">Choose a plan</Link> to
          continue.
        </p>
      </section>
    );
  }

  return (
    <section className="checkout-page">
      <header className="checkout-page__head">
        <h1 className="checkout-page__title">Checkout</h1>
        <p className="checkout-page__lede">
          Review what you’re paying for, then complete the payment below.
        </p>
      </header>

      <div className="checkout-page__grid">
        <OrderSummary
          item={item}
          onQuantity={setQuantity}
          onPurchasable={setPurchasable}
        />
        <CheckoutPayment
          item={item}
          disabled={!purchasable}
          onStartCheckout={onStartCheckout}
          onConfirm={onConfirm}
          navigate={navigate}
        />
      </div>
    </section>
  );
}
