import type { BillingTerm } from '@resumegraph/core';
import type { OrderSummaryLabels } from './OrderSummary.js';
import { m } from '../../i18n/index.js';
import { creditGrants, formatMoney } from '../../i18n/core-text.js';
import { percentText } from '../referral/format.js';

const TERM: Record<BillingTerm, () => string> = {
  monthly: m.order_term_monthly,
  quarterly: m.order_term_quarterly,
  annual: m.order_term_annual,
};

const RENEWS: Record<BillingTerm, (p: { price: string }) => string> = {
  monthly: m.order_renews_monthly,
  quarterly: m.order_renews_quarterly,
  annual: m.order_renews_annual,
};

/** The discount row per term: which payment of the plan it takes off. */
const REFERRAL_ROW: Record<BillingTerm, (p: { percent: string }) => string> = {
  monthly: m.order_referral_discount_monthly,
  quarterly: m.order_referral_discount_quarterly,
  annual: m.order_referral_discount_annual,
};

/** The order summary's words in the reader's language. */
export function orderSummaryLabels(): OrderSummaryLabels {
  return {
    title: m.order_title(),
    plan: m.order_plan(),
    billingPeriod: m.order_billing_period(),
    rate: m.order_rate(),
    chargedToday: m.order_charged_today(),
    item: m.order_item(),
    quantity: m.order_quantity(),
    unitPrice: m.order_unit_price(),
    total: m.order_total(),
    grants: creditGrants(),
    term: (term) => TERM[term](),
    perMonth: (price) => m.order_per_month({ price }),
    renews: (price, term) => RENEWS[term]({ price }),
    unavailable: (plan) => m.order_unavailable({ plan }),
    quantityRange: (min, max) => m.order_quantity_range({ min, max }),
    creditsNote: (grants) => m.order_credits_note({ grants }),
    moreForSame: (count, price) =>
      m.plans_more_for_same({ count, total: price }),
    takeMore: (count) => m.plans_take_more({ count }),
    price: (cents) => formatMoney(cents),
    referralDiscount: (percent, term) =>
      (term ? REFERRAL_ROW[term] : m.order_referral_discount)({
        percent: percentText(percent),
      }),
    coupon: m.order_coupon(),
    freeNote: (plan) => m.order_free_note({ plan }),
  };
}
