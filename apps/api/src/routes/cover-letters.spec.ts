import { describe, expect, it } from 'vitest';
import {
  UnauthorizedError,
  type LlmMessage,
  type LlmResult,
  type CoverLetterSummary,
  type CoverLetterView,
  type ReservationSource,
  type RunStore,
  type Subscription,
  type UsageMeter,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryCareerProfileStore,
  createInMemoryCoverLetterStore,
  createInMemoryRunStore,
} from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleCoverLetter,
  sampleJobSpec,
} from '../testing/fake-llm.js';

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

/** A run that has completed the interview (has job_spec + answers), ready for a letter. */
async function seedReadyRun(
  store: RunStore,
  owner = 'user-1',
  funded_by?: ReservationSource,
) {
  const run = await store.create({
    owner_id: owner,
    resume_text: 'RESUME-TEXT',
    job_text: 'JOB',
    ...(funded_by && { funded_by }),
  });
  await store.update(run.run_id, owner, {
    job_spec: sampleJobSpec,
    answers: [
      {
        requirement_id: 'terraform',
        question: 'Used Terraform?',
        answer: 'Yes',
      },
    ],
    status: 'done',
  });
  return run;
}

interface Opts {
  responses?: unknown[];
  llm?: FakeLlm;
  careerProfileStore?: ReturnType<typeof createInMemoryCareerProfileStore>;
  runStore?: RunStore;
  coverLetterStore?: ReturnType<typeof createInMemoryCoverLetterStore>;
  meter?: UsageMeter;
  owner?: () => string;
}

function makeApp(opts: Opts = {}) {
  const runStore = opts.runStore ?? createInMemoryRunStore();
  const coverLetterStore =
    opts.coverLetterStore ?? createInMemoryCoverLetterStore();
  const llm = opts.llm ?? new FakeLlm(opts.responses ?? [sampleCoverLetter]);
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      coverLetterStore,
      ...(opts.careerProfileStore && {
        careerProfileStore: opts.careerProfileStore,
      }),
      meter: opts.meter ?? createTestMetering().meter,
      usageView: async () => ({
        plan: 'free',
        limit: 3,
        used: 0,
        remaining: 3,
        period: '2026-07',
        credits: 0,
        subscription: null,
      }),
      owner: opts.owner ?? (() => 'user-1'),
    }),
  );
  return { app, runStore, coverLetterStore, llm };
}

describe('POST /runs/:id/cover-letter', () => {
  it('generates a grounded letter, meters it, and persists it', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore);
    const metering = createTestMetering();
    const { app, coverLetterStore } = makeApp({
      runStore,
      meter: metering.meter,
    });

    const res = await app.request(`/runs/${run.run_id}/cover-letter`, {
      method: 'POST',
    });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('event: delta');
    expect(text).toContain('event: result');
    // No resume text leaks through the stream.
    expect(text).not.toContain('RESUME-TEXT');

    // Persisted and listable for the owner.
    const list = await coverLetterStore.listByOwner('user-1');
    expect(list).toHaveLength(1);
    expect(list[0].run_id).toBe(run.run_id);
    expect(list[0].target_role).toBe(sampleJobSpec.title);
  });

  it('refuses generation for a run the caller does not own', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore, 'user-1');
    const { app, llm } = makeApp({ runStore, owner: () => 'user-2' });
    const res = await app.request(`/runs/${run.run_id}/cover-letter`, {
      method: 'POST',
    });
    expect(res.status).toBe(404);
    expect(llm.calls).toHaveLength(0);
  });

  it('blocks generation when the meter refuses the reservation (before any LLM call)', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore);
    const refusingMeter: UsageMeter = {
      async reserve() {
        return null;
      },
      async release() {
        /* no-op */
      },
    };
    const { app, llm, coverLetterStore } = makeApp({
      runStore,
      meter: refusingMeter,
    });
    const res = await app.request(`/runs/${run.run_id}/cover-letter`, {
      method: 'POST',
    });
    expect(res.status).toBe(402);
    expect(llm.calls).toHaveLength(0);
    expect(await coverLetterStore.listByOwner('user-1')).toHaveLength(0);
  });

  it('rejects an unauthenticated request with 401', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore);
    const { app } = makeApp({
      runStore,
      owner: () => {
        throw new UnauthorizedError();
      },
    });
    const res = await app.request(`/runs/${run.run_id}/cover-letter`, {
      method: 'POST',
    });
    expect(res.status).toBe(401);
  });
});

