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
import { Badge, Button, Dialog, Icon } from '../ui/index.js';
import { SettingsRow } from './SettingsSection.js';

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

  const cancellable =
    subscription !== null &&
    subscription.status !== 'ended' &&
    !pendingCancel &&
    !complimentary;

  return (
    <>
      <div className="settings__card billing-plan">
        {plan && usage ? (
          <>
            <div className="billing-plan__head">
              <div className="billing-plan__identity">
                <Badge tone="accent" className="billing-plan__tag">
                  Current plan
                </Badge>
                <h3 className="billing-plan__name">{plan.name}</h3>
                <p className="settings__row-detail">{plan.tagline}</p>
              </div>
              <div className="billing-plan__price">
                <p className="billing-plan__amount">
                  {formatPrice(
                    billing?.per_month_cents ?? plan.price_cents,
                    plan.currency,
                  )}
                  <span className="muted"> / {plan.cadence}</span>
                </p>
                {/* The figure that appears on a statement, and how often. */}
                {billing && !complimentary && (
                  <p className="settings__row-detail">
                    {formatPrice(billing.billed_cents, plan.currency)} billed
                    every{' '}
                    {billing.months === 1
                      ? 'month'
                      : `${billing.months} months`}
                  </p>
                )}
              </div>
            </div>

            {grandfathered && (
              <p className="billing-plan__note" role="status">
                {plan.name} is no longer sold. Yours keeps working exactly as it
                does today, at this price, for as long as you want it.
              </p>
            )}

            <div className="billing-plan__usage">
              <p>
                {/* The same unit the rail and the credits line use. */}
                {usage.used} of {usage.limit} resumes used · {usage.period}
              </p>
              <div
                className="billing-plan__meter"
                role="img"
                aria-label={`${usage.used} of ${usage.limit} runs used this period`}
              >
                <span
                  className="billing-plan__meter-fill"
                  style={{
                    width: `${Math.min(100, (usage.used / Math.max(1, usage.limit)) * 100)}%`,
                  }}
                />
              </div>
              {usage.credits > 0 && (
                <p className="billing-plan__credits">
                  <strong>
                    {usage.credits} extra{' '}
                    {usage.credits === 1 ? 'resume' : 'resumes'}
                  </strong>{' '}
                  — used after your monthly allowance runs out. They never
                  expire.
                </p>
              )}
            </div>

            {/* One line for where the subscription stands, never two. */}
            {complimentary ? (
              <p className="billing-plan__status" role="status">
                {endsOn
                  ? `Complimentary — no charge, until ${endsOn}.`
                  : 'Complimentary — no charge.'}
              </p>
            ) : subscription?.status === 'suspended' ? (
              <p
                className="billing-plan__status billing-plan__status--warn"
                role="status"
              >
                On hold after failed payments — you’re on the Free allowance
                until it’s resolved in PayPal.
              </p>
            ) : subscription?.status === 'past_due' ? (
              <p
                className="billing-plan__status billing-plan__status--warn"
                role="status"
              >
                Your last payment didn’t go through.{' '}
                {retryOn
                  ? `PayPal will try again on ${retryOn}.`
                  : 'PayPal will try again shortly.'}
              </p>
            ) : pendingCancel && endsOn ? (
              <p
                className="billing-plan__status billing-plan__status--warn"
                role="status"
              >
                Cancelled — your {plan.name} allowance runs until {endsOn}.
              </p>
            ) : pending && pendingBilling ? (
              <p className="billing-plan__status" role="status">
                {endsOn ? `Renews on ${endsOn}` : 'Renews at the next renewal'}{' '}
                on {pending.term} billing —{' '}
                {formatPrice(pendingBilling.billed_cents, plan.currency)} every{' '}
                {pendingBilling.months === 1
                  ? 'month'
                  : `${pendingBilling.months} months`}
                .
              </p>
            ) : (
              subscription?.status === 'active' &&
              endsOn && (
                <p className="billing-plan__status">Renews on {endsOn}.</p>
              )
            )}

            <div className="billing-plan__includes-block">
              <p className="billing-plan__label">Included</p>
              <ul className="billing-plan__includes">
                {plan.includes.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={14} aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="settings__footer">
              {error && (
                <p
                  className="settings__note settings__note--error"
                  role="alert"
                >
                  {error}
                </p>
              )}
              {cancellable && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmCancel(true)}
                >
                  Cancel subscription
                </Button>
              )}
              {/* A page, so this is ordinary navigation: it can be opened in a
                  new tab, bookmarked, and returned from with the back button. */}
              <Link to="/plans" className="ui-btn ui-btn--secondary ui-btn--sm">
                See plans
              </Link>
            </div>
          </>
        ) : usageError ? (
          /* The plan card is where a failed usage lookup is recoverable — it
             degrades to a retry rather than a blank panel. */
          <SettingsRow label="Couldn’t load your plan.">
            <Button variant="secondary" size="sm" onClick={onRetryUsage}>
              Retry
            </Button>
          </SettingsRow>
        ) : (
          <p className="settings__row-detail">Loading your plan…</p>
        )}
      </div>

      <div className="settings__card">
        <h3 className="settings__card-title">Purchase history</h3>
        {purchases && purchases.length > 0 ? (
          <ul className="billing-history">
            {purchases.map((p) => (
              <li key={p.id} className="billing-history__row">
                <span className="billing-history__item">
                  {purchaseItemLabel(p.item)}
                </span>
                <span className="billing-history__date">
                  {new Date(p.created_at).toLocaleDateString()}
                </span>
                <span className="billing-history__amount">
                  {formatPrice(p.amount_cents, p.currency)}
                  {p.status === 'refunded' && (
                    <Badge className="billing-history__refunded">
                      refunded
                    </Badge>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="settings__row-detail">No purchases yet.</p>
        )}
      </div>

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
        <div className="dialog-actions">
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
