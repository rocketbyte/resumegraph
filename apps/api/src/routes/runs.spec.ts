import { aiStep } from '@resumegraph/agents';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import {
  createInMemoryCareerProfileStore,
  createInMemoryCoverLetterStore,
  createInMemoryFailureLog,
} from '../dev/memory.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from '../testing/fake-llm.js';
import {
  asResumeObject,
  roleKey,
  shownResume,
  UnauthorizedError,
  type CareerProfileStore,
  type CoverLetterStore,
  type CreateRunResponse,
  type ResumeObject,
  type RunJobView,
  type RunRecord,
  type RunStore,
  type RunSummary,
  type RunView,
  type UsageMeter,
} from '@resumegraph/core';

/** A writer output that grounded terraform: off the missing list, and on the page. */
const groundedTailored = {
  ...sampleTailored,
  resume_object: {
    ...sampleTailored.resume_object,
    summary: 'SRE who runs Kubernetes with Terraform',
    experience: sampleTailored.resume_object.experience.map((role) => ({
      ...role,
      bullets: [...role.bullets, 'Provisioned the estate with Terraform'],
    })),
  },
  still_missing: [],
};

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

function appWith(
  responses: unknown[],
  opts: {
    runStore?: RunStore;
    meter?: UsageMeter;
    owner?: string;
    careerProfileStore?: CareerProfileStore;
    coverLetterStore?: CoverLetterStore;
  } = {},
) {
  const llm = new FakeLlm(responses);
  const runStore = opts.runStore ?? createInMemoryRunStore();
  const careerProfileStore =
    opts.careerProfileStore ?? createInMemoryCareerProfileStore();
  const app = createApp(
    buildDeps({
      llm,
      runStore,
      careerProfileStore,
      ...(opts.coverLetterStore
        ? { coverLetterStore: opts.coverLetterStore }
        : {}),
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
      owner: () => opts.owner ?? 'user-1',
    }),
  );
  return { app, llm, runStore, careerProfileStore };
}

const createBody = {
  resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
  job_text: 'JOB',
};

describe('DELETE /runs/:id', () => {
  async function aRun(store: ReturnType<typeof createInMemoryRunStore>) {
    return store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
  }

  it('removes the document, and its cover letters with it', async () => {
    /*
     * A HARD delete. A run holds the candidate's resume text and their
     * interview answers; a letter written from it carries the same content, so
     * keeping the letter would leave that under a job they can no longer see.
     */
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const coverLetterStore = createInMemoryCoverLetterStore();
    await coverLetterStore.save({
      owner_id: 'user-1',
      run_id: run.run_id,
      target_role: 'Staff SRE',
      letter: {
        greeting: 'Dear Hiring Team,',
        paragraphs: ['Hello.'],
        closing: 'Sincerely,',
        signature: 'Ada',
        still_missing: [],
      },
    });
    const { app } = appWith([], { runStore, coverLetterStore });

    const res = await app.request(`/runs/${run.run_id}`, { method: 'DELETE' });
    expect(res.status).toBe(204);
    expect(await runStore.get(run.run_id, 'user-1')).toBeNull();
    expect(await coverLetterStore.listByOwner('user-1')).toEqual([]);
  });

  it('leaves another owner’s document alone, and says nothing about it', async () => {
    /*
     * `204` either way: the response discloses nothing about whether the run
     * existed or whose it was, the reasoning the other run routes already
     * record. The store answers ownership itself rather than taking the
     * caller's word for it.
     */
    const runStore = createInMemoryRunStore();
    const theirs = await runStore.create({
      owner_id: 'user-2',
      resume_text: 'THEIRS',
      job_text: 'JOB',
    });
    const { app } = appWith([], { runStore });

    const res = await app.request(`/runs/${theirs.run_id}`, {
      method: 'DELETE',
    });
    expect(res.status).toBe(204);
    expect(await runStore.get(theirs.run_id, 'user-2')).not.toBeNull();
  });

  it('is 204 for a run that never existed', async () => {
    const { app } = appWith([]);
    const res = await app.request('/runs/nope', { method: 'DELETE' });
    expect(res.status).toBe(204);
  });

  it('keeps letters written from OTHER runs', async () => {
    // The cascade is scoped to the run being deleted, not to the owner.
    const runStore = createInMemoryRunStore();
    const gone = await aRun(runStore);
    const kept = await aRun(runStore);
    const coverLetterStore = createInMemoryCoverLetterStore();
    for (const run_id of [gone.run_id, kept.run_id]) {
      await coverLetterStore.save({
        owner_id: 'user-1',
        run_id,
        letter: {
          greeting: 'Dear Hiring Team,',
          paragraphs: ['Hello.'],
          closing: 'Sincerely,',
          signature: 'Ada',
          still_missing: [],
        },
      });
    }
    const { app } = appWith([], { runStore, coverLetterStore });

    await app.request(`/runs/${gone.run_id}`, { method: 'DELETE' });
    const left = await coverLetterStore.listByOwner('user-1');
    expect(left.map((l) => l.run_id)).toEqual([kept.run_id]);
  });
});