describe('what a letter costs', () => {
  const PRO: Subscription = {
    uid: 'user-1',
    plan: 'pro',
    provider: 'paypal',
    provider_subscription_id: 'I-TEST',
    status: 'active',
    cancel_at_period_end: false,
    updated_at: '2026-07-01T00:00:00.000Z',
  };
  const REFUSED = [{}, {}, {}];

  async function account(
    opts: {
      subscription?: Subscription;
      credits?: number;
      /** The free grant is already used, so only credits are left. */
      grantUsed?: boolean;
      responses?: unknown[];
    } = {},
  ) {
    const metering = createTestMetering({ subscription: opts.subscription });
    await metering.counters.withUsage('user-1', (current) => ({
      next: {
        ...current,
        credit_balance: opts.credits ?? 0,
        grant_count: opts.grantUsed ? 2 : 0,
      },
      value: undefined,
    }));
    const runStore = createInMemoryRunStore();
    const { app, llm } = makeApp({
      runStore,
      meter: metering.meter,
      responses: opts.responses ?? [
        sampleCoverLetter,
        sampleCoverLetter,
        sampleCoverLetter,
      ],
    });
    /** A finished resume, reserved the way `POST /runs` reserves one. */
    const resume = async () => {
      const reservation = await metering.meter.reserve('user-1');
      if (!reservation) throw new Error('no resume left');
      return seedReadyRun(runStore, 'user-1', reservation.source);
    };
    const letter = async (run_id: string) => {
      const res = await app.request(`/runs/${run_id}/cover-letter`, {
        method: 'POST',
      });
      return { status: res.status, body: await res.text() };
    };
    const used = () => metering.counters.read('user-1');
    return { app, llm, metering, runStore, resume, letter, used };
  }

  it('is nothing on Pro, even with no resumes and no credits left', async () => {
    const t = await account({ subscription: PRO });
    const run = await t.resume();
    await t.metering.counters.withUsage('user-1', (current) => ({
      next: { ...current, count: 300 },
      value: undefined,
    }));
    expect(await t.metering.meter.reserve('user-1')).toBeNull();

    expect((await t.letter(run.run_id)).body).toContain('event: result');
    expect(await t.used()).toMatchObject({ count: 300, cover_letters: 1 });
  });

  it('is one resume on Free, as before', async () => {
    const t = await account();
    const run = await t.resume();
    await t.letter(run.run_id);
    expect(await t.used()).toMatchObject({ grant_count: 2, cover_letters: 0 });
    expect((await t.letter(run.run_id)).status).toBe(402);
  });

  it('is included once with the credit that bought the resume', async () => {
    const t = await account({ credits: 2, grantUsed: true });
    const run = await t.resume();
    expect((await t.used()).credit_balance).toBe(1);

    const [listed] = await jsonOf<{ letter_included?: true }[]>(
      await t.app.request('/runs'),
    );
    expect(listed.letter_included).toBe(true);

    await t.letter(run.run_id);
    expect((await t.used()).credit_balance).toBe(1);
    await t.letter(run.run_id);
    expect((await t.used()).credit_balance).toBe(0);
  });

  it('is included for one of two letters asked for at once', async () => {
    const t = await account({ credits: 2, grantUsed: true });
    const run = await t.resume();
    const both = await Promise.all([
      t.letter(run.run_id),
      t.letter(run.run_id),
    ]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    expect((await t.used()).credit_balance).toBe(0);
  });

  it('gives back exactly what a letter that failed drew', async () => {
    const included = await account({
      credits: 1,
      grantUsed: true,
      responses: [...REFUSED, sampleCoverLetter],
    });
    const run = await included.resume();
    expect((await included.letter(run.run_id)).body).toContain('event: error');
    // No credit left, so only the included letter can pay for this one.
    expect((await included.letter(run.run_id)).body).toContain('event: result');

    const pro = await account({ subscription: PRO, responses: REFUSED });
    const proRun = await pro.resume();
    await pro.letter(proRun.run_id);
    expect(await pro.used()).toMatchObject({ count: 1, cover_letters: 0 });
  });

  it('keeps the included letter while Pro pays for letters', async () => {
    const t = await account({ credits: 1, grantUsed: true });
    const run = await t.resume();
    await t.metering.subscriptions.upsert(PRO);
    await t.letter(run.run_id);
    expect(await t.runStore.claimIncludedLetter(run.run_id, 'user-1')).toBe(
      true,
    );
  });

  it('is refused on a cancelled plan whose allowance has ended', async () => {
    const t = await account({
      grantUsed: true,
      subscription: {
        ...PRO,
        status: 'cancelled',
        cancel_at_period_end: true,
        cancelled_at: '2026-07-02T00:00:00.000Z',
        current_period_end: '2999-01-01T00:00:00.000Z',
      },
    });
    const run = await seedReadyRun(t.runStore, 'user-1', 'allowance');
    expect((await t.letter(run.run_id)).status).toBe(402);
    expect(t.llm.calls).toHaveLength(0);
  });
});

describe('GET /cover-letters', () => {
  it('lists summaries only (no letter body) and reads one by id, owner-scoped', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore);
    const { app } = makeApp({ runStore });

    // Generate one — drain the SSE body so the save completes before we read.
    await (
      await app.request(`/runs/${run.run_id}/cover-letter`, { method: 'POST' })
    ).text();

    const list = await jsonOf<CoverLetterSummary[]>(
      await app.request('/cover-letters'),
    );
    expect(list).toHaveLength(1);
    // Summary carries no letter body.
    expect(JSON.stringify(list)).not.toContain('greeting');
    expect(JSON.stringify(list)).not.toContain('Sincerely');

    const full = await jsonOf<CoverLetterView>(
      await app.request(`/cover-letters/${list[0].id}`),
    );
    expect(full.letter.signature).toBe('Ada Lovelace');
  });

  it('does not return another user’s letter', async () => {
    const runStore = createInMemoryRunStore();
    const coverLetterStore = createInMemoryCoverLetterStore();
    const run = await seedReadyRun(runStore, 'user-1');
    const owner1 = makeApp({
      runStore,
      coverLetterStore,
      owner: () => 'user-1',
    });
    await (
      await owner1.app.request(`/runs/${run.run_id}/cover-letter`, {
        method: 'POST',
      })
    ).text();
    const [summary] = await coverLetterStore.listByOwner('user-1');

    const owner2 = makeApp({
      runStore,
      coverLetterStore,
      owner: () => 'user-2',
    });
    const res = await owner2.app.request(`/cover-letters/${summary.id}`);
    expect(res.status).toBe(404);
  });
});

