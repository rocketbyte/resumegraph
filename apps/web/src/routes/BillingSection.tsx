import { useState } from 'react';
import {
  formatPrice,
  isPurchasablePlan,
  PACKS,
  planDetails,
  PLANS,
  purchaseItemLabel,
  type CheckoutItem,
  type PackId,
  type PlanId,
  type PurchaseView,
  type UsageView,
} from '@cvgs/core';
import { Badge, Button, Dialog, GlassPanel, Icon } from '../ui/index.js';

export interface BillingSectionProps {
  usage: UsageView | null;
  usageError?: boolean;
  onRetryUsage?: () => void;
  purchases?: PurchaseView[];
  /** Starts a checkout; resolves with the provider URL to navigate to. */
  onCheckout?: (item: CheckoutItem) => Promise<string>;
  onCancel?: () => Promise<void>;
  /** Injected for tests; the browser navigation that leaves for the provider. */
  navigate?: (url: string) => void;
}

type Busy = { kind: 'checkout'; id: string } | { kind: 'cancel' } | null;

const planIds = Object.keys(PLANS) as PlanId[];
const packIds = Object.keys(PACKS) as PackId[];

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : at.toLocaleDateString();
}

/**
 * The plan card, the purchase options, and the history.
 *
 * Checkout leaves for the provider's own domain, which is what keeps this app
 * out of scope for payment data: it never sees a card number, and the buyer's
 * identity stays with the provider.
 */
export function BillingSection({
  usage,
  usageError,
  onRetryUsage,
  purchases,
  onCheckout,
  onCancel,
  navigate = (url) => {
    window.location.href = url;
  },
}: BillingSectionProps) {
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState(false);

  const plan = usage ? planDetails(usage.plan) : null;
  const subscription = usage?.subscription ?? null;
  const pendingCancel = subscription?.cancel_at_period_end === true;
  const endsOn = formatDate(subscription?.current_period_end);

  async function startCheckout(item: CheckoutItem): Promise<void> {
    if (!onCheckout) return;
    const id = item.kind === 'subscription' ? item.plan : item.pack;
    setBusy({ kind: 'checkout', id });
    setError(null);
    try {
      navigate(await onCheckout(item));
    } catch {
      setError('Couldn’t start checkout. Nothing was charged — try again.');
      setBusy(null);
    }
  }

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
              <p className="account__plan-price">
                {formatPrice(plan.price_cents, plan.currency)}
                <span className="muted"> / {plan.cadence}</span>
              </p>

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
                  {usage.used} of {usage.limit} tailoring runs used ·{' '}
                  {usage.period}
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

              {/* Renewal or wind-down, never both. */}
              {pendingCancel && endsOn ? (
                <p className="account__renewal" role="status">
                  Cancelled — your {plan.name} allowance runs until {endsOn}.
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
            !pendingCancel && (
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
            You’ll approve the payment on PayPal — we never see your card.
          </p>

          <ul className="account__plan-options">
            {planIds.filter(isPurchasablePlan).map((id) => {
              const option = PLANS[id];
              const current = usage?.plan === id;
              return (
                <li key={id} className="account__plan-option">
                  <div>
                    <strong>{option.name}</strong>{' '}
                    <span className="muted">
                      {formatPrice(option.price_cents, option.currency)} /{' '}
                      {option.cadence} · {option.limit} resumes
                    </span>
                  </div>
                  {current ? (
                    <Badge tone="accent">Current</Badge>
                  ) : (
                    <Button
                      size="sm"
                      disabled={busy !== null}
                      onClick={() =>
                        void startCheckout({ kind: 'subscription', plan: id })
                      }
                    >
                      {busy?.kind === 'checkout' && busy.id === id
                        ? 'Starting…'
                        : 'Choose'}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>

          <h3 className="account__card-subtitle">One-off</h3>
          <ul className="account__plan-options">
            {packIds.map((id) => {
              const pack = PACKS[id];
              return (
                <li key={id} className="account__plan-option">
                  <div>
                    <strong>{pack.name}</strong>{' '}
                    <span className="muted">
                      {formatPrice(pack.price_cents, pack.currency)} once ·{' '}
                      {pack.credits} resume
                      {pack.credits === 1 ? '' : 's'}, never expires
                    </span>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busy !== null}
                    onClick={() =>
                      void startCheckout({ kind: 'one_time', pack: id })
                    }
                  >
                    {busy?.kind === 'checkout' && busy.id === id
                      ? 'Starting…'
                      : 'Buy'}
                  </Button>
                </li>
              );
            })}
          </ul>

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
