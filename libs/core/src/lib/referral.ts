import { z } from 'zod';
import { planTerms, TERM_MONTHS, type BillingTerm } from './plans.js';
import type { CheckoutItem } from './ports/payments.js';
import type { Subscription } from './ports/subscription-store.js';
import type { Purchase } from './purchase.js';
import type { UserProfile } from './user.js';

/**
 * The referral program (`referral-program`, #160): one table of terms, the code
 * format, and the pure rules every surface applies. Nothing here does I/O, so
 * the payment transaction, the routes and the page all decide the same way.
 *
 * Every number lives in `REFERRAL`. A rate or a window changes here and
 * nowhere else: the page, the commission and the estimate all read it.
 */
export const REFERRAL = {
  /** Symbols in a code. 32⁸ ≈ 10¹² codes: unguessable at a rate-limited claim. */
  code_length: 8,
  /** A code is usable by anyone for this long after it is made, then refused. */
  code_valid_days: 60,
  /** The full discount applies to a first payment this soon after the code was entered. */
  full_discount_days: 30,
  /**
   * After the full window and until this many days, the discount is half; after
   * it, none. Also the window a first payment must fall in to earn commission.
   */
  purchase_within_days: 60,
  /** Off the referred account's first payment after entering a code, by what it buys. */
  discounts: { monthly: 20, quarterly: 25, annual: 30, credits: 15 },
  /** Commission is earned on payments within this many months of the first one. */
  commission_months: 12,
  /** The refund window: a commission is held this long before it is payable. */
  hold_days: 30,
  /** Of what was paid, by what it paid for. */
  rates: { monthly: 30, longer: 20, credits: 25 },
  /** Paid out by hand once the payable balance reaches this. */
  minimum_payout_cents: 5000,
  currency: 'USD',
} as const;

/** What a commission was earned on, which sets its rate. */
export type CommissionBasis = keyof typeof REFERRAL.rates;
export const CommissionBasisSchema = z.enum(['monthly', 'longer', 'credits']);

/*
 * Crockford's base32: digits and capitals without I, L, O and U, so a code read
 * aloud or copied by hand cannot be mistyped into another one.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/**
 * A new code from `bytes` random bytes (at least `code_length`). Each byte
 * picks a symbol by its low five bits; 256 is a multiple of 32, so every symbol
 * is equally likely.
 */
export function generateReferralCode(bytes: Uint8Array): string {
  if (bytes.length < REFERRAL.code_length) {
    throw new Error('not enough randomness for a referral code');
  }
  let code = '';
  for (let i = 0; i < REFERRAL.code_length; i++) {
    code += ALPHABET[bytes[i] & 31];
  }
  return code;
}

/**
 * A typed or linked code in its stored form, or null when it cannot be one.
 * Case, spaces and dashes do not matter, and the letters people confuse with
 * digits are read as those digits.
 */
export function normalizeReferralCode(input: string): string | null {
  const code = input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/[IL]/g, '1')
    .replace(/O/g, '0');
  if (code.length !== REFERRAL.code_length) return null;
  for (const symbol of code) if (!ALPHABET.includes(symbol)) return null;
  return code;
}