describe('archiving and deleting a cover letter', () => {
  async function seeded(owner = 'user-1') {
    const coverLetterStore = createInMemoryCoverLetterStore();
    const saved = await coverLetterStore.save({
      owner_id: owner,
      run_id: 'run-1',
      target_role: 'Staff SRE',
      letter: sampleCoverLetter,
    });
    return { coverLetterStore, id: saved.id };
  }

  const archive = (
    app: ReturnType<typeof makeApp>['app'],
    id: string,
    archived: unknown,
  ) =>
    app.request(`/cover-letters/${id}/archive`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ archived }),
    });

  it('archives and restores, and the listing carries the date', async () => {
    const { coverLetterStore, id } = await seeded();
    const { app } = makeApp({ coverLetterStore });

    const res = await archive(app, id, true);
    const { archived_at } = await jsonOf<{ archived_at: string }>(res);
    expect(archived_at).toBeTruthy();
    const [listed] = await jsonOf<CoverLetterSummary[]>(
      await app.request('/cover-letters'),
    );
    expect(listed.archived_at).toBe(archived_at);

    // Archiving again keeps the first date.
    expect(
      await jsonOf<{ archived_at: string }>(await archive(app, id, true)),
    ).toEqual({ archived_at });

    expect(await jsonOf(await archive(app, id, false))).toEqual({
      archived_at: null,
    });
  });

  it('deletes the letter only', async () => {
    const { coverLetterStore, id } = await seeded();
    const { app } = makeApp({ coverLetterStore });

    const res = await app.request(`/cover-letters/${id}`, { method: 'DELETE' });
    expect(res.status).toBe(204);
    expect(await coverLetterStore.listByOwner('user-1')).toHaveLength(0);
  });

  it('refuses another account’s letter for both, changing nothing', async () => {
    const { coverLetterStore, id } = await seeded('user-2');
    const { app } = makeApp({ coverLetterStore, owner: () => 'user-1' });

    expect((await archive(app, id, true)).status).toBe(404);
    expect(
      (await app.request(`/cover-letters/${id}`, { method: 'DELETE' })).status,
    ).toBe(404);
    const [theirs] = await coverLetterStore.listByOwner('user-2');
    expect(theirs.archived_at).toBeUndefined();
  });
});

