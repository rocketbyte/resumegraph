import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  inviteTier,
  parseCheckoutIntent,
  planDetails,
  type ReferralInvite,
  type Checkout as StartedCheckout,
  type CheckoutItem,
} from '@resumegraph/core';
import { OrderSummary } from '../features/checkout/OrderSummary.js';
import { CheckoutAssurances } from '../features/checkout/CheckoutAssurances.js';
import { CheckoutPayment } from '../features/checkout/CheckoutPayment.js';
import { FlowStatus } from '../features/checkout/FlowStatus.js';
import { PaymentMarks } from '../features/checkout/PaymentMarks.js';
import { PlanInclusions } from '../features/checkout/PlanInclusions.js';
import { ReferralCodeField } from '../features/checkout/ReferralCodeField.js';
import { orderSummaryLabels } from '../features/checkout/orderSummaryLabels.js';
import { m, rich } from '../i18n/index.js';
import { IconArrowLeft, IconCircleCheck } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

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
  /** Injected for tests; how leaving the page happens. */
  onBack?: () => void;
  /**
   * The buyer's referral discount, when they have one (#160). The summary shows
   * it on exactly the items the server will discount.
   */
  invite?: ReferralInvite | null;
  /** The buyer may still apply a referral code or a coupon here. */
  canApplyCode?: boolean;
  /** Applies a referral code or a coupon; the summary follows from `invite` or `freeForever`. */
  onApplyCode?: (code: string) => Promise<void>;
  /** A coupon made the account's plan free with no end (#164): nothing to pay. */
  freeForever?: boolean;
}

