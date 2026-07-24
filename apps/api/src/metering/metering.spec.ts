import { PLAN_LIMITS, type BillingPort, type UsageView } from '@cvgs/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { FakeLlm, sampleGapReport, sampleJobSpec } from '../testing/fake-llm.js';

const routing = { writerModel: 'w', analystModel: 'a', extractorModel: 'e' };
const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

describe('usage metering policy', () => {
  it('allows up to the plan limit then refuses', async () => {
    const { meter } = createTestMetering();
    const ok: unknown[] = [];
    for (let i = 0; i < PLAN_LIMITS.free; i++) ok.push(await meter.reserve('u1'));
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

  it('resets usage on a new month', async () => {
    let month = 6; // July is month index 6
    const { meter } = createTestMetering({
      now: () => new Date(Date.UTC(2026, month, 15)),
    });
    for (let i = 0; i < PLAN_LIMITS.free; i++) await meter.reserve('u1');
    expect(await meter.reserve('u1')).toBeNull();
    month = 7; // next month -> counter resets
    expect(await meter.reserve('u1')).not.toBeNull();
  });

  it('commit reports billing best-effort and never throws', async () => {
    const throwingBilling: BillingPort = {
      async reportUsage() {
        throw new Error('stripe down');
      },
    };
    const { meter } = createTestMetering({ billing: throwingBilling });
    const reservation = await meter.reserve('u1');
    expect(reservation).not.toBeNull();
    if (reservation) {
      await expect(meter.commit(reservation)).resolves.toBeUndefined();
    }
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
        routing,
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

  it('GET /usage returns plan, limit, used and remaining', async () => {
    const { meter, usageView } = createTestMetering();
    await meter.reserve('user-1'); // used 1

    const app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        runStore: createInMemoryRunStore(),
        meter,
        usageView,
        routing,
        owner: () => 'user-1',
      }),
    );

    const view = await jsonOf<UsageView>(await app.request('/usage'));
    expect(view.plan).toBe('free');
    expect(view.limit).toBe(PLAN_LIMITS.free);
    expect(view.used).toBe(1);
    expect(view.remaining).toBe(PLAN_LIMITS.free - 1);
  });
});