describe('PUT /runs/:id/archive', () => {
  const archive = (
    app: ReturnType<typeof appWith>['app'],
    id: string,
    archived: unknown,
  ) =>
    app.request(`/runs/${id}/archive`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ archived }),
    });

  it('archives and restores, leaving the document itself alone', async () => {
    const runStore = createInMemoryRunStore();
    const run = await runStore.create({
      owner_id: 'user-1',
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
    const { app } = appWith([], { runStore });

    const res = await archive(app, run.run_id, true);
    expect(res.status).toBe(200);
    const { archived_at } = (await res.json()) as { archived_at: string };
    expect(archived_at).toBeTruthy();

    const [listed] = await runStore.listByOwner('user-1');
    expect(listed.archived_at).toBe(archived_at);
    expect((await runStore.get(run.run_id, 'user-1'))?.job_text).toBe('JOB');

    const restored = await archive(app, run.run_id, false);
    expect(await restored.json()).toEqual({ archived_at: null });
    const after = await runStore.get(run.run_id, 'user-1');
    expect(after && 'archived_at' in after).toBe(false);
  });

  it('refuses a run belonging to somebody else, and changes nothing', async () => {
    const runStore = createInMemoryRunStore();
    const theirs = await runStore.create({
      owner_id: 'user-2',
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
    const { app } = appWith([], { runStore, owner: 'user-1' });

    expect((await archive(app, theirs.run_id, true)).status).toBe(404);
    expect(
      (await runStore.get(theirs.run_id, 'user-2'))?.archived_at,
    ).toBeUndefined();
  });

  it('refuses a body that is not a flag', async () => {
    const runStore = createInMemoryRunStore();
    const run = await runStore.create({ owner_id: 'user-1', resume_text: 'R' });
    const { app } = appWith([], { runStore });
    expect((await archive(app, run.run_id, 'yes')).status).toBe(400);
  });
});

describe('PUT /runs/:id/name', () => {
  async function aRun(
    store: ReturnType<typeof createInMemoryRunStore>,
    owner = 'user-1',
  ) {
    return store.create({
      owner_id: owner,
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
  }

  const rename = (
    app: ReturnType<typeof appWith>['app'],
    id: string,
    name: unknown,
  ) =>
    app.request(`/runs/${id}/name`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name }),
    });

  it('stores the name and leaves the rest of the run alone', async () => {
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });

    const res = await rename(app, run.run_id, '  Acme, second attempt  ');
    expect(res.status).toBe(200);

    const after = await runStore.get(run.run_id, 'user-1');
    /* Trimmed by the schema, so a name cannot be stored as something that
       renders as a title which looks blank. */
    expect(after?.name).toBe('Acme, second attempt');
    /* The posting is untouched: a renamed document has not lost which job it
       was written against. */
    expect(after?.job_text).toBe('JOB');
    expect(after?.status).toBe(run.status);
  });

  it('refuses a run belonging to somebody else without disclosing it exists', async () => {
    const runStore = createInMemoryRunStore();
    const theirs = await aRun(runStore, 'user-2');
    const { app } = appWith([], { runStore, owner: 'user-1' });

    const res = await rename(app, theirs.run_id, 'Mine now');
    expect(res.status).toBe(404);
    /* The same answer a missing run gets, so the status cannot be read as
       "this exists but is not yours". */
    const missing = await rename(app, 'no-such-run', 'Mine now');
    expect(missing.status).toBe(404);
    expect(await jsonOf(res)).toEqual(await jsonOf(missing));

    expect((await runStore.get(theirs.run_id, 'user-2'))?.name).toBeUndefined();
  });

  it('refuses an over-long name without partially writing the run', async () => {
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });
    await rename(app, run.run_id, 'Keeper');

    const res = await rename(app, run.run_id, 'x'.repeat(81));
    expect(res.status).toBe(400);
    /* The name it already had, not a half-applied one. */
    expect((await runStore.get(run.run_id, 'user-1'))?.name).toBe('Keeper');
  });

  it('refuses a name carrying a newline', async () => {
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });

    expect((await rename(app, run.run_id, 'Two\nlines')).status).toBe(400);
  });

  it('does not echo the submitted name back in the refusal', async () => {
    /*
     * A rejection body is the one place a refused name could escape into a log
     * that the route itself is careful to keep it out of. The issues describe
     * the constraint that failed, never the text.
     */
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });

    const res = await rename(app, run.run_id, `${'x'.repeat(70)} SECRET-NAME`);
    expect(res.status).toBe(400);
    expect(JSON.stringify(await res.json())).not.toContain('SECRET-NAME');
  });

  it('clears the name, so the document goes back to its derived title', async () => {
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });
    await rename(app, run.run_id, 'Temporary');

    const res = await rename(app, run.run_id, '');
    expect(res.status).toBe(200);
    /*
     * ABSENT, not an empty string. A name that is present and blank would make
     * every surface decide for itself whether that counts as named — and in
     * Firestore the key is removed outright, which the in-memory store mirrors.
     */
    const after = await runStore.get(run.run_id, 'user-1');
    expect(after?.name).toBeUndefined();
    expect('name' in (after as object)).toBe(false);
  });

  it('treats a field cleared down to a stray space as a clear', async () => {
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });
    await rename(app, run.run_id, 'Temporary');

    expect((await rename(app, run.run_id, '   ')).status).toBe(200);
    expect((await runStore.get(run.run_id, 'user-1'))?.name).toBeUndefined();
  });

  it('costs no allowance and calls no model', async () => {
    /*
     * Naming is typing. If this ever metered, pressing Rename would spend a
     * resume — and the #8 gate is about billable endpoints, which this is not.
     */
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const metering = createTestMetering();
    const { app, llm } = appWith([], { runStore, meter: metering.meter });

    await rename(app, run.run_id, 'Free to name');

    expect((await metering.counters.read('user-1')).grant_count).toBe(0);
    expect(llm.calls.length).toBe(0);
  });

  it('carries the name into the listing and the single-run view', async () => {
    const runStore = createInMemoryRunStore();
    const run = await aRun(runStore);
    const { app } = appWith([], { runStore });
    await rename(app, run.run_id, 'Acme, second attempt');

    const list = await jsonOf<RunSummary[]>(await app.request('/runs'));
    expect(list[0]?.name).toBe('Acme, second attempt');

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${run.run_id}`),
    );
    expect(view.name).toBe('Acme, second attempt');
  });
});

describe('POST /runs/blank', () => {
  /*
   * A document the candidate starts FROM SCRATCH: no posting, so no analyze, no
   * interview and no writer. Nothing here calls a model.
   */
  async function withName() {
    const careerProfileStore = createInMemoryCareerProfileStore();
    await careerProfileStore.put(
      {
        owner_id: 'user-1',
        resume: {
          name: 'Ada Lovelace',
          contact: {},
          links: [],
          summary: 'Engineer.',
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

  it('creates a finished, empty document without calling a model', async () => {
    const careerProfileStore = await withName();
    const { app, llm, runStore } = appWith([], { careerProfileStore });

    const res = await app.request('/runs/blank', { method: 'POST' });
    expect(res.status).toBe(201);
    const { run_id } = (await res.json()) as { run_id: string };

    /* Nothing was asked of the model, which is why this spends no allowance:
       the metering gate stands in front of billable work. */
    expect(llm.calls).toHaveLength(0);

    const stored = await runStore.get(run_id, 'user-1');
    /* `done` because it IS done — an empty resume is a complete document with
       nothing in it yet, and any other status sends the library card into an
       interview that does not exist. */
    expect(stored?.status).toBe('done');
    expect(stored?.result?.resume_object.name).toBe('Ada Lovelace');
    expect(stored?.result?.resume_object.experience).toEqual([]);
    /* No posting, so no job spec, no gap report and no match score — one
       absence, not four. */
    expect(stored?.job_text).toBeUndefined();
    expect(stored?.job_spec).toBeUndefined();
    expect(stored?.gap_report).toBeUndefined();
  });

  it('says the document came from a blank page', async () => {
    /*
     * Stated rather than inferred. The absence of `job` says the same thing
     * today, and every screen that wanted to know would have had to re-derive
     * it and agree about what the coincidence meant — which is how a document
     * nobody generated came to be labelled "Generated".
     */
    const careerProfileStore = await withName();
    const { app } = appWith([], { careerProfileStore });
    const created = await app.request('/runs/blank', { method: 'POST' });
    const { run_id } = (await created.json()) as { run_id: string };

    const res = await app.request(`/runs/${run_id}`);
    const view = (await res.json()) as { origin?: string; job?: unknown };
    expect(view.origin).toBe('scratch');
    expect(view.job, 'no posting behind it').toBeUndefined();
  });

  it('starts with a placeholder name when none is on file', async () => {
    const { app } = appWith([]);
    const res = await app.request('/runs/blank', { method: 'POST' });
    expect(res.status).toBe(201);
    const { run_id } = (await res.json()) as { run_id: string };
    const view = (await (await app.request(`/runs/${run_id}`)).json()) as {
      result: { resume_object: { name: string } };
    };
    expect(view.result.resume_object.name).toBe('Your Name');
  });

  it('is reachable — `/runs/:id` does not swallow it', async () => {
    // The two are the same shape to a router, and the first registered wins.
    const { app } = appWith([]);
    const res = await app.request('/runs/blank', { method: 'POST' });
    expect(res.status).not.toBe(404);
  });
});

describe('POST /runs', () => {
  it('creates a run and returns match_score + questions, no resume text', async () => {
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(200);
    const body = await jsonOf<CreateRunResponse>(res);
    expect(body.run_id).toBeTruthy();
    expect(body.match_score).toBe(55);
    expect(body.questions).toHaveLength(1); // only the weak (terraform) req
    expect(JSON.stringify(body)).not.toContain('RESUME');
  });

  it('returns the analyzed job summary alongside the questions', async () => {
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    const body = await jsonOf<CreateRunResponse>(res);
    expect(body.job).toEqual({
      title: 'Site Reliability Engineer',
      company: 'Acme',
      seniority: 'senior',
      keywords: ['Kubernetes', 'Terraform'],
    });
  });

  it('lists every requirement with its evidence, and no resume proof', async () => {
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    const body = await jsonOf<CreateRunResponse>(res);
    expect(body.requirements?.map((r) => [r.id, r.evidence])).toEqual([
      ['kubernetes', 'strong'],
      ['terraform', 'none'],
    ]);
    // The gap report quotes the resume as proof; that never leaves the server.
    expect(JSON.stringify(body)).not.toContain('Ran production Kubernetes');
  });

  /**
   * Cost guard for `web-stitch-redesign` (#19): the job summary is a projection
   * of a spec the analyze segment already produced. If it ever starts costing a
   * call, this fails.
   */
  it('spends exactly two analyst calls — the summary adds none', async () => {
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport]);
    await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(llm.calls).toEqual([
      { model: aiStep('job_analyst').model, stream: false },
      { model: aiStep('gap_analyst').model, stream: false },
    ]);
  });

  it('rejects an invalid body with 400 and makes no LLM call', async () => {
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport]);
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify({ job_text: 'JOB' }), // missing resume_text
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(400);
    expect(llm.calls).toHaveLength(0);
  });

  it('blocks the run when the meter refuses the reservation', async () => {
    const refusingMeter: UsageMeter = {
      async reserve() {
        return null;
      },
      async release() {
        /* no-op */
      },
    };
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport], {
      meter: refusingMeter,
    });
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(402);
    expect(llm.calls).toHaveLength(0);
  });

  it('releases the reservation when analyze fails', async () => {
    let released = 0;
    const meter: UsageMeter = {
      async reserve() {
        return {
          id: 'r1',
          owner_id: 'user-1',
          operation: 'run',
          source: 'allowance' as const,
        };
      },
      async release() {
        released += 1;
      },
    };
    // invalid job spec on every attempt -> analyze throws
    const { app } = appWith([{ bad: true }, { bad: true }, { bad: true }], {
      meter,
    });
    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify(createBody),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(500);
    expect(released).toBe(1);
  });
});

/**
 * Where an answered experience happened.
 *
 * The record is the only structured resume that exists before the writer runs,
 * so it is the only thing the interview can offer roles from — and what the
 * candidate picks has to survive the round trip, because the writer acts on it
 * and #41 folds the result into a record with no TTL.
 */
describe('answer attribution', () => {
  const acme = {
    company: 'Acme Corp',
    title: 'Senior Engineer',
    start: '2021-03',
    end: 'Present',
    bullets: ['Ran the platform'],
    tech: [],
  };
  const record: ResumeObject = {
    name: 'Ada Lovelace',
    contact: {},
    links: [],
    custom_sections: [],
    section_headings: {},
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
    summary: 'SRE who runs Kubernetes with Terraform',
    skills: [],
    experience: [acme],
    education: [],
    certifications: [],
  };

  async function withRecord(resume = record) {
    const careerProfileStore = createInMemoryCareerProfileStore();
    await careerProfileStore.put(
      {
        owner_id: 'user-1',
        resume,
        sources: [],
        provenance: [],
        evidence: [],
      },
      0,
    );
    return careerProfileStore;
  }

  it('tailors from the record when no document is supplied', async () => {
    const careerProfileStore = await withRecord();
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport], {
      careerProfileStore,
    });

    const res = await app.request('/runs', {
      method: 'POST',
      // No resume_text: use what the product already knows.
      body: JSON.stringify({ job_text: 'JOB' }),
      headers: { 'content-type': 'application/json' },
    });

    expect(res.status).toBe(200);
    // Two calls: job_analyst and gap_analyst. No extraction — the record is
    // already structured.
    expect(llm.calls).toHaveLength(2);
  });

  it('lets a supplied document win over the record', async () => {
    const careerProfileStore = await withRecord();
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport], {
      careerProfileStore,
      runStore: store,
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify({
          resume_text: 'A DIFFERENT CV',
          job_text: 'JOB',
        }),
        headers: { 'content-type': 'application/json' },
      }),
    );

    const run = await store.get(created.run_id, 'user-1');
    expect(run?.resume_text).toBe('A DIFFERENT CV');
  });

  it('refuses when there is neither a document nor a record', async () => {
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport]);

    const res = await app.request('/runs', {
      method: 'POST',
      body: JSON.stringify({ job_text: 'JOB' }),
      headers: { 'content-type': 'application/json' },
    });

    expect(res.status).toBe(400);
    // Refused before reserving: a request that cannot be answered must not
    // spend an allowance on its way to a refusal.
    expect(llm.calls).toEqual([]);
  });

  it('offers the roles the record holds', async () => {
    const { app } = appWith([sampleJobSpec, sampleGapReport], {
      careerProfileStore: await withRecord(),
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    expect(created.questions[0].role_options).toEqual([
      {
        role_key: roleKey(acme),
        company: 'Acme Corp',
        title: 'Senior Engineer',
        start: '2021-03',
        end: 'Present',
      },
    ]);
  });

  it.each([
    ['no record', createInMemoryCareerProfileStore],
    ['a record without jobs', () => withRecord({ ...record, experience: [] })],
  ])(
    'offers the uploaded resume’s roles to a candidate with %s',
    async (_, stored) => {
      /* A first tailoring, or a guest's: the roles the analyst read are the
       places an answer can have happened (#140). */
      const { app } = appWith([sampleJobSpec, sampleGapReport], {
        careerProfileStore: await stored(),
      });

      const created = await jsonOf<CreateRunResponse>(
        await app.request('/runs', {
          method: 'POST',
          body: JSON.stringify(createBody),
          headers: { 'content-type': 'application/json' },
        }),
      );

      expect(
        created.questions[0].role_options.map((r) => [r.company, r.title]),
      ).toEqual([['Acme', 'SRE']]);
    },
  );

  it('offers no roles when neither a record nor the resume names one', async () => {
    const { app } = appWith([sampleJobSpec, { ...sampleGapReport, roles: [] }]);

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    expect(created.questions[0].role_options).toEqual([]);
  });

  it('stores the role the candidate named, resolved for later readers', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, sampleTailored], {
      runStore: store,
      careerProfileStore: await withRecord(),
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [
          {
            requirement_id: 'terraform',
            answer: 'Yes, 3 years',
            attribution: { kind: 'roles', role_keys: [roleKey(acme)] },
          },
        ],
      }),
      headers: { 'content-type': 'application/json' },
    });

    const run = await store.get(created.run_id, 'user-1');
    expect(run?.answers?.[0].attribution).toEqual({
      kind: 'roles',
      role_keys: [roleKey(acme)],
    });
    // Resolved once and carried, so the cover letter and the review read a
    // label rather than re-resolving a key against a record edited since.
    expect(run?.answers?.[0].attributed_roles?.[0].company).toBe('Acme Corp');
  });

  it('refuses a role the record does not hold', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, sampleTailored], {
      runStore: store,
      careerProfileStore: await withRecord(),
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [
          {
            requirement_id: 'terraform',
            answer: 'Yes, 3 years',
            // A key the caller made up. It must not reach the writer as though
            // the candidate had chosen it.
            attribution: { kind: 'roles', role_keys: ['fabricated|role|x|y'] },
          },
        ],
      }),
      headers: { 'content-type': 'application/json' },
    });

    const run = await store.get(created.run_id, 'user-1');
    expect(run?.answers?.[0].attribution).toEqual({
      kind: 'role_not_in_record',
    });
    expect(run?.answers?.[0].attributed_roles).toBeUndefined();
  });

  it('accepts an answer with no attribution, from an older client', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, sampleTailored], {
      runStore: store,
      careerProfileStore: await withRecord(),
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const res = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
      }),
      headers: { 'content-type': 'application/json' },
    });

    expect(res.status).toBe(200);
    const run = await store.get(created.run_id, 'user-1');
    expect(run?.answers?.[0].attribution).toBeUndefined();
  });
});

/*
 * The loop the phase exists for: what the interview learned reaches the record,
 * automatically, with no model call and no second confirmation.
 */
describe('a finished run enriches the record', () => {
  const acme = {
    company: 'Acme Corp',
    title: 'Senior Engineer',
    start: '2021-03',
    end: 'Present',
    bullets: ['Ran the platform'],
    tech: [],
  };
  const record: ResumeObject = {
    name: 'Ada Lovelace',
    contact: {},
    links: [],
    custom_sections: [],
    section_headings: {},
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
    summary: 'SRE who runs Kubernetes with Terraform',
    skills: [],
    experience: [acme],
    education: [],
    certifications: [],
  };
  /* The resume the run is tailored from: the same role the writer returns. */
  const enrichBody = {
    resume_text:
      'Ada Lovelace — Senior Engineer, Acme Corp (2021-03 – Present). Ran the platform.',
    job_text: 'JOB',
  };
  const NEW_BULLET = 'Provisioned 60 Terraform modules across the estate';

  /** A writer output that adds one bullet to Acme and declares where it came from. */
  const writerOutput = {
    ...sampleTailored,
    resume_object: {
      ...record,
      // Proof of a must-have leads its role, so this order is kept as it is.
      experience: [{ ...acme, bullets: [NEW_BULLET, ...acme.bullets] }],
    },
    answer_placements: [
      { entry_index: 0, bullet_index: 0, requirement_ids: ['terraform'] },
    ],
  };

  async function withRecord() {
    const store = createInMemoryCareerProfileStore();
    await store.put(
      {
        owner_id: 'user-1',
        resume: record,
        sources: [],
        provenance: [],
        evidence: [],
      },
      0,
    );
    return store;
  }

  /* The analyst names the role the uploaded resume holds — the same one. */
  const gapReport = {
    ...sampleGapReport,
    roles: [
      {
        company: 'Acme Corp',
        title: 'Senior Engineer',
        start: '2021-03',
        end: 'Present',
      },
    ],
  };

  async function runInterview(
    careerProfileStore: CareerProfileStore,
    attribution: unknown = { kind: 'roles', role_keys: [roleKey(acme)] },
    written: unknown = writerOutput,
  ) {
    const { app, llm } = appWith([sampleJobSpec, gapReport, written], {
      careerProfileStore,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(enrichBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    /*
     * The body is drained, not just awaited. Enrichment runs inside the SSE
     * callback after the result is stored, and `app.request` resolves as soon
     * as the headers are sent — asserting before the stream finishes reads the
     * record halfway through the run.
     */
    const res = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [
          {
            requirement_id: 'terraform',
            answer: 'Yes, 60 modules.',
            attribution,
          },
        ],
      }),
      headers: { 'content-type': 'application/json' },
    });
    await res.text();
    return { llm, run_id: created.run_id };
  }

  it('creates the record from the generated resume when there is none', async () => {
    /*
     * The first tailoring is where most people meet the record. With nothing to
     * merge against, the resume just generated becomes it — verbatim, and with
     * no model call, because it is already structured.
     */
    const store = createInMemoryCareerProfileStore();
    const { llm, run_id } = await runInterview(store);

    const created = await store.get('user-1');
    expect(created).not.toBeNull();
    expect(created?.version).toBe(1);
    // Exactly the generated resume, not a reduction of it.
    /*
     * The RECORD holds a full resume; the writer's schema omits
     * `custom_sections` so the model cannot emit one. Widened on both sides,
     * so this asserts the content matched rather than the shapes did.
     */
    expect(created?.resume).toEqual(asResumeObject(writerOutput.resume_object));
    expect(created?.sources.map((s) => s.ref)).toEqual([run_id]);
    // job_analyst, gap_analyst, writer. Creating the record adds none.
    expect(llm.calls).toHaveLength(3);
  });

  it('creates it even when the answer was tied to no role', async () => {
    // The record is seeded from the document, not from the attribution, so an
    // unplaced answer does not stop it existing.
    const store = createInMemoryCareerProfileStore();
    /* Unplaced, so the writer files it under no employer. */
    const unplaced = { ...writerOutput, answer_placements: [] };
    await runInterview(store, { kind: 'outside_work' }, unplaced);

    expect((await store.get('user-1'))?.resume).toEqual(
      asResumeObject(unplaced.resume_object),
    );
  });

  it('fills an existing but empty record rather than leaving it empty', async () => {
    const store = createInMemoryCareerProfileStore();
    await store.put(
      {
        owner_id: 'user-1',
        resume: { ...record, summary: '', experience: [] },
        sources: [],
        provenance: [],
        evidence: [],
      },
      0,
    );
    await runInterview(store);

    const after = await store.get('user-1');
    expect(after?.resume.experience).toHaveLength(1);
    expect(after?.version).toBe(2); // updated, not recreated
  });

  it('adds the answered experience at the role the candidate named', async () => {
    const store = await withRecord();
    const { llm } = await runInterview(store);

    const after = await store.get('user-1');
    expect(after?.resume.experience[0].bullets).toContain(NEW_BULLET);
    // Three calls: job_analyst, gap_analyst, writer. Enrichment adds none.
    expect(llm.calls).toHaveLength(3);
  });

  it('records the run it came from', async () => {
    const store = await withRecord();
    const { run_id } = await runInterview(store);

    const after = await store.get('user-1');
    expect(after?.sources.map((s) => s.ref)).toEqual([run_id]);
    expect(after?.sources[0].kind).toBe('run');
  });

  it('adds nothing for an answer the candidate tied to no role', async () => {
    const store = await withRecord();
    await runInterview(store, { kind: 'outside_work' });

    const after = await store.get('user-1');
    expect(after?.resume.experience[0].bullets).not.toContain(NEW_BULLET);
    expect(after?.version).toBe(1); // never written at all
  });

  it('leaves the tailored resume exactly as it was', async () => {
    const store = await withRecord();
    const { app } = appWith([sampleJobSpec, sampleGapReport, writerOutput], {
      careerProfileStore: store,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const answered = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [
          {
            requirement_id: 'terraform',
            answer: 'Yes, 60 modules.',
            attribution: { kind: 'roles', role_keys: [roleKey(acme)] },
          },
        ],
      }),
      headers: { 'content-type': 'application/json' },
    });
    await answered.text();

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );
    expect(view.result?.resume_object.experience[0].bullets).toEqual([
      NEW_BULLET,
      'Ran the platform',
    ]);
  });
});

/*
 * An interview the candidate walked away from. The questions lived only in the
 * create-run response, so closing the tab lost them — and with them the run and
 * the allowance it had already spent.
 */
describe('picking an unfinished interview back up', () => {
  it('returns the waiting interview with the run', async () => {
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );

    expect(view.status).toBe('awaiting_answers');
    expect(view.questions?.map((q) => q.requirement_id)).toEqual(
      created.questions.map((q) => q.requirement_id),
    );
    expect(view.job?.title).toBe(sampleJobSpec.title);
    // Derived from what the run already holds, never a second analysis.
    expect(JSON.stringify(view)).not.toContain('RESUME');
  });

  it('carries no interview once the run has produced a resume', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, sampleTailored], {
      runStore: store,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const answered = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [{ requirement_id: 'terraform', answer: 'Yes' }],
      }),
      headers: { 'content-type': 'application/json' },
    });
    await answered.text();

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );
    expect(view.status).toBe('done');
    expect(view.questions).toBeUndefined();
  });
});

describe('rewriting a finished resume', () => {
  const role = (company: string, ...bullets: string[]) => ({
    company,
    title: 'SRE',
    start: '2020-01',
    end: 'Present',
    bullets,
    tech: [],
  });
  const written = (
    experience: ReturnType<typeof role>[],
    over: Partial<typeof sampleTailored> = {},
  ) => ({
    ...sampleTailored,
    resume_object: { ...sampleTailored.resume_object, experience },
    answer_placements: [],
    still_missing: ['terraform'],
    ...over,
  });
  const before = written([
    role('Acme', 'Ran the Acme platform'),
    role('Globex', 'Ran the Globex platform'),
  ]);
  /* The roles the other way round, and the answer written under Acme. */
  const after = written(
    [
      role('Globex', 'Ran the Globex platform'),
      role('Acme', 'Ran the Acme platform', 'Provisioned it with Terraform'),
    ],
    {
      answer_placements: [
        { entry_index: 1, bullet_index: 1, requirement_ids: ['terraform'] },
      ],
      still_missing: [],
    },
  );
  const jobRoles = {
    ...sampleGapReport,
    roles: [
      { company: 'Acme', title: 'SRE', start: '2020-01', end: 'Present' },
      { company: 'Globex', title: 'SRE', start: '2020-01', end: 'Present' },
    ],
  };
  const myEdit = {
    template_id: 'harvard' as const,
    edits: [
      {
        kind: 'set' as const,
        path: 'experience.0.bullets',
        value: ['My words about Acme'],
      },
    ],
    updated_at: '2026-12-25T00:00:00Z',
  };

  /* The candidate placed the answer at Acme; only then may it be a bullet there. */
  const attribution = {
    kind: 'roles' as const,
    role_keys: [roleKey(role('Acme'))],
  };

  async function finished(status: 'done' | 'failed' = 'done') {
    const runStore = createInMemoryRunStore();
    const run = await runStore.create({
      owner_id: 'user-1',
      resume_text: 'RESUME — SRE at Acme and at Globex (2020-01 – Present)',
      job_text: 'JOB',
    });
    await runStore.update(run.run_id, 'user-1', {
      status,
      job_spec: sampleJobSpec,
      gap_report: jobRoles,
      result: before,
      presentation: myEdit,
      // What the failed follow-up of old had stored before the writer ran.
      ...(status === 'failed' && {
        answers: [
          {
            requirement_id: 'terraform',
            question: 'Have you used Terraform?',
            answer: 'I wrote the modules.',
            attribution,
          },
        ],
      }),
    });
    const read = async () => (await runStore.get(run.run_id, 'user-1'))!;
    return { runStore, run, read };
  }

  const answer = (app: ReturnType<typeof appWith>['app'], id: string) =>
    app.request(`/runs/${id}/answers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        answers: [
          {
            requirement_id: 'terraform',
            answer: 'I wrote the modules.',
            attribution,
          },
        ],
      }),
    });

  const shownByCompany = async (read: () => Promise<RunRecord>) => {
    const run = await read();
    return shownResume(run.result!, run.presentation).experience.map((e) => [
      e.company,
      e.bullets,
    ]);
  };

  it('shows the edits and the new answer under the right employer', async () => {
    const { runStore, run, read } = await finished();
    const { app } = appWith([after], { runStore });

    await (await answer(app, run.run_id)).text();

    expect(await shownByCompany(read)).toEqual([
      ['Globex', ['Ran the Globex platform']],
      ['Acme', ['My words about Acme', 'Provisioned it with Terraform']],
    ]);
    expect((await read()).status).toBe('done');
  });

  it('leaves the resume as it was when the writer fails', async () => {
    const { runStore, run, read } = await finished();
    const failureLog = createInMemoryFailureLog();
    const llm = new FakeLlm(['not a resume']);
    const app = createApp(
      buildDeps({
        llm,
        runStore,
        failureLog,
        meter: createTestMetering().meter,
        owner: () => 'user-1',
      }),
    );
    const was = await read();

    const stream = await (await answer(app, run.run_id)).text();

    expect(stream).toContain('event: error');
    expect(await read()).toEqual(was);
    const view = await jsonOf<RunView>(
      await app.request(`/runs/${run.run_id}`),
    );
    expect(view.status).toBe('done');
    expect(view.questions?.map((q) => q.requirement_id)).toEqual(['terraform']);
    expect(failureLog.all()).toMatchObject([
      { process: 'run.write', retry: 'resend', subject_id: run.run_id },
    ]);
  });

  it('keeps an edit saved while the resume was being rewritten', async () => {
    const { runStore, run, read } = await finished();
    const llm = new FakeLlm([after]);
    const structured = llm.structured.bind(llm);
    let during: RunRecord | undefined;
    llm.structured = async (schema, messages, opts) => {
      during = await read();
      await runStore.update(run.run_id, 'user-1', {
        presentation: {
          ...myEdit,
          edits: [
            { kind: 'set', path: 'summary', value: 'Saved meanwhile.' },
            ...myEdit.edits,
          ],
        },
      });
      return structured(schema, messages, opts);
    };
    const app = createApp(
      buildDeps({
        llm,
        runStore,
        meter: createTestMetering().meter,
        owner: () => 'user-1',
      }),
    );

    await (await answer(app, run.run_id)).text();

    expect(during).toMatchObject({ status: 'done', result: before });
    const now = await read();
    expect(shownResume(now.result!, now.presentation).summary).toBe(
      'Saved meanwhile.',
    );
  });

  it('finishes a resume an earlier failure had marked failed', async () => {
    const { runStore, run, read } = await finished('failed');
    const { app } = appWith([after], { runStore });

    const res = await app.request(`/runs/${run.run_id}/retry`, {
      method: 'POST',
    });
    await res.text();

    expect((await read()).status).toBe('done');
    // The answer was already on the run, so the new result is the first to use it.
    expect((await shownByCompany(read))[1]).toEqual([
      'Acme',
      ['My words about Acme', 'Provisioned it with Terraform'],
    ]);
  });
});

