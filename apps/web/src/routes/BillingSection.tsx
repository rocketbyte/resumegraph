import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  isPurchasablePlan,
  planDetails,
  planTerms,
  type PurchaseView,
  type UsageView,
} from '@resumegraph/core';
import { SettingsRow } from './SettingsSection.js';
import { m, formatDate as formatDay } from '../i18n/index.js';
import {
  billingTermName,
  cadenceName,
  formatMoney,
  planIncludes,
  planTagline,
  purchaseLabel,
} from '../i18n/core-text.js';
import { IconCheck } from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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
  return Number.isNaN(at.getTime()) ? null : formatDay(at);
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
      setError(m.billing_cancel_failed());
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
                <Badge className="billing-plan__tag">
                  {m.billing_current_plan()}
                </Badge>
                <h3 className="billing-plan__name">{plan.name}</h3>
                <p className="settings__row-detail">
                  {planTagline(usage.plan)}
                </p>
              </div>
              <div className="billing-plan__price">
                <p className="billing-plan__amount">
                  {formatMoney(
                    billing?.per_month_cents ?? plan.price_cents,
                    plan.currency,
                  )}
                  <span className="muted"> / {cadenceName()}</span>
                </p>
                {/* The figure that appears on a statement, and how often. */}
                {billing && !complimentary && (
                  <p className="settings__row-detail">
                    {m.billing_billed_every({
                      amount: formatMoney(billing.billed_cents, plan.currency),
                      months: billing.months,
                    })}
                  </p>
                )}
              </div>
            </div>

            {grandfathered && (
              <p className="billing-plan__note" role="status">
                {m.billing_retired({ plan: plan.name })}
              </p>
            )}

            <div className="billing-plan__usage">
              <p>
                {/* The same unit the rail and the credits line use. */}
                {m.billing_usage({
                  used: usage.used,
                  limit: usage.limit,
                  period: /^\d{4}-\d{2}$/.test(usage.period)
                    ? formatDay(`${usage.period}-15`, {
                        month: 'long',
                        year: 'numeric',
                      })
                    : usage.period,
                })}
              </p>
              <div
                className="billing-plan__meter"
                role="img"
                aria-label={m.billing_usage_label({
                  used: usage.used,
                  limit: usage.limit,
                })}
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
                  <strong>{m.billing_extra({ count: usage.credits })}</strong>{' '}
                  {m.billing_extra_note()}
                </p>
              )}
            </div>

            {/* One line for where the subscription stands, never two. */}
            {complimentary ? (
              <p className="billing-plan__status" role="status">
                {endsOn
                  ? m.billing_complimentary_until({ date: endsOn })
                  : m.billing_complimentary()}
              </p>
            ) : subscription?.status === 'suspended' ? (
              <p
                className="billing-plan__status billing-plan__status--warn"
                role="status"
              >
                {m.billing_suspended()}
              </p>
            ) : subscription?.status === 'past_due' ? (
              <p
                className="billing-plan__status billing-plan__status--warn"
                role="status"
              >
                {m.billing_past_due()}{' '}
                {retryOn
                  ? m.billing_retry_on({ date: retryOn })
                  : m.billing_retry_soon()}
              </p>
            ) : pendingCancel && endsOn ? (
              <p
                className="billing-plan__status billing-plan__status--warn"
                role="status"
              >
                {m.billing_cancelled_until({ plan: plan.name, date: endsOn })}
              </p>
            ) : pending && pendingBilling ? (
              <p className="billing-plan__status" role="status">
                {endsOn
                  ? m.billing_renews_term_on({
                      date: endsOn,
                      term: billingTermName(pending.term),
                      amount: formatMoney(
                        pendingBilling.billed_cents,
                        plan.currency,
                      ),
                      months: pendingBilling.months,
                    })
                  : m.billing_renews_term_next({
                      term: billingTermName(pending.term),
                      amount: formatMoney(
                        pendingBilling.billed_cents,
                        plan.currency,
                      ),
                      months: pendingBilling.months,
                    })}
              </p>
            ) : (
              subscription?.status === 'active' &&
              endsOn && (
                <p className="billing-plan__status">
                  {m.billing_renews_on({ date: endsOn })}
                </p>
              )
            )}

            <div className="billing-plan__includes-block">
              <p className="billing-plan__label">{m.billing_included()}</p>
              <ul className="billing-plan__includes">
                {planIncludes(usage.plan).map((item) => (
                  <li key={item}>
                    <IconCheck size={14} aria-hidden="true" />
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
                  {m.billing_cancel_subscription()}
                </Button>
              )}
              {/* A page, so this is ordinary navigation: it can be opened in a
                  new tab, bookmarked, and returned from with the back button. */}
              <Link
                to="/upgrade"
                className={buttonVariants({ variant: 'outline', size: 'sm' })}
              >
                {m.plan_see_plans()}
              </Link>
            </div>
          </>
        ) : usageError ? (
          /* The plan card is where a failed usage lookup is recoverable — it
             degrades to a retry rather than a blank panel. */
          <SettingsRow label={m.billing_load_failed()}>
            <Button variant="outline" size="sm" onClick={onRetryUsage}>
              {m.common_retry()}
            </Button>
          </SettingsRow>
        ) : (
          <p className="settings__row-detail">{m.billing_loading()}</p>
        )}
      </div>

      <div className="settings__card">
        <h3 className="settings__card-title">{m.billing_history()}</h3>
        {purchases && purchases.length > 0 ? (
          <ul className="billing-history">
            {purchases.map((p) => (
              <li key={p.id} className="billing-history__row">
                <span className="billing-history__item">
                  {purchaseLabel(p.item)}
                </span>
                <span className="billing-history__date">
                  {formatDay(p.created_at)}
                </span>
                <span className="billing-history__amount">
                  {formatMoney(p.amount_cents, p.currency)}
                  {p.status === 'refunded' && (
                    <Badge className="billing-history__refunded">
                      {m.billing_refunded()}
                    </Badge>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="settings__row-detail">{m.billing_no_purchases()}</p>
        )}
      </div>

      <Dialog
        open={confirmCancel}
        onOpenChange={(next) => {
          if (!next) setConfirmCancel(false);
        }}
      >
        <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
          <DialogHeader>
            <DialogTitle>{m.billing_cancel_title()}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p>
              {endsOn
                ? m.billing_cancel_until({
                    plan: plan?.name ?? '',
                    date: endsOn,
                  })
                : m.billing_cancel_period()}
            </p>
            <p className="muted">{m.billing_extras_unaffected()}</p>
            <div className="dialog-actions">
              <Button
                variant="outline"
                onClick={() => setConfirmCancel(false)}
                disabled={busy?.kind === 'cancel'}
              >
                {m.billing_keep_plan()}
              </Button>
              <Button
                onClick={() => void cancel()}
                disabled={busy?.kind === 'cancel'}
              >
                {busy?.kind === 'cancel'
                  ? m.billing_cancelling()
                  : m.billing_cancel_subscription()}
              </Button>
            </div>
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}
