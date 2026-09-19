import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatPrice,
  isPurchasablePlan,
  planDetails,
  planTerms,
  purchaseItemLabel,
  type PurchaseView,
  type UsageView,
} from '@cvgs/core';
import { Badge, Button, Dialog, GlassPanel, Icon } from '../ui/index.js';

export interface BillingSectionProps {
  usage: UsageView | null;
  usageError?: boolean;
  onRetryUsage?: () => void;
  purchases?: PurchaseView[];
  onCancel?: () => Promise<void>;
}

type Busy = { kind: 'cancel' } | null;

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : at.toLocaleDateString();
}

/**
 * The account's own billing state: the current plan, its quota, credits,
 * renewal or wind-down, cancellation, and history.
 *
 * The catalog is deliberately NOT here (#26). What plans exist is commercial
 * content shared with the marketing site and presented on one page, `/plans`;
 * what plan *you* are on is account state and belongs on this screen. Before
 * that split this component held a second, differently-shaped list of the same
 * plans, and the two had already drifted apart.
 *
 * Checkout still leaves for the provider's own domain, which is what keeps this
 * app out of scope for payment data: it never sees a card number, and the
 * buyer's identity stays with the provider.
 */
export function BillingSection({
  usage,
  usageError,
  onRetryUsage,
  purchases,
  onCancel,
}: BillingSectionProps) {
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const plan = usage ? planDetails(usage.plan) : null;
  const subscription = usage?.subscription ?? null;
  const pendingCancel = subscription?.cancel_at_period_end === true;
  /* Granted by hand: nothing is billed, renewed, or cancellable here. */
  const complimentary = subscription?.complimentary === true;
  const endsOn = formatDate(subscription?.current_period_end);
  const pending = subscription?.pending_term;
  const pendingBilling =
    usage && pending ? planTerms(usage.plan)?.[pending.term] : undefined;
  const retryOn = formatDate(subscription?.payment_retry_at);

  /*
   * What is actually billed, not a per-month rate nobody is charged.
   *
   * A record with no term is monthly — that is what absence means — so the
   * lookup falls back rather than hiding the figure. A plan sold at one flat
   * price has no terms map and keeps its own price.
   */
  const term = usage ? (subscription?.term ?? 'monthly') : null;
  const billing = usage && term ? planTerms(usage.plan)?.[term] : undefined;

  /*
   * A plan we no longer sell, held by someone who is still paying for it.
   *
   * Stated as a fact about their account, not as a problem to fix: they are
   * grandfathered at their price and their allowance for as long as they want
   * it, and nothing on this screen should read as a prompt to give that up.
   */
  const grandfathered = usage
    ? !isPurchasablePlan(usage.plan) && subscription !== null
    : false;

  async function cancel(): Promise<void> {
    if (!onCancel) return;
    setBusy({ kind: 'cancel' });
    setError(null);
    try {
      await onCancel();
      setConfirmCancel(false);
    } catch {
      setError('Couldn’t cancel. Your plan is unchanged — try again.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="account__billing">
        <GlassPanel className="account__card">
          <Badge tone="accent" className="account__plan-tag">
            Current plan
          </Badge>

          {plan && usage ? (
            <>
              <h2 className="account__plan-name">{plan.name}</h2>
              <p className="muted">{plan.tagline}</p>
              <p className="account__plan-price">
                {formatPrice(
                  billing?.per_month_cents ?? plan.price_cents,
                  plan.currency,
                )}
                <span className="muted"> / {plan.cadence}</span>
              </p>

              {/* The figure that appears on a statement, and how often. Beside
                  the per-month rate, never instead of it. */}
              {billing && !complimentary && (
                <p className="muted account__plan-billed">
                  {formatPrice(billing.billed_cents, plan.currency)} billed
                  every{' '}
                  {billing.months === 1 ? 'month' : `${billing.months} months`}
                </p>
              )}

              {grandfathered && (
                <p className="account__plan-note muted" role="status">
                  {plan.name} is no longer sold. Yours keeps working exactly as
                  it does today, at this price, for as long as you want it.
                </p>
              )}

              <ul className="account__includes">
                {plan.includes.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={16} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>

              <div className="account__quota">
                <div
                  className="account__quota-bar"
                  role="img"
                  aria-label={`${usage.used} of ${usage.limit} runs used this period`}
                >
                  <span
                    className="account__quota-fill"
                    style={{
                      width: `${Math.min(100, (usage.used / Math.max(1, usage.limit)) * 100)}%`,
                    }}
                  />
                </div>
                <p className="muted">
                  {/* The same unit the rail and the credits line use. */}
                  {usage.used} of {usage.limit} resumes used · {usage.period}
                </p>
              </div>

              {usage.credits > 0 && (
                <p className="account__credits">
                  <strong>
                    {usage.credits} extra{' '}
                    {usage.credits === 1 ? 'resume' : 'resumes'}
                  </strong>{' '}
                  <span className="muted">
                    — used after your monthly allowance runs out. They never
                    expire.
                  </span>
                </p>
              )}

              {/* One line for where the subscription stands, never two. */}
              {complimentary ? (
                <p className="muted" role="status">
                  {endsOn
                    ? `Complimentary — no charge, until ${endsOn}.`
                    : 'Complimentary — no charge.'}
                </p>
              ) : subscription?.status === 'suspended' ? (
                <p className="account__renewal" role="status">
                  On hold after failed payments — you’re on the Free allowance
                  until it’s resolved in PayPal.
                </p>
              ) : subscription?.status === 'past_due' ? (
                <p className="account__renewal" role="status">
                  Your last payment didn’t go through.{' '}
                  {retryOn
                    ? `PayPal will try again on ${retryOn}.`
                    : 'PayPal will try again shortly.'}
                </p>
              ) : pendingCancel && endsOn ? (
                <p className="account__renewal" role="status">
                  Cancelled — your {plan.name} allowance runs until {endsOn}.
                </p>
              ) : pending && pendingBilling ? (
                <p className="muted" role="status">
                  {endsOn
                    ? `Renews on ${endsOn}`
                    : 'Renews at the next renewal'}{' '}
                  on {pending.term} billing —{' '}
                  {formatPrice(pendingBilling.billed_cents, plan.currency)}{' '}
                  every{' '}
                  {pendingBilling.months === 1
                    ? 'month'
                    : `${pendingBilling.months} months`}
                  .
                </p>
              ) : (
                subscription?.status === 'active' &&
                endsOn && <p className="muted">Renews on {endsOn}.</p>
              )}
            </>
          ) : usageError ? (
            /* The plan card is where a failed usage lookup is recoverable —
               it degrades to a retry rather than a blank panel. */
            <>
              <p className="muted">Couldn’t load your plan.</p>
              <Button variant="secondary" size="sm" onClick={onRetryUsage}>
                Retry
              </Button>
            </>
          ) : (
            <p className="muted">Loading your plan…</p>
          )}

          {subscription &&
            subscription.status !== 'ended' &&
            !pendingCancel &&
            !complimentary && (
              <div className="account__plan-actions">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel subscription
                </Button>
              </div>
            )}
        </GlassPanel>

        <GlassPanel className="account__card">
          <h2 className="account__card-title">Change plan</h2>
          <p className="muted">
            Compare the plans side by side, or buy just the resumes you need.
            You’ll approve the payment on PayPal — we never see your card.
          </p>

          {/* A page, so this is ordinary navigation: it can be opened in a new
              tab, bookmarked, and returned from with the back button. */}
          <Link to="/plans" className="ui-btn ui-btn--primary ui-btn--md">
            See plans
          </Link>

          {error && (
            <p
              className="account__save-note account__save-note--error"
              role="alert"
            >
              {error}
            </p>
          )}
        </GlassPanel>
      </div>

      <GlassPanel className="account__card">
        <h2 className="account__card-title">Purchase history</h2>
        {purchases && purchases.length > 0 ? (
          <ul className="account__purchases">
            {purchases.map((p) => (
              <li key={p.id} className="account__purchase">
                <span>{purchaseItemLabel(p.item)}</span>
                <span className="muted">
                  {formatPrice(p.amount_cents, p.currency)}
                  {p.status === 'refunded' && ' · refunded'}
                </span>
                <span className="muted">
                  {new Date(p.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No purchases yet.</p>
        )}
      </GlassPanel>

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Cancel subscription?"
      >
        <p>
          {endsOn
            ? `Your ${plan?.name ?? ''} allowance stays available until ${endsOn}. After that your account returns to the Free plan.`
            : 'Your allowance stays available until the end of the period you have paid for. After that your account returns to the Free plan.'}
        </p>
        <p className="muted">
          Any extra resumes you bought are unaffected — they never expire.
        </p>
        <div className="account__plan-actions">
          <Button
            variant="secondary"
            onClick={() => setConfirmCancel(false)}
            disabled={busy?.kind === 'cancel'}
          >
            Keep my plan
          </Button>
          <Button
            onClick={() => void cancel()}
            disabled={busy?.kind === 'cancel'}
          >
            {busy?.kind === 'cancel' ? 'Cancelling…' : 'Cancel subscription'}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