describe('POST /runs/:id/answers', () => {
  it('streams deltas then a result and persists the tailored resume', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, sampleTailored], {
      runStore: store,
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    const res = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
      }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain('event: delta');
    expect(text).toContain('event: result');

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );
    expect(view.status).toBe('done');
    expect(view.result?.still_missing).toContain('terraform');
    expect(JSON.stringify(view)).not.toContain('RESUME');

    // Both scores, and they are different questions: 55 is the uploaded
    // resume's match, and terraform stayed ungrounded here, so the tailored
    // resume earned nothing — which is the honest answer, not a bug.
    expect(view.match_score).toBe(55);
    expect(view.match_score_after).toBe(55);
  });

  it('says a rejected draft was thrown away before it sends the next', async () => {
    const promoted = {
      ...sampleTailored,
      resume_object: {
        ...sampleTailored.resume_object,
        experience: sampleTailored.resume_object.experience.map((role) => ({
          ...role,
          title: 'Principal SRE',
        })),
      },
    };
    const { app } = appWith([
      sampleJobSpec,
      sampleGapReport,
      promoted,
      sampleTailored,
    ]);
    const { run_id } = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    const res = await app.request(`/runs/${run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({ answers: [] }),
      headers: { 'content-type': 'application/json' },
    });

    const events = [...(await res.text()).matchAll(/^event: (\w+)/gm)].map(
      (m) => m[1],
    );
    expect(events.slice(0, 6)).toEqual([
      'delta',
      'delta',
      'restart',
      'delta',
      'delta',
      'result',
    ]);
  });

  it('emits the tailored resume’s score after the result', async () => {
    /*
     * The bug this closes (#27): the run finished and the only score anywhere
     * was `gap_analyst`'s 55, which measured the resume the candidate UPLOADED.
     * Here the writer grounds terraform, so the score has to move.
     */
    const store = createInMemoryRunStore();
    const grounded = groundedTailored;
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport, grounded], {
      runStore: store,
    });

    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const callsAfterAnalyze = llm.calls.length;

    const res = await app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({
        answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
      }),
      headers: { 'content-type': 'application/json' },
    });
    const text = await res.text();

    // The event is additive and lands after the terminal result, so a client
    // that does not know it has already finished the run.
    expect(text).toContain('event: score');
    expect(text.indexOf('event: score')).toBeGreaterThan(
      text.indexOf('event: result'),
    );
    // Terraform was the only weak requirement and the writer grounded it.
    expect(text).toMatch(/event: score\ndata: 100/);

    // Derived, not asked: the writer call is the ONLY one this request made.
    expect(llm.calls.length - callsAfterAnalyze).toBe(1);
  });

  it('emits no score when the writer failed', async () => {
    // Nothing was tailored, so there is nothing to score. An error must not
    // arrive with a number that implies a result.
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport, { bad: true }], {
      runStore: store,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const text = await (
      await app.request(`/runs/${created.run_id}/answers`, {
        method: 'POST',
        body: JSON.stringify({ answers: [] }),
        headers: { 'content-type': 'application/json' },
      })
    ).text();
    expect(text).toContain('event: error');
    expect(text).not.toContain('event: score');
  });

  it('refuses answers for a run owned by someone else', async () => {
    const store = createInMemoryRunStore();
    const owned = appWith([sampleJobSpec, sampleGapReport], {
      runStore: store,
      owner: 'user-1',
    });
    const created = await jsonOf<CreateRunResponse>(
      await owned.app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );

    // Different owner, same store
    const intruder = appWith([sampleTailored], {
      runStore: store,
      owner: 'user-2',
    });
    const res = await intruder.app.request(`/runs/${created.run_id}/answers`, {
      method: 'POST',
      body: JSON.stringify({ answers: [] }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(404);
    expect(intruder.llm.calls).toHaveLength(0);
  });
});

describe('GET /runs/:id — the tailored resume’s score (#27)', () => {
  it('omits the tailored score while the run has no tailored resume', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleJobSpec, sampleGapReport], {
      runStore: store,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );
    expect(view.match_score).toBe(55);
    expect(view.match_score_after).toBeUndefined();
  });

  it('scores a run that finished before this capability existed', async () => {
    /*
     * The payoff of deriving on read rather than storing: this record was
     * written straight into the store with no new field, exactly as a run
     * completed months ago would sit in Firestore today. It is still scored.
     */
    const store = createInMemoryRunStore();
    const run = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
    await store.update(run.run_id, 'user-1', {
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      answers: [
        {
          requirement_id: 'terraform',
          question: 'Have you used Terraform?',
          answer: 'Three years of it.',
        },
      ],
      result: groundedTailored,
      status: 'done',
    });

    const { app } = appWith([], { runStore: store, owner: 'user-1' });
    const view = await jsonOf<RunView>(
      await app.request(`/runs/${run.run_id}`),
    );
    expect(view.match_score).toBe(55);
    expect(view.match_score_after).toBe(100);

    // Reading a run must not write to it — the score is a projection.
    const stored = await store.get(run.run_id, 'user-1');
    expect(stored).not.toHaveProperty('match_score_after');
  });

  it('lists the tailored score alongside the original', async () => {
    const store = createInMemoryRunStore();
    const run = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
    await store.update(run.run_id, 'user-1', {
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      answers: [
        {
          requirement_id: 'terraform',
          question: 'Have you used Terraform?',
          answer: 'Three years of it.',
        },
      ],
      result: groundedTailored,
      status: 'done',
    });

    const { app } = appWith([], { runStore: store, owner: 'user-1' });
    const list = await jsonOf<RunSummary[]>(await app.request('/runs'));
    const summary = list.find((s) => s.run_id === run.run_id);
    expect(summary?.match_score).toBe(55);
    expect(summary?.match_score_after).toBe(100);
    // Still summary-only: one more integer, no text.
    expect(JSON.stringify(list)).not.toContain('RESUME');
  });
});

describe('GET /runs', () => {
  it('lists the caller’s runs newest first, summaries only', async () => {
    const store = createInMemoryRunStore();
    // Two runs for user-1 (one analyzed, one bare) and one for user-2.
    const a = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME-A',
      job_text: 'JOB',
    });
    await store.update(a.run_id, 'user-1', {
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      status: 'awaiting_answers',
    });
    await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME-B',
      job_text: 'JOB',
    });
    await store.create({
      owner_id: 'user-2',
      resume_text: 'OTHER-RESUME',
      job_text: 'JOB',
    });

    const { app } = appWith([], { runStore: store, owner: 'user-1' });
    const res = await app.request('/runs');
    expect(res.status).toBe(200);
    const list = await jsonOf<RunSummary[]>(res);

    // Owner-scoped: only user-1's two runs, never user-2's.
    expect(list).toHaveLength(2);
    // Newest first (self-consistent, independent of wall-clock granularity).
    const sorted = [...list].sort((x, y) =>
      y.created_at.localeCompare(x.created_at),
    );
    expect(list).toEqual(sorted);
    // Summary fields derived from the stored run.
    const analyzed = list.find((s) => s.run_id === a.run_id);
    expect(analyzed?.target_role).toBe(sampleJobSpec.title);
    expect(analyzed?.match_score).toBe(55);
    // No resume text or answers leak into the list.
    expect(JSON.stringify(list)).not.toContain('RESUME');
    expect(JSON.stringify(list)).not.toContain('OTHER');
  });

  /*
   * The template a listing draws each entry with (`library-template-previews`).
   *
   * It rides in the summary because a library that cannot tell one resume from
   * another is not a library. It is admitted on the same terms as the score
   * before it: a value from the fixed catalog describing PRESENTATION, so the
   * listing's promise — no resume text, no answers, no edits — is asserted here
   * again rather than assumed to still hold.
   */
  it('carries the chosen template, and still no resume text', async () => {
    const store = createInMemoryRunStore();
    const designed = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME-DESIGNED',
      job_text: 'JOB',
    });
    await store.update(designed.run_id, 'user-1', {
      presentation: {
        template_id: 'cobalt',
        edits: [{ kind: 'set', path: 'summary', value: 'EDITED-SUMMARY' }],
        updated_at: new Date().toISOString(),
      },
    });
    const bare = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME-BARE',
      job_text: 'JOB',
    });

    const { app } = appWith([], { runStore: store, owner: 'user-1' });
    const list = await jsonOf<RunSummary[]>(await app.request('/runs'));

    expect(list.find((s) => s.run_id === designed.run_id)?.template_id).toBe(
      'cobalt',
    );
    // Absent, not defaulted: the reader decides what an undesigned resume
    // draws as, and cannot if the wire has already guessed for it.
    expect(
      list.find((s) => s.run_id === bare.run_id)?.template_id,
    ).toBeUndefined();

    const wire = JSON.stringify(list);
    expect(wire).not.toContain('RESUME');
    expect(wire).not.toContain('EDITED-SUMMARY');
  });

  it('rejects an unauthenticated list with 401', async () => {
    const app = createApp(
      buildDeps({
        llm: new FakeLlm([]),
        runStore: createInMemoryRunStore(),
        meter: createTestMetering().meter,
        usageView: async () => ({
          plan: 'free',
          limit: 3,
          used: 0,
          remaining: 3,
          period: '2026-07',
          credits: 0,
          subscription: null,
        }),
        owner: () => {
          throw new UnauthorizedError();
        },
      }),
    );
    const res = await app.request('/runs');
    expect(res.status).toBe(401);
  });
});

/*
 * What the resume preview needs in order to say what a saved resume IS — the
 * posting it was built against, when it last moved, and how much of that
 * posting it now evidences. All three are projections of the stored record: no
 * model call, no migration, and nothing here that is not already on the run.
 */
describe('GET /runs/:id — what a saved resume is', () => {
  const finish = async () => {
    const store = createInMemoryRunStore();
    const grounded = groundedTailored;
    const { app } = appWith([sampleJobSpec, sampleGapReport, grounded], {
      runStore: store,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    // Drain the stream: the run is not finished until it has been read out.
    await (
      await app.request(`/runs/${created.run_id}/answers`, {
        method: 'POST',
        body: JSON.stringify({
          answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
        }),
        headers: { 'content-type': 'application/json' },
      })
    ).text();
    return jsonOf<RunView>(await app.request(`/runs/${created.run_id}`));
  };

  /*
   * The regression this closes: `job` was sent ONLY while an interview was
   * waiting, so the screen showing a finished resume among ten others could
   * never name the job it was for — the one place that fact matters most.
   */
  it('names the posting on a FINISHED run, not only a waiting one', async () => {
    const view = await finish();
    expect(view.status).toBe('done');
    expect(view.job?.title).toBe(sampleJobSpec.title);
    expect(view.job?.company).toBe(sampleJobSpec.company);
  });

  it('says when the run last moved', async () => {
    const view = await finish();
    expect(view.updated_at).toBeTruthy();
    expect(Number.isNaN(Date.parse(view.updated_at as string))).toBe(false);
  });

  it('reports requirement coverage against the audit it already stored', async () => {
    // Two requirements: kubernetes was already strong, terraform was answered
    // and grounded. Both, therefore — and the denominator is the audit's own.
    const view = await finish();
    expect(view.requirements_total).toBe(2);
    expect(view.requirements_evidenced).toBe(2);
  });

  it('leaves coverage absent for a run that produced no resume', async () => {
    // A count describing a resume that does not exist would be a number about
    // nothing. Absent, not zero — zero reads as "covered none of it".
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(createBody),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const view = await jsonOf<RunView>(
      await app.request(`/runs/${created.run_id}`),
    );
    expect(view.result).toBeUndefined();
    expect(view.requirements_total).toBeUndefined();
    expect(view.requirements_evidenced).toBeUndefined();
  });

  it('still carries no resume text or answers', async () => {
    // Three new fields, none of them personal data — the posting, a timestamp
    // and two integers.
    const view = await finish();
    expect(JSON.stringify(view)).not.toContain('RESUME');
    expect(JSON.stringify(view)).not.toContain('Yes, 3 years');
  });
});

/**
 * A finished resume that still has gaps nobody was asked about.
 *
 * The writer reporting a requirement as unevidenced is the product working: it
 * refused to invent experience. Leaving the candidate a list they cannot act on
 * is not — so the run keeps offering the questions whose answers would change
 * the document, and stops offering them once they are answered.
 */
describe('closing the gaps on a finished resume', () => {
  const tailored = (stillMissing: string[]) => ({
    ...sampleTailored,
    still_missing: stillMissing,
  });

  async function finishedRun(
    store: ReturnType<typeof createInMemoryRunStore>,
    over: Partial<Parameters<typeof store.update>[2]> = {},
  ) {
    const run = await store.create({
      owner_id: 'user-1',
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    });
    await store.update(run.run_id, 'user-1', {
      status: 'done',
      job_spec: sampleJobSpec,
      gap_report: sampleGapReport,
      result: tailored(['terraform']),
      ...over,
    });
    return run;
  }

  it('offers the unanswered gap as a question', async () => {
    const runStore = createInMemoryRunStore();
    const run = await finishedRun(runStore);
    const { app } = appWith([], { runStore });

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${run.run_id}`),
    );
    expect(view.questions?.map((q) => q.requirement_id)).toEqual(['terraform']);
  });

  it('stops offering a gap the candidate already answered', async () => {
    /*
     * They told us what they had and the writer judged it insufficient to
     * ground a claim. Asking again invites re-answering until the model
     * relents, which is the one loop this product must not offer — and it is
     * what bounds the work, since every gap can be answered once.
     */
    const runStore = createInMemoryRunStore();
    const run = await finishedRun(runStore, {
      answers: [
        {
          requirement_id: 'terraform',
          question: 'Have you used Terraform?',
          answer: 'A little, on a side project.',
        },
      ],
    });
    const { app } = appWith([], { runStore });

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${run.run_id}`),
    );
    expect(view.questions).toBeUndefined();
  });

  it('offers nothing when the resume evidenced everything', async () => {
    const runStore = createInMemoryRunStore();
    const run = await finishedRun(runStore, { result: tailored([]) });
    const { app } = appWith([], { runStore });

    const view = await jsonOf<RunView>(
      await app.request(`/runs/${run.run_id}`),
    );
    expect(view.questions).toBeUndefined();
  });

  it('keeps the first interview’s answers when a follow-up is submitted', async () => {
    /*
     * The defect this exists to prevent, and it is silent: answers never
     * round-trip through the client — they are PII and no response carries them
     * — so a follow-up can only send the ONE answer it collected. Replacing
     * would drop the original interview and re-run the writer with less than it
     * had the first time, producing a worse resume from an action the candidate
     * took to improve it.
     */
    const runStore = createInMemoryRunStore();
    const run = await finishedRun(runStore, {
      status: 'awaiting_answers',
      answers: [
        {
          requirement_id: 'kubernetes',
          question: 'Where did you run Kubernetes?',
          answer: 'Two production clusters at Acme.',
        },
      ],
    });
    const { app } = appWith([sampleTailored], { runStore });

    const res = await app.request(`/runs/${run.run_id}/answers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        answers: [
          { requirement_id: 'terraform', answer: 'I wrote the modules.' },
        ],
      }),
    });
    await res.text();

    const after = await runStore.get(run.run_id, 'user-1');
    const byId = Object.fromEntries(
      (after?.answers ?? []).map((a) => [a.requirement_id, a.answer]),
    );
    expect(byId['kubernetes']).toBe('Two production clusters at Acme.');
    expect(byId['terraform']).toBe('I wrote the modules.');
  });

  it('replaces an answer to the same requirement rather than duplicating it', async () => {
    const runStore = createInMemoryRunStore();
    const run = await finishedRun(runStore, {
      status: 'awaiting_answers',
      answers: [
        {
          requirement_id: 'terraform',
          question: 'Have you used Terraform?',
          answer: 'First answer.',
        },
      ],
    });
    const { app } = appWith([sampleTailored], { runStore });

    const res = await app.request(`/runs/${run.run_id}/answers`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        answers: [{ requirement_id: 'terraform', answer: 'Second answer.' }],
      }),
    });
    await res.text();

    const after = await runStore.get(run.run_id, 'user-1');
    const terraform = (after?.answers ?? []).filter(
      (a) => a.requirement_id === 'terraform',
    );
    expect(terraform).toHaveLength(1);
    expect(terraform[0]?.answer).toBe('Second answer.');
  });
});

