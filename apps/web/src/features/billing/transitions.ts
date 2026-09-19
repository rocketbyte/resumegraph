import { planDetails, type UsageView } from '@cvgs/core';

export function formatDay(iso: string | undefined): string | null {
  if (!iso) return null;
  const at = new Date(iso);
  return Number.isNaN(at.getTime()) ? null : at.toLocaleDateString();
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
    return now.status === 'active' ? `You’re on ${name}. Welcome!` : null;
  }
  if (
    now.status === 'active' &&
    (was.status === 'past_due' || was.status === 'suspended')
  ) {
    return `Payment received — your ${name} plan is active again.`;
  }
  if (!was.cancel_at_period_end && now.cancel_at_period_end) {
    const ends = formatDay(now.current_period_end);
    return ends
      ? `Subscription cancelled. ${name} stays available until ${ends}.`
      : 'Subscription cancelled.';
  }
  if (now.pending_term && now.pending_term.term !== was.pending_term?.term) {
    const on = formatDay(now.pending_term.effective_at);
    return on
      ? `Switch to ${now.pending_term.term} billing scheduled for ${on}.`
      : `Switch to ${now.pending_term.term} billing scheduled.`;
  }
  if (was.pending_term && !now.pending_term) {
    return now.term !== was.term
      ? `You’re now billed ${now.term}.`
      : `Keeping ${now.term ?? 'monthly'} billing.`;
  }
  if (
    now.status === 'active' &&
    now.current_period_end &&
    now.current_period_end !== was.current_period_end
  ) {
    const next = formatDay(now.current_period_end);
    return next ? `Your ${name} plan renewed. Next renewal ${next}.` : null;
  }
  return null;
}
