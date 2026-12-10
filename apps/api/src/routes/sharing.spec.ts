import { describe, expect, it } from 'vitest';
import {
  BRAND_WATERMARK,
  DEFAULT_SHARE_VISIBILITY,
  type PublicResumeView,
  type ShareStatus,
  type UsageView,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemorySharedResumeStore } from '../dev/memory.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { sampleTailored } from '../testing/fake-llm.js';

const OWNER = 'owner-1';

async function setup(
  opts: {
    addressKey?: string;
    readsPerHour?: number;
    /** The owner's plan, or a plan read that fails. Default: the meter's. */
    plan?: UsageView['plan'] | 'unreadable';
  } = {},
) {
  const runStore = createInMemoryRunStore();
  const sharedResumeStore = createInMemorySharedResumeStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      runStore,
      sharedResumeStore,
      meter: metering.meter,
      usageView: async (uid) => {
        if (opts.plan === 'unreadable') throw new Error('store down');
        const view = await metering.usageView(uid);
        return opts.plan ? { ...view, plan: opts.plan } : view;
      },
      owner: () => OWNER,
      publicLimitConfig: {
        addressKey: 'addressKey' in opts ? opts.addressKey : 'test-key',
        perHour: { public_read: opts.readsPerHour ?? 100, public_view: 100 },
      },
    }),
  );
  const run = await runStore.create({
    owner_id: OWNER,
    resume_text: 'x',
    job_text: 'y',
  });
  await runStore.update(run.run_id, OWNER, {
    status: 'done',
    result: sampleTailored,
  });
  const json = { 'content-type': 'application/json' };
  const share = async (visibility = DEFAULT_SHARE_VISIBILITY) => {
    const res = await app.request(`/runs/${run.run_id}/share`, {
      method: 'PUT',
      headers: json,
      body: JSON.stringify({ visibility }),
    });
    return { res, status: (await res.json()) as ShareStatus };
  };
  const visitor = { 'x-forwarded-for': '203.0.113.7' };
  const open = (link: string) =>
    app.request(`/public/resumes/${link}`, { headers: visitor });
  const view = (link: string) =>
    app.request(`/public/resumes/${link}/views`, {
      method: 'POST',
      headers: visitor,
    });
  return {
    app,
    runStore,
    sharedResumeStore,
    runId: run.run_id,
    share,
    open,
    view,
  };
}

describe('sharing a resume as a link', () => {
  it('publishes the resume without contact details unless the owner shows them', async () => {
    const t = await setup();
    // An edit the owner made: the public copy must not carry what it replaced.
    await t.runStore.update(t.runId, OWNER, {
      presentation: {
        template_id: 'harvard',
        edits: [{ kind: 'set', path: 'summary', value: 'Rewritten summary' }],
        updated_at: '2026-10-26T00:00:00.000Z',
      },
    });
    const { res, status } = await t.share();
    expect(res.status).toBe(200);

    const page = await t.open(status.link_id);
    expect(page.status).toBe(200);
    expect(page.headers.get('cache-control')).toBe('no-store');
    expect(page.headers.get('x-robots-tag')).toContain('noindex');
    const body = await page.text();
    expect(body).toContain('Ada Lovelace');
    expect(body).toContain('Rewritten summary');
    expect(body).not.toContain('Site Reliability Engineer');
    expect(body).not.toContain('ada@example.com');
    expect(JSON.stringify(t.sharedResumeStore.all())).not.toContain(
      'ada@example.com',
    );
    // Nothing that names the account or the run.
    expect(body).not.toContain(OWNER);
    expect(body).not.toContain(t.runId);

    await t.share({ ...DEFAULT_SHARE_VISIBILITY, email: true });
    expect(await (await t.open(status.link_id)).text()).toContain(
      'ada@example.com',
    );
  });

  /*
   * The public page is drawn in a visitor's browser and can be printed, so a
   * free owner's link carries the mark their file does (#169) — from the plan
   * now, and drawn when the plan cannot be read rather than left off.
   */
  it('marks a link by its owner’s plan when the page is served', async () => {
    const marks = async (plan: UsageView['plan'] | 'unreadable') => {
      const t = await setup({ plan });
      const { status } = await t.share();
      const view = (await (
        await t.open(status.link_id)
      ).json()) as PublicResumeView;
      return view.watermarks;
    };
    expect(await marks('free')).toEqual([BRAND_WATERMARK]);
    expect(await marks('pro')).toEqual([]);
    expect(await marks('unreadable')).toEqual([BRAND_WATERMARK]);
  });

  it('keeps the link and its count when the owner updates it', async () => {
    const t = await setup();
    const first = (await t.share()).status;
    expect((await t.view(first.link_id)).status).toBe(204);
    expect((await t.view(first.link_id)).status).toBe(204);

    await t.runStore.update(t.runId, OWNER, {
      updated_at: '2999-01-01T00:00:00.000Z',
    });
    const before = await t.app.request(`/runs/${t.runId}/share`);
    expect(((await before.json()) as ShareStatus).outdated).toBe(true);

    const second = (await t.share()).status;
    expect(second.link_id).toBe(first.link_id);
    expect(second.view_count).toBe(2);
  });

  it('stops serving the link when sharing stops or the resume is deleted', async () => {
    const t = await setup();
    const { status } = await t.share();
    await t.app.request(`/runs/${t.runId}/share`, { method: 'DELETE' });
    expect((await t.open(status.link_id)).status).toBe(404);
    expect((await t.view(status.link_id)).status).toBe(404);

    const again = (await t.share()).status;
    await t.app.request(`/runs/${t.runId}`, { method: 'DELETE' });
    expect((await t.open(again.link_id)).status).toBe(404);
    expect(t.sharedResumeStore.all()).toEqual([]);
  });

  it('refuses a resume that is not finished', async () => {
    const t = await setup();
    const draft = await t.runStore.create({
      owner_id: OWNER,
      resume_text: 'x',
      job_text: 'y',
    });
    const res = await t.app.request(`/runs/${draft.run_id}/share`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ visibility: DEFAULT_SHARE_VISIBILITY }),
    });
    expect(res.status).toBe(409);
    expect(t.sharedResumeStore.all()).toEqual([]);
  });
});

describe('the public endpoints', () => {
  it('limit one address, and say when to come back', async () => {
    const t = await setup({ readsPerHour: 2 });
    const { status } = await t.share();
    expect((await t.open(status.link_id)).status).toBe(200);
    expect((await t.open(status.link_id)).status).toBe(200);
    const refused = await t.open(status.link_id);
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBeTruthy();
  });

  it('refuse every request when no address key is configured', async () => {
    const t = await setup({ addressKey: undefined });
    const { status } = await t.share();
    expect((await t.open(status.link_id)).status).toBe(429);
  });
});
