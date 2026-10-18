import { planDetails, type UsageView } from '@resumegraph/core';
import { billingTermName } from '../../i18n/core-text.js';
import { m, formatDate } from '../../i18n/index.js';

export function formatDay(iso: string | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : formatDate(at);
}

/**
 * The one-line confirmation owed for a change between two views of the same
 * account, or null when nothing the owner should hear about happened.
 *
 * Only transitions are announced. Standing conditions — a payment past due, a
 * suspended plan — are a banner, which stays until the condition does.
 */
export function describeTransition(
  previous: UsageView,
  next: UsageView,
): string | null {
  const was = previous.subscription;
  const now = next.subscription;
  if (!now || now.revision === was?.revision) return null;
  const name = planDetails(next.plan).name;

  if (!was || was.status === 'ended') {
    return now.status === 'active' ? m.toast_welcome({ plan: name }) : null;
  }
  if (
    now.status === 'active' &&
    (was.status === 'past_due' || was.status === 'suspended')
  ) {
    return m.toast_reactivated({ plan: name });
  }
  if (!was.cancel_at_period_end && now.cancel_at_period_end) {
    const ends = formatDay(now.current_period_end);
    return ends
      ? m.toast_cancelled_until({ plan: name, date: ends })
      : m.toast_cancelled();
  }
  if (now.pending_term && now.pending_term.term !== was.pending_term?.term) {
    const on = formatDay(now.pending_term.effective_at);
    return on
      ? m.toast_switch_on({
          term: billingTermName(now.pending_term.term),
          date: on,
        })
      : m.toast_switch({ term: billingTermName(now.pending_term.term) });
  }
  if (was.pending_term && !now.pending_term) {
    return now.term !== was.term
      ? m.toast_now_billed({ term: billingTermName(now.term ?? 'monthly') })
      : m.toast_keeping({ term: billingTermName(now.term ?? 'monthly') });
  }
  if (
    now.status === 'active' &&
    now.current_period_end &&
    now.current_period_end !== was.current_period_end
  ) {
    const next = formatDay(now.current_period_end);
    return next ? m.toast_renewed({ plan: name, date: next }) : null;
  }
  return null;
}