/** A FakeLlm that keeps what it was asked, so a test can read the prompt. */
class RecordingLlm extends FakeLlm {
  readonly prompts: string[] = [];
  override async structured<T>(
    schema: Parameters<FakeLlm['structured']>[0],
    messages: LlmMessage[],
    opts: Parameters<FakeLlm['structured']>[2],
  ) {
    this.prompts.push(messages.map((m) => m.content).join('\n'));
    return super.structured(schema, messages, opts) as Promise<LlmResult<T>>;
  }
}

const post = (
  app: ReturnType<typeof makeApp>['app'],
  path: string,
  body?: unknown,
) =>
  app.request(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

describe('notes on a letter from a resume', () => {
  it('reach the writer as direction', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore);
    const llm = new RecordingLlm([sampleCoverLetter]);
    const { app } = makeApp({ runStore, llm });

    await (
      await post(app, `/runs/${run.run_id}/cover-letter`, {
        notes: { recipient: 'Dana Ruiz', emphasis: 'on-call leadership' },
      })
    ).text();

    expect(llm.prompts[0]).toContain('Address it to: Dana Ruiz');
    expect(llm.prompts[0]).toContain('Lead with: on-call leadership');
  });

  it('refuses notes that are not notes, before anything is metered', async () => {
    const runStore = createInMemoryRunStore();
    const run = await seedReadyRun(runStore);
    const { app, llm } = makeApp({ runStore });
    const res = await post(app, `/runs/${run.run_id}/cover-letter`, {
      notes: { tone: 'bold' },
    });
    expect(res.status).toBe(400);
    expect(llm.calls).toHaveLength(0);
  });
});

