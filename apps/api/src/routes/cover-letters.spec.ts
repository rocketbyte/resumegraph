import { describe, expect, it } from 'vitest';
import {
  UnauthorizedError,
  type CoverLetterSummary,
  type CoverLetterView,
  type RunStore,
  type UsageMeter,
} from '@cvgs/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryCoverLetterStore,
  createInMemoryRunStore,
} from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleCoverLetter,
  sampleJobSpec,
} from '../testing/fake-llm.js';

const routing = {
  writerModel: 'writer-x',
  analystModel: 'analyst-x',
  extractorModel: 'extractor-x',
};

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

/** A run that has completed the interview (has job_spec + answers), ready for a letter. */
async function seedReadyRun(store: RunStore, owner = 'user-1') {
  const run = await store.create({
    owner_id: owner,
    resume_text: 'RESUME-TEXT',
    job_text: 'JOB',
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
  runStore?: RunStore;
  coverLetterStore?: ReturnType<typeof createInMemoryCoverLetterStore>;
  meter?: UsageMeter;
  owner?: () => string;
}

function makeApp(opts: Opts = {}) {
  const runStore = opts.runStore ?? createInMemoryRunStore();
  const coverLetterStore =
    opts.coverLetterStore ?? createInMemoryCoverLetterStore();
  const llm = new FakeLlm(opts.responses ?? [sampleCoverLetter]);
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      coverLetterStore,
      routing,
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
