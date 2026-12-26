import {
  PLANS,
  PLAN_LIMITS,
  type Subscription,
  type UsageView,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
} from '../testing/fake-llm.js';

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

/** An active subscription record, the way a verified provider event writes one. */
const subscriptionOn = (
  plan: Subscription['plan'],
  overrides: Partial<Subscription> = {},
): Subscription => ({
  uid: 'u1',
  plan,
  provider: 'paypal',
  provider_subscription_id: 'I-TEST',
  status: 'active',
  cancel_at_period_end: false,
  updated_at: '2026-07-01T00:00:00.000Z',
  ...overrides,
});

/** Puts `credits` in an account's balance without going through a purchase. */
async function giveCredits(
  metering: ReturnType<typeof createTestMetering>,
  uid: string,
  credits: number,
): Promise<void> {
  await metering.counters.withUsage(uid, (current) => ({
    next: { ...current, credit_balance: current.credit_balance + credits },
    value: undefined,
  }));
}

describe('usage metering policy', () => {
  it('allows up to the plan limit then refuses', async () => {
    const { meter } = createTestMetering();
    const ok: unknown[] = [];
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      ok.push(await meter.reserve('u1'));
    expect(ok.every((r) => r !== null)).toBe(true);
    expect(await meter.reserve('u1')).toBeNull();
  });

  it('release refunds a slot', async () => {
    const { meter } = createTestMetering();
    let last = null;
    for (let i = 0; i < PLAN_LIMITS.free; i++) last = await meter.reserve('u1');
    expect(await meter.reserve('u1')).toBeNull();
    if (last) await meter.release(last);
    expect(await meter.reserve('u1')).not.toBeNull();
  });

  it("resets a paid plan's usage on a new month", async () => {
    let month = 6; // July is month index 6
    const { meter } = createTestMetering({
      now: () => new Date(Date.UTC(2026, month, 15)),
      subscription: subscriptionOn('pro'),
    });
    for (let i = 0; i < PLAN_LIMITS.pro; i++) await meter.reserve('u1');
    expect(await meter.reserve('u1')).toBeNull();
    month = 7; // next month -> counter resets
    expect(await meter.reserve('u1')).not.toBeNull();
  });
});

describe('Pro’s month', () => {
  it('starts full on the day it is bought, goes at any pace, and does not carry over', async () => {
    let now = new Date(Date.UTC(2026, 6, 10));
    const metering = createTestMetering({ now: () => now });
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      await metering.meter.reserve('u1');

    now = new Date(Date.UTC(2026, 6, 20));
    await metering.subscriptions.upsert(subscriptionOn('pro'));
    expect((await metering.usageView('u1')).remaining).toBe(300);

    for (let i = 0; i < 60; i++) await metering.meter.reserve('u1');
    expect((await metering.usageView('u1')).remaining).toBe(240);

    now = new Date(Date.UTC(2026, 7, 1));
    expect((await metering.usageView('u1')).remaining).toBe(300);
  });
});

describe('the free grant', () => {
  it('does not renew on a new month', async () => {
    let month = 6;
    const { meter } = createTestMetering({
      now: () => new Date(Date.UTC(2026, month, 15)),
    });
    for (let i = 0; i < PLAN_LIMITS.free; i++) await meter.reserve('u1');
    month = 7;
    expect(await meter.reserve('u1')).toBeNull();
  });

  it('is not handed back by a downgrade', async () => {
    const metering = createTestMetering();
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      await metering.meter.reserve('u1');

    await metering.subscriptions.upsert(subscriptionOn('pro'));
    expect(await metering.meter.reserve('u1')).not.toBeNull();
    await metering.subscriptions.upsert(
      subscriptionOn('pro', { status: 'ended' }),
    );

    expect(await metering.meter.reserve('u1')).toBeNull();
  });

  it('takes back a grant-drawn release after an upgrade', async () => {
    const metering = createTestMetering();
    const reservation = await metering.meter.reserve('u1');
    expect(reservation?.source).toBe('grant');

    await metering.subscriptions.upsert(subscriptionOn('pro'));
    if (reservation) await metering.meter.release(reservation);
    await metering.subscriptions.upsert(
      subscriptionOn('pro', { status: 'ended' }),
    );

    expect((await metering.usageView('u1')).used).toBe(0);
  });
});

