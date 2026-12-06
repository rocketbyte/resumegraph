import { randomBytes } from 'node:crypto';
import { Hono } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  codeIsLive,
  discountItemOf,
  discountPercent,
  generateReferralCode,
  holdsLiveSubscription,
  maskedName,
  newReferralCode,
  normalizeReferralCode,
  offerKey,
  offeredPlans,
  orderedTerms,
  REFERRAL,
  ReferralClaimRequestSchema,
  referralDiscount,
  summarizeReferrals,
  type CheckoutItem,
  type ClaimRefusal,
  type DiscountTier,
  type Referral,
  type ReferralCode,
  type ReferralInvite,
  type ReferralOffer,
  type ReferralOverview,
  type ReferralPreview,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';
import { invalidRequest, readBody } from './http.js';

/** Fresh codes tried before giving up; a collision is one in 10¹² per try. */
const CODE_ATTEMPTS = 5;

/** The most people one overview lists; a member past it still gets every count. */
const ROW_LIMIT = 500;

const CLAIM_STATUS: Record<
  ClaimRefusal | 'invalid_code',
  ContentfulStatusCode
> = {
  invalid_code: 400,
  unknown_code: 404,
  code_expired: 410,
  own_code: 409,
  already_referred: 409,
  has_subscription: 409,
};

/**
 * The referral program's routes (#160). All owner-scoped. Nothing here touches
 * money: commissions are written by the payment transaction, and the discount
 * is decided by the billing service at checkout.
 */
export function referralRoutes(deps: ApiDeps): Hono {
  const r = new Hono();
  const store = deps.referralStore;
  const now = () => new Date();

  /**
   * What is discounted at `tier`, and by how much — only where the provider
   * can charge it, so no page promises a discount checkout will not apply.
   */
  function offers(tier: DiscountTier): ReferralOffer[] {
    const port = deps.payments?.port;
    const items: CheckoutItem[] = [
      ...offeredPlans().flatMap(({ id }) =>
        orderedTerms(id).map(({ term }): CheckoutItem => ({
          kind: 'subscription',
          plan: id,
          term,
        })),
      ),
      { kind: 'credits', quantity: 0 },
    ];
    return items
      .filter((item) => port?.offersReferralDiscount(item, tier) ?? false)
      .map((item) => {
        const of = discountItemOf(item);
        return {
          key: offerKey(item),
          item: of,
          percent: discountPercent(of, tier),
        };
      });
  }

  /** The caller's own discount at this moment, or null. */
  function invite(referral: Referral | null, at: Date): ReferralInvite | null {
    const discount = referralDiscount(referral, at);
    if (!referral || !discount) return null;
    return { code: referral.code, ...discount, offers: offers(discount.tier) };
  }

  /**
   * Codes are only for an account with no subscription running: the discount
   * is on a first payment. Making a code needs no such check — any member,
   * free plan included, can share one.
   */
  async function hasSubscription(uid: string, at: Date): Promise<boolean> {
    return holdsLiveSubscription(await deps.subscriptionStore.get(uid), at);
  }

  r.get('/referral', async (c) => {
    const uid = await deps.owner(c);
    const at = now();
    const [code, referrals, commissions, own, subscribed] = await Promise.all([
      store.liveCode(uid, at),
      store.listByReferrer(uid),
      store.listCommissions(uid),
      store.get(uid),
      hasSubscription(uid, at),
    ]);

    /*
     * Everyone counts toward the totals; names are read only for the rows
     * listed. A name is read from the profile at this moment and never stored,
     * so a deleted account shows without one.
     */
    const newest = referrals.sort((a, b) =>
      b.claimed_at.localeCompare(a.claimed_at),
    );
    const people = await Promise.all(
      newest.map(async (referral, index) => {
        const [profile, subscription] = await Promise.all([
          index < ROW_LIMIT
            ? deps.profileStore.get(referral.referred_id)
            : Promise.resolve(null),
          deps.subscriptionStore.get(referral.referred_id),
        ]);
        return { referral, name: maskedName(profile), subscription };
      }),
    );
    const summary = summarizeReferrals({ people, commissions }, at);
    summary.rows = summary.rows.slice(0, ROW_LIMIT);

    const overview: ReferralOverview = {
      code: code && {
        code: code.code,
        expires_at: code.expires_at,
        uses: code.uses,
      },
      summary,
      invited: invite(own, at),
      can_claim: !own && !subscribed,
    };
    return c.json(overview);
  });

  /*
   * The caller's live code, or a new one when they have none. Asking again
   * while one is live returns it, so there is at most one live code a member
   * and nothing to repeat.
   */
  r.post('/referral/code', async (c) => {
    const uid = await deps.owner(c);
    const at = now();
    const live = await store.liveCode(uid, at);
    if (live) return c.json(live);

    for (let attempt = 0; attempt < CODE_ATTEMPTS; attempt++) {
      const code: ReferralCode = newReferralCode(
        generateReferralCode(randomBytes(REFERRAL.code_length)),
        uid,
        at,
      );
      if (await store.createCode(code)) return c.json(code, 201);
    }
    throw new Error('could not allocate a unique referral code');
  });

  r.post('/referral/claim', async (c) => {
    const uid = await deps.owner(c);
    // Claims are where codes could be guessed; an hourly limit makes that noise.
    await deps.rateLimit(uid, 'referral_claim');
    const parsed = await readBody(c, ReferralClaimRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);

    const code = normalizeReferralCode(parsed.data.code);
    if (!code) {
      return c.json({ error: 'invalid_code' }, CLAIM_STATUS.invalid_code);
    }
    const at = now();
    const result = await store.claim({
      referred_id: uid,
      code,
      has_subscription: await hasSubscription(uid, at),
      now: at,
    });
    if (!result.ok) {
      return c.json({ error: result.reason }, CLAIM_STATUS[result.reason]);
    }
    return c.json({
      invited: invite(result.referral, at),
    });
  });

  /*
   * What an invite link shows before anyone signs in: whose code it is (first
   * name and last initial, never an email or an id), whether it still works,
   * and the full discount per item. Public, so bounded per address like a
   * shared resume; a code that does not exist is a 404 without a hint.
   */
  r.get('/public/referral/:code', async (c) => {
    await deps.publicLimit(c, 'public_read');
    c.header('X-Robots-Tag', 'noindex, nofollow, noarchive');
    const normalized = normalizeReferralCode(c.req.param('code'));
    const found = normalized ? await store.getCode(normalized) : null;
    if (!found) return c.json({ error: 'unknown_code' }, 404);
    const profile = await deps.profileStore.get(found.owner_id);
    const preview: ReferralPreview = {
      code: found.code,
      referrer: maskedName(profile),
      expires_at: found.expires_at,
      live: codeIsLive(found, now()),
      offers: offers('full'),
    };
    return c.json(preview);
  });

  return r;
}
