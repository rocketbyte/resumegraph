import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  allowanceEndsBeforePlan,
  allowanceReturnsOn,
  isPurchasablePlan,
  planDetails,
  planTerms,
  type PurchaseView,
  type UsageView,
} from '@resumegraph/core';
import { SETTINGS_CARD, SettingsRow } from './SettingsSection.js';
import { m, formatDate as formatInstant, formatDay } from '../i18n/index.js';
import {
  billingTermName,
  cadenceName,
  formatMoney,
  planIncludes,
  planTagline,
  purchaseLabel,
  unlimitedList,
  unlimitedNote,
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
  return Number.isNaN(at.getTime()) ? null : formatInstant(at);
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
  const returnsOn = usage ? allowanceReturnsOn(usage) : null;
  const unlimited =
    usage && !usage.allowance_ended ? unlimitedList(usage.plan) : null;
  const note =
    usage && !usage.allowance_ended ? unlimitedNote(usage.plan) : null;
  /* A cancelled plan outlives its allowance: two dates, never one for both. */
  const allowanceEnds = usage ? allowanceEndsBeforePlan(usage) : null;
  const allowanceEndsOn = allowanceEnds && formatDay(allowanceEnds);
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
      <div className={SETTINGS_CARD}>
        {plan && usage ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-(--space-4)">
              <div className="grid justify-items-start gap-(--space-1)">
                <Badge className="mb-(--space-1) tracking-(--tracking-caps) uppercase">
                  {m.billing_current_plan()}
                </Badge>
                <h3 className="text-(length:--text-xl) font-bold tracking-(--tracking-snug)">
                  {plan.name}
                </h3>
                <p className="text-(length:--text-sm) text-(--color-text-muted)">
                  {planTagline(usage.plan)}
                </p>
              </div>
              <div className="grid gap-(--space-1) text-right max-[48rem]:text-left">
                <p className="text-(length:--text-lg) font-semibold">
                  {formatMoney(
                    billing?.per_month_cents ?? plan.price_cents,
                    plan.currency,
                  )}
                  <span className="text-(--color-text-muted) text-(length:--text-sm) font-normal">
                    {' '}
                    / {cadenceName()}
                  </span>
                </p>
                {/* The figure that appears on a statement, and how often. */}
                {billing && !complimentary && (
                  <p className="text-(length:--text-sm) text-(--color-text-muted)">
                    {m.billing_billed_every({
                      amount: formatMoney(billing.billed_cents, plan.currency),
                      months: billing.months,
                    })}
                  </p>
                )}
              </div>
            </div>

            {grandfathered && (
              <p
                className="text-(length:--text-sm) text-(--color-text-muted)"
                role="status"
              >
                {m.billing_retired({ plan: plan.name })}
              </p>
            )}

            <div className="grid gap-(--space-2) rounded-lg bg-(--color-canvas-sunken) p-(--space-4) text-(length:--text-sm)">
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
                className="h-[6px] overflow-hidden rounded-(--radius-full) bg-(--color-surface-3)"
                role="img"
                aria-label={m.billing_usage_label({
                  used: usage.used,
                  limit: usage.limit,
                })}
              >
                <span
                  className="block h-full rounded-(--radius-full) bg-(--color-accent) transition-[width] duration-(--dur-base) ease-(--ease-out)"
                  style={{
                    width: `${Math.min(100, (usage.used / Math.max(1, usage.limit)) * 100)}%`,
                  }}
                />
              </div>
              {returnsOn && (
                <p>
                  {m.billing_left_resets({
                    remaining: usage.remaining,
                    date: formatDay(returnsOn, {
                      month: 'long',
                      day: 'numeric',
                    }),
                  })}
                </p>
              )}
              {unlimited && <p>{m.plan_unlimited_list({ list: unlimited })}</p>}
              {usage.credits > 0 && (
                <p className="text-(--color-text-muted) [&_strong]:text-(--color-text)">
                  <strong>{m.billing_extra({ count: usage.credits })}</strong>{' '}
                  {m.billing_extra_note()}
                </p>
              )}
            </div>

            {/* One line for where the subscription stands, never two. */}
            {complimentary ? (
              <p
                className="text-(length:--text-sm) text-(--color-text-muted)"
                role="status"
              >
                {endsOn
                  ? m.billing_complimentary_until({ date: endsOn })
                  : m.billing_complimentary()}
              </p>
            ) : subscription?.status === 'suspended' ? (
              <p
                className="text-(length:--text-sm) font-medium text-(--color-warning-ink)"
                role="status"
              >
                {m.billing_suspended()}
              </p>
            ) : subscription?.status === 'past_due' ? (
              <p
                className="text-(length:--text-sm) font-medium text-(--color-warning-ink)"
                role="status"
              >
                {m.billing_past_due()}{' '}
                {retryOn
                  ? m.billing_retry_on({ date: retryOn })
                  : m.billing_retry_soon()}
              </p>
            ) : pendingCancel && endsOn ? (
              <p
                className="text-(length:--text-sm) font-medium text-(--color-warning-ink)"
                role="status"
              >
                {usage.allowance_ended
                  ? m.billing_cancelled_allowance_ended({
                      plan: plan.name,
                      date: endsOn,
                    })
                  : allowanceEndsOn
                    ? m.billing_cancelled_until_month({
                        plan: plan.name,
                        allowance_date: allowanceEndsOn,
                        date: endsOn,
                      })
                    : m.billing_cancelled_until({
                        plan: plan.name,
                        date: endsOn,
                      })}
              </p>
            ) : pending && pendingBilling ? (
              <p
                className="text-(length:--text-sm) text-(--color-text-muted)"
                role="status"
              >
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
                <p className="text-(length:--text-sm) text-(--color-text-muted)">
                  {m.billing_renews_on({ date: endsOn })}
                </p>
              )
            )}

            <div className="grid gap-(--space-2)">
              <p className="text-(length:--text-xs) font-semibold tracking-(--tracking-caps) uppercase text-(--color-text-subtle)">
                {m.billing_included()}
              </p>
              <ul className="m-0 grid list-none grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-x-(--space-5) gap-y-(--space-2) p-0 text-(length:--text-sm) text-(--color-text-muted)">
                {planIncludes(usage.plan).map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-(--space-2) leading-[1.45]"
                  >
                    <IconCheck
                      size={14}
                      aria-hidden="true"
                      className="mt-[0.2em] flex-none text-(--color-accent)"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              {note && (
                <p className="text-(length:--text-sm)/[1.5] text-(--color-text)">
                  {note}
                </p>
              )}
            </div>

            <div className="-mx-(--space-5) -mb-(--space-5) flex flex-wrap items-center justify-end gap-(--space-3) rounded-b-(--radius-xl) border-t border-(--color-border) bg-(--color-canvas-sunken) px-(--space-5) py-(--space-3)">
              {error && (
                <p
                  className="mr-auto text-(length:--text-sm) text-(--color-danger)"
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
          <p className="text-(length:--text-sm) text-(--color-text-muted)">
            {m.billing_loading()}
          </p>
        )}
      </div>

      <div className={SETTINGS_CARD}>
        <h3 className="text-(length:--text-sm) font-semibold">
          {m.billing_history()}
        </h3>
        {purchases && purchases.length > 0 ? (
          <ul className="m-0 grid list-none p-0 text-(length:--text-sm)">
            {purchases.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-(--space-4) border-t border-(--color-border) py-(--space-3) first:border-t-0 first:pt-0 max-[48rem]:grid-cols-[minmax(0,1fr)_auto]"
              >
                <span className="">{purchaseLabel(p.item)}</span>
                <span className="text-(--color-text-muted) max-[48rem]:row-[2] max-[48rem]:text-(length:--text-xs)">
                  {formatInstant(p.created_at)}
                </span>
                <span className="inline-flex min-w-[5.5rem] items-center justify-end gap-(--space-2) font-medium tabular-nums">
                  {formatMoney(p.amount_cents, p.currency)}
                  {p.status === 'refunded' && (
                    <Badge className="">{m.billing_refunded()}</Badge>
                  )}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-(length:--text-sm) text-(--color-text-muted)">
            {m.billing_no_purchases()}
          </p>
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
                ? allowanceEndsOn
                  ? m.billing_cancel_until_month({
                      plan: plan?.name ?? '',
                      allowance_date: allowanceEndsOn,
                      date: endsOn,
                    })
                  : m.billing_cancel_until({
                      plan: plan?.name ?? '',
                      date: endsOn,
                    })
                : m.billing_cancel_period()}
            </p>
            <p className="text-(--color-text-muted)">
              {m.billing_extras_unaffected()}
            </p>
            <div className="mt-(--space-4) flex justify-end gap-(--space-2)">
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