describe('the enforced plan comes from the subscription', () => {
  it('raises the cap for an active subscription', async () => {
    const metering = createTestMetering({
      subscription: subscriptionOn('pro'),
    });
    // Past what free allows, purely because a subscription record exists.
    for (let i = 0; i < PLAN_LIMITS.free + 1; i++) {
      expect(await metering.meter.reserve('u1')).not.toBeNull();
    }
  });

  it('falls back to free when the subscription has ended', async () => {
    const metering = createTestMetering({
      subscription: subscriptionOn('pro', { status: 'ended' }),
    });
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      await metering.meter.reserve('u1');
    expect(await metering.meter.reserve('u1')).toBeNull();
  });

  it('keeps the plan in force while cancellation is pending', async () => {
    // Cancelling on day 2 does not forfeit day 30 of the month it was paid for.
    const metering = createTestMetering({
      now: () => new Date(Date.UTC(2026, 6, 15)),
      subscription: subscriptionOn('pro', {
        status: 'cancelled',
        cancel_at_period_end: true,
        cancelled_at: '2026-07-02T00:00:00.000Z',
        current_period_end: '2026-07-31T00:00:00.000Z',
      }),
    });
    for (let i = 0; i < PLAN_LIMITS.free + 1; i++) {
      expect(await metering.meter.reserve('u1')).not.toBeNull();
    }
  });

  it("does not renew a cancelled plan's allowance; purchased credits still work", async () => {
    // A quarterly plan cancelled in July, paid to the end of September.
    let month = 6;
    const metering = createTestMetering({
      now: () => new Date(Date.UTC(2026, month, 15)),
      subscription: subscriptionOn('pro', {
        term: 'quarterly',
        status: 'cancelled',
        cancel_at_period_end: true,
        cancelled_at: '2026-07-10T00:00:00.000Z',
        current_period_end: '2026-09-30T00:00:00.000Z',
      }),
    });
    // What is left of July's allowance is still there.
    expect(await metering.meter.reserve('u1')).not.toBeNull();

    month = 7; // August: the plan holds, its allowance does not come back.
    expect(await metering.meter.reserve('u1')).toBeNull();
    const view = await metering.usageView('u1');
    expect(view).toMatchObject({
      plan: 'pro',
      remaining: 0,
      renews: false,
      allowance_ended: true,
    });

    await giveCredits(metering, 'u1', 2);
    expect((await metering.meter.reserve('u1'))?.source).toBe('credit');
    expect((await metering.meter.reserve('u1'))?.source).toBe('credit');
    expect(await metering.meter.reserve('u1')).toBeNull();
  });

  it('shows a hand-granted plan as complimentary, and a bought one not', async () => {
    const granted = createTestMetering({
      subscription: subscriptionOn('pro', { provider: 'manual' }),
    });
    expect((await granted.usageView('u1')).subscription?.complimentary).toBe(
      true,
    );
    const bought = createTestMetering({ subscription: subscriptionOn('pro') });
    expect(
      (await bought.usageView('u1')).subscription?.complimentary,
    ).toBeUndefined();
  });

  it('survives a period roll', async () => {
    let month = 6;
    const metering = createTestMetering({
      now: () => new Date(Date.UTC(2026, month, 15)),
      subscription: subscriptionOn('starter'),
    });
    await metering.meter.reserve('u1');
    month = 7;
    const view = await metering.usageView('u1');
    expect(view.plan).toBe('starter');
    expect(view.limit).toBe(PLAN_LIMITS.starter);
  });
});

describe('purchased credits', () => {
  it('covers a run once the allowance is gone', async () => {
    const metering = createTestMetering();
    await giveCredits(metering, 'u1', 1);
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      await metering.meter.reserve('u1');

    const reservation = await metering.meter.reserve('u1');
    expect(reservation?.source).toBe('credit');
    expect((await metering.usageView('u1')).credits).toBe(0);
  });

  it('is spent only after the allowance', async () => {
    const metering = createTestMetering();
    await giveCredits(metering, 'u1', 2);

    const reservation = await metering.meter.reserve('u1');
    expect(reservation?.source).toBe('grant');
    // The paid-for credit is untouched while free capacity remains — otherwise a
    // subscriber would pay twice for one run.
    expect((await metering.usageView('u1')).credits).toBe(2);
  });

  it('refuses when neither allowance nor credit remains', async () => {
    const metering = createTestMetering();
    await giveCredits(metering, 'u1', 1);
    for (let i = 0; i < PLAN_LIMITS.free + 1; i++)
      await metering.meter.reserve('u1');
    expect(await metering.meter.reserve('u1')).toBeNull();
  });

  it('returns a released credit to the balance, not to the allowance', async () => {
    const metering = createTestMetering();
    await giveCredits(metering, 'u1', 1);
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      await metering.meter.reserve('u1');

    const reservation = await metering.meter.reserve('u1');
    expect(reservation?.source).toBe('credit');
    if (reservation) await metering.meter.release(reservation);

    const view = await metering.usageView('u1');
    expect(view.credits).toBe(1);
    // The allowance stays spent: releasing a credit must not also hand back a run.
    expect(view.used).toBe(PLAN_LIMITS.free);
  });

  it('never expires — the balance survives a period roll', async () => {
    let month = 6;
    const metering = createTestMetering({
      now: () => new Date(Date.UTC(2026, month, 15)),
    });
    await giveCredits(metering, 'u1', 3);
    for (let i = 0; i < PLAN_LIMITS.free; i++)
      await metering.meter.reserve('u1');

    month = 7;
    const view = await metering.usageView('u1');
    expect(view.used).toBe(PLAN_LIMITS.free); // the free grant did not renew
    expect(view.credits).toBe(3); // and credits did not expire
  });
});