/** `K7QM4XRD` → `K7QM-4XRD`, for reading. */
export function formatReferralCode(code: string): string {
  return `${code.slice(0, 4)}-${code.slice(4)}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

const addDays = (iso: string, days: number): Date =>
  new Date(Date.parse(iso) + days * DAY_MS);

/** Calendar months later, in UTC: a payment on the 31st steps to the month's last day. */
export function addMonths(iso: string, months: number): Date {
  const from = new Date(iso);
  const target = new Date(
    Date.UTC(
      from.getUTCFullYear(),
      from.getUTCMonth() + months,
      1,
      from.getUTCHours(),
      from.getUTCMinutes(),
      from.getUTCSeconds(),
      from.getUTCMilliseconds(),
    ),
  );
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(from.getUTCDate(), lastDay));
  return target;
}

/* ------------------------------------------------------------ records --- */

/** `referral_codes/{code}`. Shared: anyone may use it until it expires. */
export const ReferralCodeSchema = z.object({
  code: z.string().length(REFERRAL.code_length),
  owner_id: z.string().min(1),
  created_at: z.string(),
  expires_at: z.string(),
  /** How many accounts have claimed it. */
  uses: z.int().min(0),
});
export type ReferralCode = z.infer<typeof ReferralCodeSchema>;

/**
 * `referrals/{referred_id}` — keyed by the referred account, which is what makes
 * "one referrer per account, for good" a property of the data rather than a
 * check someone could forget. Holds ids and dates only: the referred person's
 * name is read from their profile when the referrer looks, never copied here.
 */
export const ReferralSchema = z.object({
  referred_id: z.string().min(1),
  referrer_id: z.string().min(1),
  code: z.string(),
  claimed_at: z.string(),
  /** Set by the payment transaction that records the first paid purchase. */
  first_paid_at: z.string().optional(),
});
export type Referral = z.infer<typeof ReferralSchema>;

/**
 * `commissions/{purchase_id}`. Its id IS the purchase's, so a payment however
 * often it is reported yields one commission — and a refund finds it from the
 * purchase it refunds.
 *
 * Only `earned` or `reversed` is stored; pending and payable are worked out from
 * `earned_at` when read (`commissionStatus`), so nothing has to run for a
 * commission to become payable. `paid_out_at` is set when a payout is made.
 */
export const CommissionSchema = z.object({
  id: z.string().min(1),
  referrer_id: z.string().min(1),
  referred_id: z.string().min(1),
  basis: CommissionBasisSchema,
  /** What the referred account actually paid. */
  paid_cents: z.int().min(0),
  percent: z.int().min(0).max(100),
  amount_cents: z.int().min(0),
  currency: z.string(),
  earned_at: z.string(),
  status: z.enum(['earned', 'reversed']),
  reversed_at: z.string().optional(),
  paid_out_at: z.string().optional(),
});
export type Commission = z.infer<typeof CommissionSchema>;

/* -------------------------------------------------------------- rules --- */

export type ClaimRefusal =
  | 'unknown_code'
  | 'code_expired'
  | 'own_code'
  | 'already_referred'
  | 'has_subscription';

/**
 * Whether `subscription` is still running at `now`: active, past due (the
 * provider is still collecting), or cancelled with paid time left. A plan
 * granted by hand counts too. A code is only for an account with none — the
 * discount is on a first payment, and one already subscribed has made it —
 * while making and sharing a code is open to every member, free plan included.
 */
export function holdsLiveSubscription(
  subscription: Subscription | null,
  now: Date,
): boolean {
  if (!subscription) return false;
  switch (subscription.status) {
    case 'active':
    case 'past_due':
      return true;
    case 'cancelled':
      return (
        !subscription.current_period_end ||
        Date.parse(subscription.current_period_end) > now.getTime()
      );
    default:
      return false;
  }
}

/** Why `referred_id` may not claim `code` now, or null when it may. */
export function claimRefusal(input: {
  code: ReferralCode | null;
  referred_id: string;
  existing: Referral | null;
  /** The account has a subscription running now (`holdsLiveSubscription`). */
  has_subscription: boolean;
  now: Date;
}): ClaimRefusal | null {
  const { code, referred_id, existing, has_subscription, now } = input;
  if (!code) return 'unknown_code';
  if (now.getTime() >= Date.parse(code.expires_at)) return 'code_expired';
  if (code.owner_id === referred_id) return 'own_code';
  if (existing) return 'already_referred';
  if (has_subscription) return 'has_subscription';
  return null;
}

/** A new code record, valid for `code_valid_days` from `now`. */
export function newReferralCode(
  code: string,
  owner_id: string,
  now: Date,
): ReferralCode {
  return {
    code,
    owner_id,
    created_at: now.toISOString(),
    expires_at: addDays(
      now.toISOString(),
      REFERRAL.code_valid_days,
    ).toISOString(),
    uses: 0,
  };
}

/** Whether a code is still usable at `now`. */
export const codeIsLive = (code: ReferralCode, now: Date): boolean =>
  now.getTime() < Date.parse(code.expires_at);

/**
 * How much of the discount applies: all of it within `full_discount_days` of
 * entering the code, half until `purchase_within_days`, then none.
 */
export const DiscountTierSchema = z.enum(['full', 'half']);
export type DiscountTier = z.infer<typeof DiscountTierSchema>;

/** What a discount is priced by: the plan's billing term, or credits. */
export type DiscountItem = keyof typeof REFERRAL.discounts;

export function discountItemOf(item: CheckoutItem): DiscountItem {
  return item.kind === 'credits' ? 'credits' : item.term;
}

/** The percentage off `item` at `tier` — 12.5 is a real answer, not a rounding. */
export function discountPercent(
  item: DiscountItem,
  tier: DiscountTier,
): number {
  const full = REFERRAL.discounts[item];
  return tier === 'full' ? full : full / 2;
}

/** An amount less `percent`, rounded to the cent. */
export function discountedCents(cents: number, percent: number): number {
  return cents - Math.round((cents * percent) / 100);
}

export interface ReferralDiscount {
  tier: DiscountTier;
  /** ISO-8601 — when this tier ends (the full discount turns half, or half turns none). */
  until: string;
  /** ISO-8601 — when the discount ends altogether. */
  ends: string;
}

/**
 * The discount a referred account has at `now`: only before its first payment
 * after entering the code, full within `full_discount_days`, half until
 * `purchase_within_days`, then none.
 */
export function referralDiscount(
  referral: Referral | null,
  now: Date,
): ReferralDiscount | null {
  if (!referral || referral.first_paid_at) return null;
  const full = addDays(referral.claimed_at, REFERRAL.full_discount_days);
  const ends = addDays(referral.claimed_at, REFERRAL.purchase_within_days);
  if (now.getTime() > ends.getTime()) return null;
  const tier: DiscountTier = now.getTime() <= full.getTime() ? 'full' : 'half';
  return {
    tier,
    until: (tier === 'full' ? full : ends).toISOString(),
    ends: ends.toISOString(),
  };
}

/** What a purchase earns on: credits, a monthly payment, or a longer term. */
export function commissionBasis(item: Purchase['item']): CommissionBasis {
  if (item.kind === 'credits') return 'credits';
  return (item.term ?? 'monthly') === 'monthly' ? 'monthly' : 'longer';
}

const basisOfTerm = (term: BillingTerm): CommissionBasis =>
  term === 'monthly' ? 'monthly' : 'longer';

/**
 * Whether payments by this referral earn at all: its first payment (recorded,
 * or `first_paid_at` about to be) came within `purchase_within_days` of the
 * claim.
 */
function earns(referral: Referral, first_paid_at: string): boolean {
  return (
    Date.parse(first_paid_at) <=
    addDays(referral.claimed_at, REFERRAL.purchase_within_days).getTime()
  );
}

/**
 * The commission `purchase` earns the referrer, or null when it earns nothing:
 * a zero amount, a first payment that came too late, or a payment made
 * `commission_months` or more after the first one.
 */
export function commissionFor(
  referral: Referral,
  purchase: Purchase,
): Commission | null {
  if (purchase.owner_id !== referral.referred_id) return null;
  if (purchase.amount_cents <= 0) return null;
  const first = referral.first_paid_at ?? purchase.created_at;
  if (!earns(referral, first)) return null;
  if (
    Date.parse(purchase.created_at) >=
    addMonths(first, REFERRAL.commission_months).getTime()
  ) {
    return null;
  }
  const basis = commissionBasis(purchase.item);
  const percent = REFERRAL.rates[basis];
  const amount = Math.round((purchase.amount_cents * percent) / 100);
  if (amount <= 0) return null;
  return {
    id: purchase.id,
    referrer_id: referral.referrer_id,
    referred_id: referral.referred_id,
    basis,
    paid_cents: purchase.amount_cents,
    percent,
    amount_cents: amount,
    currency: purchase.currency,
    earned_at: purchase.created_at,
    status: 'earned',
  };
}

export type CommissionStatus = 'pending' | 'payable' | 'paid' | 'reversed';

/** Where a commission stands at `now`. */
export function commissionStatus(
  commission: Commission,
  now: Date,
): CommissionStatus {
  if (commission.status === 'reversed') return 'reversed';
  if (commission.paid_out_at) return 'paid';
  return now.getTime() >=
    addDays(commission.earned_at, REFERRAL.hold_days).getTime()
    ? 'payable'
    : 'pending';
}

/**
 * The name a referrer sees: first name and last initial ("Maria G."). Never
 * the email, and null when the person gave no first name.
 */
export function maskedName(
  profile: Pick<UserProfile, 'first_name' | 'last_name'> | null,
): string | null {
  const first = profile?.first_name?.trim();
  if (!first) return null;
  const initial = profile?.last_name?.trim().charAt(0).toUpperCase();
  return initial ? `${first} ${initial}.` : first;
}

/* ------------------------------------------------------------ overview --- */

export const ReferralPersonStatusSchema = z.enum(['free', 'paying', 'ended']);
export type ReferralPersonStatus = z.infer<typeof ReferralPersonStatusSchema>;

export const ReferralRowSchema = z.object({
  /** "Maria G.", or null for a person with no name or a deleted account. */
  name: z.string().nullable(),
  joined_at: z.string(),
  status: ReferralPersonStatusSchema,
  /** Commission earned on this person so far, net of reversals. */
  earned_cents: z.int(),
});
export type ReferralRow = z.infer<typeof ReferralRowSchema>;

export const ReferralSummarySchema = z.object({
  people: z.object({
    total: z.int().min(0),
    paying: z.int().min(0),
    free: z.int().min(0),
    ended: z.int().min(0),
  }),
  earnings: z.object({
    currency: z.string(),
    pending_cents: z.int(),
    payable_cents: z.int(),
    paid_cents: z.int(),
    /** pending + payable + paid: what has actually been earned. */
    earned_cents: z.int(),
    /** Commission on renewals still due within each paying person's months. */
    expected_cents: z.int().min(0),
    /** earned + expected — the estimate the page leads with. */
    estimated_cents: z.int(),
  }),
  rows: z.array(ReferralRowSchema),
});
export type ReferralSummary = z.infer<typeof ReferralSummarySchema>;

/** One referred person, as the overview needs them. */
export interface ReferralPerson {
  referral: Referral;
  name: string | null;
  /** Their subscription, when they have one. */
  subscription: Subscription | null;
}

const isLive = (subscription: Subscription | null): boolean =>
  subscription !== null &&
  (subscription.status === 'active' || subscription.status === 'past_due') &&
  !subscription.cancel_at_period_end;

/** Commission still to come on a paying person's renewals, within their months. */
function expectedFrom(person: ReferralPerson): number {
  const { referral, subscription } = person;
  const first = referral.first_paid_at;
  if (!first || !earns(referral, first) || !isLive(subscription)) return 0;
  const sub = subscription as Subscription;
  if (!sub.current_period_end) return 0;
  const term = sub.term ?? 'monthly';
  const billed = planTerms(sub.plan)?.[term]?.billed_cents;
  if (!billed) return 0;

  const end = addMonths(first, REFERRAL.commission_months).getTime();
  const each = Math.round((billed * REFERRAL.rates[basisOfTerm(term)]) / 100);
  let renewals = 0;
  let next = sub.current_period_end;
  // Bounded: at most `commission_months` steps of at least one month each.
  while (Date.parse(next) < end && renewals <= REFERRAL.commission_months) {
    renewals += 1;
    next = addMonths(next, TERM_MONTHS[term]).toISOString();
  }
  return renewals * each;
}

/**
 * The referrer's overview at `now`: how many people use the code, what has
 * been earned (pending, payable, paid), and the estimate — earned plus what the
 * paying people's remaining renewals would earn.
 *
 * A commission reversed after it was paid out stays in `paid` (the money left)
 * and is taken from `payable`, so it nets to nothing in what was earned and is
 * recovered from the next payout.
 */
export function summarizeReferrals(
  input: { people: ReferralPerson[]; commissions: Commission[] },
  now: Date,
): ReferralSummary {
  let pending = 0;
  let payable = 0;
  let paid = 0;
  const earnedBy = new Map<string, number>();

  for (const commission of input.commissions) {
    const amount = commission.amount_cents;
    const status = commissionStatus(commission, now);
    if (status === 'reversed') {
      if (commission.paid_out_at) {
        paid += amount;
        payable -= amount;
      }
      continue;
    }
    if (status === 'pending') pending += amount;
    else if (status === 'payable') payable += amount;
    else paid += amount;
    earnedBy.set(
      commission.referred_id,
      (earnedBy.get(commission.referred_id) ?? 0) + amount,
    );
  }

  const people = { total: 0, paying: 0, free: 0, ended: 0 };
  let expected = 0;
  const rows: ReferralRow[] = [];
  const newestFirst = [...input.people].sort((a, b) =>
    b.referral.claimed_at.localeCompare(a.referral.claimed_at),
  );
  for (const person of newestFirst) {
    const status: ReferralPersonStatus = isLive(person.subscription)
      ? 'paying'
      : person.referral.first_paid_at
        ? 'ended'
        : 'free';
    people.total += 1;
    people[status] += 1;
    expected += expectedFrom(person);
    rows.push({
      name: person.name,
      joined_at: person.referral.claimed_at,
      status,
      earned_cents: earnedBy.get(person.referral.referred_id) ?? 0,
    });
  }

  const earned = pending + payable + paid;
  return {
    people,
    earnings: {
      currency: REFERRAL.currency,
      pending_cents: pending,
      payable_cents: payable,
      paid_cents: paid,
      earned_cents: earned,
      expected_cents: expected,
      estimated_cents: earned + expected,
    },
    rows,
  };
}

/* ------------------------------------------------------- HTTP contract --- */

/** The discount the caller has, and what it can be charged on. */
/**
 * One discounted thing: `credits`, or a subscription as `plan:term`, with its
 * percentage at the tier in question. Listed only where the provider can
 * charge it, so a page never promises a discount checkout will not apply.
 */
export const ReferralOfferSchema = z.object({
  key: z.string(),
  item: z.enum(['monthly', 'quarterly', 'annual', 'credits']),
  percent: z.number(),
});
export type ReferralOffer = z.infer<typeof ReferralOfferSchema>;

export const ReferralInviteSchema = z.object({
  /** The code the account applied — its own referrer's, so nothing new is revealed. */
  code: z.string(),
  tier: DiscountTierSchema,
  until: z.string(),
  ends: z.string(),
  offers: z.array(ReferralOfferSchema),
});
export type ReferralInvite = z.infer<typeof ReferralInviteSchema>;

/** `GET /public/referral/:code` — what an invite link shows before sign-up. */
export const ReferralPreviewSchema = z.object({
  code: z.string(),
  /** "Ana G.", or null when the member gave no name. Never an email. */
  referrer: z.string().nullable(),
  expires_at: z.string(),
  /** False once the code has expired. */
  live: z.boolean(),
  /** The full discounts; the half tier is each of them halved. */
  offers: z.array(ReferralOfferSchema),
});
export type ReferralPreview = z.infer<typeof ReferralPreviewSchema>;

/** The key an offer is listed under for `item`. */
export const offerKey = (item: CheckoutItem): string =>
  item.kind === 'credits' ? 'credits' : `${item.plan}:${item.term}`;

/** `GET /referral`: everything the referral page shows, in one request. */
export const ReferralOverviewSchema = z.object({
  code: z
    .object({
      code: z.string(),
      expires_at: z.string(),
      uses: z.int().min(0),
    })
    .nullable(),
  summary: ReferralSummarySchema,
  /** The caller's own discount from a code they entered, while it lasts. */
  invited: ReferralInviteSchema.nullable(),
  /** Whether the caller can still enter a code (never claimed, no running subscription). */
  can_claim: z.boolean(),
});
export type ReferralOverview = z.infer<typeof ReferralOverviewSchema>;

/** `POST /referral/claim`. */
export const ReferralClaimRequestSchema = z
  .object({ code: z.string().min(1).max(32) })
  .strict();

/** The tier at which `invite` discounts `item`, or null when it does not. */
export function inviteTier(
  invite: ReferralInvite | null | undefined,
  item: CheckoutItem,
): DiscountTier | null {
  if (!invite) return null;
  const key = offerKey(item);
  return invite.offers.some((o) => o.key === key) ? invite.tier : null;
}

/**
 * What the first payment for `item` costs with `invite`'s discount, given its
 * catalog amount `cents` — or null when the invite does not discount it. The
 * plans page and checkout both price by this, so neither can show a figure
 * the other (or the server) would not charge.
 */
export function referralPrice(
  invite: ReferralInvite | null | undefined,
  item: CheckoutItem,
  cents: number,
): { percent: number; cents: number } | null {
  const tier = inviteTier(invite, item);
  if (!tier) return null;
  const percent = discountPercent(discountItemOf(item), tier);
  return { percent, cents: discountedCents(cents, percent) };
}