describe('GET /runs/:id/job — the posting a resume was tailored against', () => {
  const JOB_TEXT = [
    'Site Reliability Engineer at Acme.',
    '',
    'Requirements:',
    '- Operate Kubernetes in production',
    '- Manage infrastructure with Terraform',
  ].join('\n');

  const body = {
    resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
    job_text: JOB_TEXT,
  };

  /** A finished run, tailored against `JOB_TEXT`. */
  async function finished(opts: { owner?: string } = {}) {
    const store = createInMemoryRunStore();
    const grounded = groundedTailored;
    const { app } = appWith([sampleJobSpec, sampleGapReport, grounded], {
      runStore: store,
      ...opts,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
      }),
    );
    await (
      await app.request(`/runs/${created.run_id}/answers`, {
        method: 'POST',
        body: JSON.stringify({
          answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
        }),
        headers: { 'content-type': 'application/json' },
      })
    ).text();
    return { app, store, run_id: created.run_id };
  }

  it('returns the posting exactly as it was submitted', async () => {
    /*
     * Verbatim, not summarized. The candidate is checking what they applied
     * against, and a paraphrase of it answers a different question.
     */
    const { app, run_id } = await finished();
    const view = await jsonOf<RunJobView>(
      await app.request(`/runs/${run_id}/job`),
    );
    expect(view.text).toBe(JOB_TEXT);
    expect(view.title).toBe(sampleJobSpec.title);
    expect(view.company).toBe(sampleJobSpec.company);
  });

  it('reports an outcome for each requirement the audit scored', async () => {
    const { app, run_id } = await finished();
    const view = await jsonOf<RunJobView>(
      await app.request(`/runs/${run_id}/job`),
    );
    expect(view.requirements.map((r) => r.requirement_id)).toEqual([
      'kubernetes',
      'terraform',
    ]);
    // kubernetes was already strong; terraform was a gap the answer closed.
    expect(view.requirements.map((r) => r.covered)).toEqual([true, true]);
    expect(view.requirements.map((r) => r.evidence)).toEqual([
      'strong',
      'none',
    ]);
    expect(view.requirements[0].keywords).toEqual(['Kubernetes']);
  });

  it('agrees with the coverage count the resume page prints', async () => {
    /*
     * The property the shared rule exists for: a candidate can see the marks on
     * the posting and the "2 / 2" beside the score at the same time, and two
     * derivations would make both suspect.
     */
    const { app, run_id } = await finished();
    const [run, job] = await Promise.all([
      jsonOf<RunView>(await app.request(`/runs/${run_id}`)),
      jsonOf<RunJobView>(await app.request(`/runs/${run_id}/job`)),
    ]);
    expect(job.requirements).toHaveLength(run.requirements_total as number);
    expect(job.requirements.filter((r) => r.covered)).toHaveLength(
      run.requirements_evidenced as number,
    );
  });

  it('credits only the original resume while the interview is still waiting', async () => {
    /*
     * No writer output yet, so an answered requirement has not been grounded by
     * anything. Crediting it here would be the product taking credit for work
     * it has not done, on the screen where the candidate decides what else to
     * say.
     */
    const { app } = appWith([sampleJobSpec, sampleGapReport]);
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
      }),
    );
    const view = await jsonOf<RunJobView>(
      await app.request(`/runs/${created.run_id}/job`),
    );
    expect(view.text).toBe(JOB_TEXT);
    expect(view.requirements.map((r) => r.covered)).toEqual([true, false]);
  });

  it('does not disclose a run owned by somebody else', async () => {
    const { store, run_id } = await finished();
    const { app: theirs } = appWith([], { runStore: store, owner: 'user-2' });
    const res = await theirs.request(`/runs/${run_id}/job`);
    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain(JOB_TEXT);
  });

  it('has no posting for a document started from a blank page', async () => {
    // No `job_text`, which is what `origin: scratch` is derived from. There is
    // no posting resource here, and an empty one would render as a blank panel.
    const { app } = appWith([]);
    const created = await jsonOf<{ run_id: string }>(
      await app.request('/runs/blank', { method: 'POST' }),
    );
    expect((await app.request(`/runs/${created.run_id}/job`)).status).toBe(404);
  });

  it('carries no resume text and no interview answers', async () => {
    const { app, run_id } = await finished();
    const raw = await (await app.request(`/runs/${run_id}/job`)).text();
    expect(raw).not.toContain('RESUME');
    expect(raw).not.toContain('Yes, 3 years');
  });

  it('calls no model and meters nothing', async () => {
    /*
     * It re-reads what the run already stored. The same property that keeps
     * template switching free keeps this outside the #8 metering gate.
     */
    const store = createInMemoryRunStore();
    const metering = createTestMetering();
    const grounded = groundedTailored;
    const { app, llm } = appWith([sampleJobSpec, sampleGapReport, grounded], {
      runStore: store,
      meter: metering.meter,
    });
    const created = await jsonOf<CreateRunResponse>(
      await app.request('/runs', {
        method: 'POST',
        body: JSON.stringify(body),
        headers: { 'content-type': 'application/json' },
      }),
    );
    await (
      await app.request(`/runs/${created.run_id}/answers`, {
        method: 'POST',
        body: JSON.stringify({ answers: [] }),
        headers: { 'content-type': 'application/json' },
      })
    ).text();

    const callsBefore = llm.calls.length;
    const usedBefore = (await metering.counters.read('user-1')).grant_count;
    expect((await app.request(`/runs/${created.run_id}/job`)).status).toBe(200);
    expect(llm.calls.length).toBe(callsBefore);
    expect((await metering.counters.read('user-1')).grant_count).toBe(
      usedBefore,
    );
  });
});