describe('metering at the endpoint', () => {
  it('refuses POST /runs over the limit with 402 and makes no LLM call', async () => {
    const { meter, usageView } = createTestMetering();
    for (let i = 0; i < PLAN_LIMITS.free; i++) await meter.reserve('user-1');

    const llm = new FakeLlm([sampleJobSpec, sampleGapReport]);
    const app = createApp(
      buildDeps({
        llm,
        runStore: createInMemoryRunStore(),
        meter,
        usageView,
        owner: () => 'user-1',
      }),
    );

    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify({ resume_text: 'r', job_text: 'j' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(402);
    expect(llm.calls).toHaveLength(0);
  });

  it('GET /usage returns plan, limit, used, remaining, credits and subscription', async () => {
    const { meter, usageView } = createTestMetering();
    await meter.reserve('user-1'); // used 1

    const app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        runStore: createInMemoryRunStore(),
        meter,
        usageView,
        owner: () => 'user-1',
      }),
    );

    const view = await jsonOf<UsageView>(await app.request('/usage'));
    expect(view.plan).toBe('free');
    expect(view.limit).toBe(PLAN_LIMITS.free);
    expect(view.used).toBe(1);
    expect(view.remaining).toBe(PLAN_LIMITS.free - 1);
    expect(view.credits).toBe(0);
    expect(view.subscription).toBeNull();
  });

  it('GET /usage reports Pro: 300 resumes, and no limit on the rest', async () => {
    const { meter, usageView } = createTestMetering({
      subscription: subscriptionOn('pro'),
    });
    for (let i = 0; i < 151; i++) {
      expect(await meter.reserve('u1', 'source_addition')).not.toBeNull();
      expect(await meter.reserve('u1', 'translation')).not.toBeNull();
    }
    const app = createApp(
      buildDeps({ llm: new FakeLlm([]), meter, usageView, owner: () => 'u1' }),
    );

    const view = await jsonOf<UsageView>(await app.request('/usage'));
    expect(view).toMatchObject({
      limit: 300,
      remaining: 300,
      source_additions_limit: null,
      source_additions_used: 151,
      translations_limit: null,
      translations_used: 151,
      assessments_limit: null,
      cover_letters_limit: null,
      cover_letters_used: 0,
    });
    expect(Object.keys(view).filter((key) => /_remaining$/.test(key))).toEqual(
      [],
    );
  });

  /*
   * The two allowances (`profile-ingestion`, #41). The property worth defending
   * is independence: a plan advertising a number of tailored resumes has to
   * deliver that number regardless of how many documents were folded in.
   */
  describe('the career-record allowance', () => {
    it('is counted separately from the tailoring allowance', async () => {
      const { meter, usageView } = createTestMetering();
      await meter.reserve('user-1', 'source_addition');
      await meter.reserve('user-1', 'source_addition');

      const view = await usageView('user-1');
      expect(view.used).toBe(0);
      expect(view.remaining).toBe(PLAN_LIMITS.free);
      expect(view.source_additions_used).toBe(2);
    });

    it('leaves tailoring available once it is exhausted', async () => {
      const { meter } = createTestMetering();
      const free = PLANS.free.source_additions;
      for (let i = 0; i < free; i++) {
        expect(await meter.reserve('user-1', 'source_addition')).not.toBeNull();
      }
      expect(await meter.reserve('user-1', 'source_addition')).toBeNull();
      // The point of the whole separation.
      expect(await meter.reserve('user-1')).not.toBeNull();
    });

    it('does not spend a purchased credit', async () => {
      // A credit is sold as "one tailored resume". Spending one on an upload
      // would make that description false.
      const { meter, counters } = createTestMetering();
      const free = PLANS.free.source_additions;
      await counters.withUsage('user-1', (current) => ({
        next: { ...current, credit_balance: 3 },
        value: undefined,
      }));
      for (let i = 0; i < free; i++)
        await meter.reserve('user-1', 'source_addition');

      expect(await meter.reserve('user-1', 'source_addition')).toBeNull();
      expect((await counters.read('user-1')).credit_balance).toBe(3);
    });

    it('refunds the allowance it drew from', async () => {
      const { meter, usageView } = createTestMetering();
      const reservation = await meter.reserve('user-1', 'source_addition');
      await meter.release(reservation as NonNullable<typeof reservation>);

      const view = await usageView('user-1');
      expect(view.source_additions_used).toBe(0);
      expect(view.used).toBe(0);
    });

    it('is reported by GET /usage beside the tailoring one', async () => {
      const { meter, usageView } = createTestMetering();
      await meter.reserve('user-1', 'source_addition');
      const app = createApp(
        buildDeps({
          llm: new FakeLlm([]),
          runStore: createInMemoryRunStore(),
          meter,
          usageView,
          owner: () => 'user-1',
        }),
      );

      const view = await jsonOf<UsageView>(await app.request('/usage'));
      expect(view.source_additions_limit).toBe(PLANS.free.source_additions);
      expect(view.source_additions_used).toBe(1);
      expect(view.source_additions_remaining).toBe(
        PLANS.free.source_additions - 1,
      );
    });
  });
});
