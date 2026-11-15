import {
  PLANS,
  REFERRAL,
  type PlanId,
  type ReferralOffer,
} from '@resumegraph/core';
import { formatNumber, m } from '../../i18n/index.js';
import { creditsName } from '../../i18n/core-text.js';

/** `12.5` → "12.5%" / "12,5 %": a referral percentage can be a half. */
export function percentText(percent: number): string {
  return formatNumber(percent / 100, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
}

/** The biggest discount on offer: the "up to" figure. */
export function topPercent(offers?: readonly ReferralOffer[]): number {
  return offers?.length
    ? Math.max(...offers.map((o) => o.percent))
    : Math.max(...Object.values(REFERRAL.discounts));
}

const TERM: Record<Exclude<ReferralOffer['item'], 'credits'>, () => string> = {
  monthly: m.order_term_monthly,
  quarterly: m.order_term_quarterly,
  annual: m.order_term_annual,
};

/** "Pro · Monthly", or the credits' name. */
export function offerLabel(offer: ReferralOffer): string {
  if (offer.item === 'credits') return creditsName();
  const plan = offer.key.split(':')[0] as PlanId;
  return `${PLANS[plan]?.name ?? plan} · ${TERM[offer.item]()}`;
}