describe('POST /runs/import — a document from a resume they already have', () => {
  const RESUME_TEXT =
    'Ada Lovelace\nSRE at Acme\nOperated Kubernetes in production';

  const importWith = (app: ReturnType<typeof appWith>['app'], body: unknown) =>
    app.request('/runs/import', {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json' },
    });

  it('creates a populated document from the resume text', async () => {
    /*
     * The whole point: the candidate does not retype what they already have.
     * `sampleTailored.resume_object` is what the fake structurer returns.
     */
    const { app } = appWith([sampleTailored.resume_object]);
    const res = await importWith(app, { resume_text: RESUME_TEXT });
    expect(res.status).toBe(201);
    const { run_id } = await jsonOf<{ run_id: string }>(res);

    const view = await jsonOf<RunView>(await app.request(`/runs/${run_id}`));
    expect(view.status).toBe('done');
    expect(view.result?.resume_object.name).toBe('Ada Lovelace');
    expect(view.result?.resume_object.experience).not.toHaveLength(0);
  });

  it('records what the model call cost, also when it fails', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);
    const recorded = () =>
      info.mock.calls.filter(([tag]) => tag === '[usage]').map(([, u]) => u);

    const { app } = appWith([sampleTailored.resume_object]);
    await importWith(app, { resume_text: RESUME_TEXT });
    expect(recorded()).toEqual([
      expect.objectContaining({
        node: 'profile_structurer',
        outcome: 'ok',
        attempts: 1,
        output_tokens: 7,
      }),
    ]);

    info.mockClear();
    const failing = appWith([{}, {}, {}]);
    const res = await importWith(failing.app, { resume_text: RESUME_TEXT });
    expect(res.status).toBe(502);
    expect(recorded()).toEqual([
      expect.objectContaining({
        node: 'profile_structurer',
        outcome: 'failed',
        attempts: 3,
        output_tokens: 21,
      }),
    ]);
    info.mockRestore();
  });

  it('is a scratch document, not a tailored one', async () => {
    /*
     * No posting was involved, so there is nothing to score against. One
     * absence rather than four — the same shape the blank page already has.
     */
    const { app } = appWith([sampleTailored.resume_object]);
    const { run_id } = await jsonOf<{ run_id: string }>(
      await importWith(app, { resume_text: RESUME_TEXT }),
    );
    const view = await jsonOf<RunView>(await app.request(`/runs/${run_id}`));
    expect(view.origin).toBe('scratch');
    expect(view.job).toBeUndefined();
    expect(view.match_score).toBeUndefined();
    expect(view.requirements_total).toBeUndefined();
  });

  it('claims no changes, because no writer ran', async () => {
    // `changes` is the writer's account of its own work. Transcription is not
    // that work, and saying otherwise takes credit for it.
    const { app } = appWith([sampleTailored.resume_object]);
    const { run_id } = await jsonOf<{ run_id: string }>(
      await importWith(app, { resume_text: RESUME_TEXT }),
    );
    const view = await jsonOf<RunView>(await app.request(`/runs/${run_id}`));
    expect(view.result?.changes).toEqual([]);
    expect(view.result?.still_missing).toEqual([]);
  });

  it('spends exactly one model call, on the extractor tier', async () => {
    const { app, llm } = appWith([sampleTailored.resume_object]);
    await importWith(app, { resume_text: RESUME_TEXT });
    expect(llm.calls).toHaveLength(1);
    expect(llm.calls[0].model).toBe(aiStep('job_analyst').model);
  });

  it('refuses empty text without calling a model', async () => {
    const { app, llm } = appWith([]);
    expect((await importWith(app, { resume_text: '' })).status).toBe(400);
    expect(llm.calls).toHaveLength(0);
  });

  it('consumes one source addition', async () => {
    const metering = createTestMetering();
    const { app } = appWith([sampleTailored.resume_object], {
      meter: metering.meter,
    });
    const before =
      (await metering.counters.read('user-1')).source_additions ?? 0;
    await importWith(app, { resume_text: RESUME_TEXT });
    expect(
      (await metering.counters.read('user-1')).grant_source_additions,
    ).toBe(before + 1);
  });

  it('leaves the tailoring allowance alone', async () => {
    /*
     * The allowances are independent on purpose: a plan advertising a number of
     * tailored resumes has to deliver that number however many documents the
     * candidate imported.
     */
    const metering = createTestMetering();
    const { app } = appWith([sampleTailored.resume_object], {
      meter: metering.meter,
    });
    await importWith(app, { resume_text: RESUME_TEXT });
    expect((await metering.counters.read('user-1')).grant_count).toBe(0);
  });

  it('refuses a spent allowance BEFORE calling a model', async () => {
    /*
     * The #8 gate. The cap is enforced in front of the spend, not reported
     * after it — which is the whole reason a reservation exists.
     */
    const meter = {
      reserve: async () => null,
      release: async () => undefined,
    };
    const { app, llm } = appWith([sampleTailored.resume_object], { meter });
    const res = await importWith(app, { resume_text: RESUME_TEXT });
    // 402 like every spent allowance; 429 is a safety limit, which no plan lifts.
    expect(res.status).toBe(402);
    expect(llm.calls).toHaveLength(0);
    expect(await jsonOf<RunSummary[]>(await app.request('/runs'))).toHaveLength(
      0,
    );
  });

  it('releases the reservation when extraction fails', async () => {
    // A failed import costs the candidate nothing: nothing was produced, so
    // nothing is owed.
    const metering = createTestMetering();
    // No queued response — the fake LLM rejects, which is the failure path.
    const { app } = appWith([], { meter: metering.meter });
    const res = await importWith(app, { resume_text: RESUME_TEXT });
    expect(res.status).toBe(502);
    expect((await metering.counters.read('user-1')).source_additions ?? 0).toBe(
      0,
    );
    expect(await jsonOf<RunSummary[]>(await app.request('/runs'))).toHaveLength(
      0,
    );
  });

  it('does not return another owner’s import', async () => {
    const store = createInMemoryRunStore();
    const { app } = appWith([sampleTailored.resume_object], {
      runStore: store,
    });
    const { run_id } = await jsonOf<{ run_id: string }>(
      await importWith(app, { resume_text: RESUME_TEXT }),
    );
    const { app: theirs } = appWith([], { runStore: store, owner: 'user-2' });
    expect((await theirs.request(`/runs/${run_id}`)).status).toBe(404);
  });
});