/**
 * Where a selection becomes a payment.
 *
 * Rendered OUTSIDE the app's shell, like the plan decision that precedes it.
 * The rail is a column of invitations to go and do something else, and putting
 * it beside a payment is asking someone mid-transaction to reconsider — the
 * two screens of this flow now read as one flow rather than as a decision page
 * followed by a workspace screen that happens to take money.
 *
 * Taking the rail away removes every other way off the page, so the page owes
 * the reader an exit: the back button is that, and it returns them wherever they came
 * from rather than to a fixed screen.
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
  onBack,
  invite = null,
  canApplyCode = false,
  onApplyCode,
  freeForever = false,
}: CheckoutProps) {
  const [params] = useSearchParams();
  const navigate = useNavigate();

  /*
   * Back goes wherever they came from, not to a fixed screen. This page is
   * reached from the plan decision, from a locked feature's paywall, and from
   * a link — sending everyone to /plans would strand two of those three, and
   * would send someone who arrived from a paywall to a page they had already
   * decided against.
   */
  const goBack = onBack ?? (() => navigate(-1));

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
      <div className="min-h-screen overflow-y-auto bg-ground px-(--space-5) pt-(--space-5) pb-(--space-8) text-(--color-text)">
        <div className="mx-auto mb-(--space-6) flex max-w-[74rem] items-center justify-between gap-(--space-4)">
          <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={goBack}
          >
            <IconArrowLeft />
            {m.common_back()}
          </Button>
        </div>
        <section className="mx-auto max-w-[74rem]">
          <header className="mb-(--space-2) grid gap-(--space-2)">
            <h1 className="text-(length:--text-3xl) leading-(--leading-tight) font-bold tracking-(--tracking-tight)">
              {m.checkout_title()}
            </h1>
          </header>
          {/*
           * A stale or hand-edited link is an ordinary event, not a failure. No
           * error tone, no report to error tracking — just the way back to the
           * one page where a plan can be chosen.
           */}
          <p className="text-(length:--text-sm) text-(--color-text-muted)">
            {rich(m.checkout_unknown, {
              choose: <Link to="/upgrade">{m.checkout_choose_plan()}</Link>,
            })}
          </p>
        </section>
      </div>
    );
  }

  /* The plan's name when a coupon made it free; a credits order is still paid. */
  const free =
    freeForever && item.kind === 'subscription'
      ? planDetails(item.plan).name
      : null;

  return (
    <div className="min-h-screen overflow-y-auto bg-ground px-(--space-5) pt-(--space-5) pb-(--space-8) text-(--color-text)">
      {/*
       * The exit and the reader's position, on one line. The exit is the only
       * way off this page that is not the browser's own — the page renders
       * without the rail, see the note above — so it stays first in the source
       * and first in the corner the eye checks.
       */}
      <div className="mx-auto mb-(--space-6) flex max-w-[74rem] items-center justify-between gap-(--space-4)">
        <Button
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={goBack}
        >
          <IconArrowLeft />
          {m.common_back()}
        </Button>
        <FlowStatus />
      </div>

      <section className="mx-auto max-w-[74rem]">
        <div className="grid grid-cols-1 items-start gap-(--space-5) min-[64rem]:grid-cols-[minmax(0,1.5fr)_minmax(22rem,0.85fr)]">
          {/*
           * WHAT is being bought. First in the source, so a narrow screen
           * reads the case for the purchase before the means of making it.
           */}
          <div className="grid min-w-0 content-start gap-(--space-4)">
            <header className="mb-(--space-2) grid gap-(--space-2)">
              <h1 className="text-(length:--text-3xl) leading-(--leading-tight) font-bold tracking-(--tracking-tight)">
                {m.checkout_title()}
              </h1>
              <p className="max-w-[52ch] text-(length:--text-base) text-pretty text-(--color-text-muted)">
                {m.checkout_lede()}
              </p>
            </header>

            <PlanInclusions item={item} />
            <CheckoutAssurances />
          </div>

          {/*
           * The money and the means of paying it, in ONE docked panel.
           *
           * The payment controls are the summary's `action` rather than a card
           * beside it — that prop exists precisely so the component can state
           * what a selection IS while the surface supplies what acting on it
           * DOES. Splitting them put the amount in one card and the button
           * that charges it in another, which asks the buyer to hold a figure
           * in their head while they reach for a control that never repeats
           * it. Here the button sits directly under the number it charges.
           */}
          <aside className="min-[64rem]:sticky min-[64rem]:top-(--space-5) min-[64rem]:grid min-[64rem]:gap-(--space-3)">
            <OrderSummary
              item={item}
              labels={orderSummaryLabels()}
              referralDiscount={inviteTier(invite, item)}
              free={free !== null}
              onQuantity={setQuantity}
              onPurchasable={setPurchasable}
              action={
                free ? (
                  <div className="grid gap-(--space-3)">
                    <p
                      role="status"
                      className="m-0 flex items-center gap-(--space-2) text-(length:--text-sm) font-semibold text-(--color-success-ink)"
                    >
                      <IconCircleCheck
                        className="size-5 flex-none"
                        stroke={1.75}
                      />
                      {m.checkout_coupon_applied({ plan: free })}
                    </p>
                    <Button size="lg" onClick={() => navigate('/')}>
                      {m.checkout_start_plan({ plan: free })}
                    </Button>
                  </div>
                ) : (
                  <CheckoutPayment
                    item={item}
                    disabled={!purchasable}
                    onStartCheckout={onStartCheckout}
                    onConfirm={onConfirm}
                  />
                )
              }
            />
            {/*
             * Under the money it changes: applying a code here re-prices the
             * summary above before anything is charged.
             */}
            <ReferralCodeField
              item={item}
              invite={invite}
              canApply={canApplyCode}
              onApply={onApplyCode}
            />
            {/*
             * The design places an "agree to our Terms and Refund policy" line
             * here. It is deliberately NOT rendered — see `checkoutCopy.ts`:
             * neither page exists in this repository, so the line would assert
             * an agreement to documents nobody can read, and both links would
             * fall through the shell's catch-all into the Documents list.
             */}
          </aside>
        </div>

        {/*
         * Centred under both columns rather than tucked into the payment
         * panel. These marks answer "is this safe and will my card work",
         * which is a question about the page, not about one control on it.
         */}
        <PaymentMarks />
      </section>
    </div>
  );
}