describe('POST /cover-letters — from a posting', () => {
  async function withProfile() {
    const careerProfileStore = createInMemoryCareerProfileStore();
    await careerProfileStore.put(
      {
        owner_id: 'user-1',
        resume: {
          name: 'Ada Lovelace',
          contact: {},
          links: [],
          summary: 'Platform engineer running production Kubernetes.',
          skills: [],
          experience: [],
          education: [],
          certifications: [],
          custom_sections: [],
          section_headings: {},
          achievements: [],
          courses: [],
          passions: [],
          languages: [],
        },
        sources: [],
        provenance: [],
        evidence: [],
      },
      0,
    );
    return careerProfileStore;
  }

  it('reads the posting, grounds in the career profile, and saves a letter with no run', async () => {
    const coverLetterStore = createInMemoryCoverLetterStore();
    const llm = new RecordingLlm([sampleJobSpec, sampleCoverLetter]);
    const { app } = makeApp({
      llm,
      coverLetterStore,
      careerProfileStore: await withProfile(),
    });

    const res = await post(app, '/cover-letters', {
      job_text: 'Senior Platform Engineer at Globex. Kubernetes, Terraform.',
    });
    const body = await res.text();

    // The job analyst, then the writer: two calls, no gap analysis.
    expect(llm.calls).toHaveLength(2);
    expect(llm.prompts[1]).toContain('running production Kubernetes');
    expect(body).toContain('event: result');

    const [saved] = await coverLetterStore.listByOwner('user-1');
    expect(saved.run_id).toBeUndefined();
    expect(saved.target_role).toBe(sampleJobSpec.title);
  });

  it('refuses without a career profile, before reserving or calling a model', async () => {
    const reserved: string[] = [];
    const { app, llm } = makeApp({
      careerProfileStore: createInMemoryCareerProfileStore(),
      meter: {
        async reserve(owner) {
          reserved.push(owner);
          return null;
        },
        async release() {
          /* nothing reserved */
        },
      },
    });
    const res = await post(app, '/cover-letters', { job_text: 'A posting.' });
    expect(res.status).toBe(409);
    expect(await jsonOf<{ error: string }>(res)).toEqual({
      error: 'no_career_profile',
    });
    expect(reserved).toHaveLength(0);
    expect(llm.calls).toHaveLength(0);
  });

  it('does not answer "no career profile" when the profile cannot be read', async () => {
    const unreadable = createInMemoryCareerProfileStore();
    unreadable.get = async () => {
      throw new Error('firestore unavailable');
    };
    const { app, llm } = makeApp({ careerProfileStore: unreadable });
    const res = await post(app, '/cover-letters', { job_text: 'A posting.' });
    expect(res.status).toBe(500);
    expect(llm.calls).toHaveLength(0);
  });

  it('refuses an empty posting', async () => {
    const { app } = makeApp({ careerProfileStore: await withProfile() });
    expect((await post(app, '/cover-letters', { job_text: '  ' })).status).toBe(
      400,
    );
  });
});

/**
 * Editing is TYPING. It reaches the store and never the model, so it spends
 * no allowance and may be repeated as often as the candidate likes.
 */
describe('PATCH /cover-letters/:id', () => {
  const edited = {
    ...sampleCoverLetter,
    greeting: 'Dear Acme,',
    paragraphs: ['I run Kubernetes in production.'],
  };

  const patch = (
    app: ReturnType<typeof makeApp>['app'],
    id: string,
    body: unknown,
  ) =>
    app.request(`/cover-letters/${id}`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  async function seeded(owner = 'user-1') {
    const coverLetterStore = createInMemoryCoverLetterStore();
    const saved = await coverLetterStore.save({
      owner_id: owner,
      letter: sampleCoverLetter,
    });
    return { coverLetterStore, id: saved.id };
  }

  it('stores the candidate’s own wording and the date they set', async () => {
    const { coverLetterStore, id } = await seeded();
    const { app, llm } = makeApp({ coverLetterStore });

    const res = await patch(app, id, { letter: edited, date: '2026-03-04' });

    expect(res.status).toBe(200);
    const view = await jsonOf<{ letter: typeof edited; date: string }>(res);
    expect(view.letter.greeting).toBe('Dear Acme,');
    expect(view.date).toBe('2026-03-04');
    expect(await coverLetterStore.getById('user-1', id)).toMatchObject({
      letter: edited,
      date: '2026-03-04',
    });
    // Typing, not writing.
    expect(llm.calls).toHaveLength(0);
  });

  it('does not edit another account’s letter, and says only "not found"', async () => {
    const { coverLetterStore, id } = await seeded('someone-else');
    const { app } = makeApp({ coverLetterStore });

    expect((await patch(app, id, { letter: edited })).status).toBe(404);
    expect(
      (await coverLetterStore.getById('someone-else', id))?.letter,
    ).toEqual(sampleCoverLetter);
  });

  it('refuses a letter that is not one', async () => {
    const { coverLetterStore, id } = await seeded();
    const { app } = makeApp({ coverLetterStore });

    const res = await patch(app, id, { letter: { greeting: 'Hi' } });

    expect(res.status).toBe(400);
  });
});
