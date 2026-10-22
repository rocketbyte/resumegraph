import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryCareerProfileStore } from '../testing/in-memory-career-profile-store.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { FakeLlm, sampleTailored } from '../testing/fake-llm.js';
import {
  asResumeObject,
  planSourceAdditions,
  sourcesFor,
  type CareerProfile,
  type CareerProfileStore,
  type MergeProposal,
  type ResumeObject,
  type RunStore,
  type UsageView,
} from '@resumegraph/core';

/**
 * `POST /career-profile/sources` and the merge routes (`profile-ingestion`, #41).
 *
 * The properties worth defending are the two the change exists for: it costs as
 * little as the task actually requires, and it cannot put a sentence into the
 * candidate's career record that no source contains.
 */

const routing = {
  writerModel: 'writer-x',
  analystModel: 'analyst-x',
  extractorModel: 'extractor-x',
};

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

const role = (over = {}) => ({
  company: 'Acme Inc.',
  title: 'SRE',
  start: '2020-01',
  end: '2023-06',
  bullets: ['Cut p99 latency 40%'],
  tech: [],
  ...over,
});

function resume(over: Partial<ResumeObject> = {}): ResumeObject {
  return {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    custom_sections: [],
    section_headings: {},
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
    summary: 'Operated resilient infrastructure.',
    skills: [],
    experience: [role()],
    education: [],
    certifications: [],
    ...over,
  };
}

async function seeded(
  store: CareerProfileStore,
  owner: string,
  r: ResumeObject = resume(),
): Promise<CareerProfile> {
  const result = await store.put(
    { owner_id: owner, resume: r, sources: [], provenance: [], evidence: [] },
    0,
  );
  if (!result.ok) throw new Error('seed failed');
  return result.profile;
}

interface Opts {
  llm?: FakeLlm;
  careerProfileStore?: CareerProfileStore;
  runStore?: RunStore;
  owner?: string;
}

function appWith(opts: Opts = {}) {
  const llm = opts.llm ?? new FakeLlm([]);
  const careerProfileStore =
    opts.careerProfileStore ?? createInMemoryCareerProfileStore();
  const runStore = opts.runStore ?? createInMemoryRunStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      routing,
      careerProfileStore,
      runStore,
      meter: metering.meter,
      usageView: async (uid: string): Promise<UsageView> =>
        metering.usageView(uid),
      owner: async () => opts.owner ?? 'owner-1',
    }),
  );
  return { app, careerProfileStore, runStore, llm, metering };
}

const addSource = (body: unknown) =>
  new Request('http://x/career-profile/sources', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('what a source addition costs', () => {
  it('structures a document, then asks nothing when the rules settle the merge', async () => {
    // An identical re-upload: the deterministic matcher decides all of it, so
    // the merger is never reached. One call, not two — the cheapest call is the
    // one not made.
    const stored = resume();
    const llm = new FakeLlm([stored]);
    const { app, careerProfileStore } = appWith({ llm });
    await seeded(careerProfileStore, 'owner-1', stored);

    const res = await app.request(
      addSource({ resume_text: 'Ada, SRE at Acme' }),
    );
    expect(res.status).toBe(200);
    expect(llm.calls).toHaveLength(1);
    expect(llm.calls[0].model).toBe('extractor-x');
  });

  it('asks the merger only when the rules cannot settle it', async () => {
    const stored = resume({ experience: [role({ title: 'SRE' })] });
    const incoming = resume({
      experience: [role({ title: 'Senior Site Reliability Engineer' })],
    });
    const llm = new FakeLlm([
      incoming,
      { entries: [{ incoming: 'experience.0' }], bullets: [] },
    ]);
    const { app, careerProfileStore } = appWith({ llm });
    await seeded(careerProfileStore, 'owner-1', stored);

    const res = await app.request(
      addSource({ resume_text: 'Ada, Senior SRE' }),
    );
    expect(res.status).toBe(200);
    expect(llm.calls.map((c) => c.model)).toEqual(['extractor-x', 'analyst-x']);
  });

  it('refuses the merge and refunds the allowance when the model invents an id', async () => {
    // The guarantee, at the route: a plan naming an identifier it was not given
    // does not reach the record, and the candidate is not charged for it.
    const stored = resume({ experience: [role({ title: 'SRE' })] });
    const incoming = resume({
      experience: [role({ title: 'Senior Site Reliability Engineer' })],
    });
    const llm = new FakeLlm([
      incoming,
      {
        entries: [{ incoming: 'experience.0', same_as: 'experience.9' }],
        bullets: [],
      },
    ]);
    const { app, careerProfileStore, metering } = appWith({ llm });
    const before = await seeded(careerProfileStore, 'owner-1', stored);

    const res = await app.request(addSource({ resume_text: 'anything' }));
    expect(res.status).toBe(500);
    expect((await careerProfileStore.get('owner-1'))?.version).toBe(
      before.version,
    );
    expect((await metering.usageView('owner-1')).source_additions_used).toBe(0);
  });

  it('spends NO model call at all when the source is a finished run', async () => {
    // The run already holds a structured resume, so there is nothing to
    // structure — and if the rules settle the merge, nothing to ask either.
    const { app, careerProfileStore, runStore, llm } = appWith();
    const tailored = sampleTailored;
    await seeded(
      careerProfileStore,
      'owner-1',
      asResumeObject(tailored.resume_object),
    );
    const run = await runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: tailored,
    });

    const res = await app.request(addSource({ run_id: run.run_id }));
    expect(res.status).toBe(200);
    expect(llm.calls).toHaveLength(0);
  });

  it('refuses another owner’s run without consuming an allowance', async () => {
    const { app, careerProfileStore, metering } = appWith({ owner: 'owner-1' });
    await seeded(careerProfileStore, 'owner-1');

    const res = await app.request(addSource({ run_id: 'somebody-elses-run' }));
    expect(res.status).toBe(404);
    expect((await metering.usageView('owner-1')).source_additions_used).toBe(0);
  });

  it('draws on the career-record allowance, never the tailoring one', async () => {
    const { app, careerProfileStore, runStore, metering } = appWith();
    const tailored = sampleTailored;
    await seeded(
      careerProfileStore,
      'owner-1',
      asResumeObject(tailored.resume_object),
    );
    const run = await runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: tailored,
    });

    await app.request(addSource({ run_id: run.run_id }));

    const view = await metering.usageView('owner-1');
    expect(view.source_additions_used).toBe(1);
    // The advertised number of tailored resumes is delivered regardless.
    expect(view.used).toBe(0);
  });

  it('refuses before any model call when the allowance is spent', async () => {
    const { app, careerProfileStore, metering, llm } = appWith();
    await seeded(careerProfileStore, 'owner-1');
    for (let i = 0; i < planSourceAdditions('free'); i++) {
      await metering.meter.reserve('owner-1', 'source_addition');
    }

    const res = await app.request(addSource({ resume_text: 'anything' }));
    expect(res.status).toBe(402);
    expect(await jsonOf<{ allowance: string }>(res)).toMatchObject({
      allowance: 'source_additions',
    });
    expect(llm.calls).toHaveLength(0);
  });
});

describe('proposing a merge', () => {
  it('changes nothing until it is applied', async () => {
    const { app, careerProfileStore, runStore } = appWith();
    const tailored = sampleTailored;
    const before = await seeded(
      careerProfileStore,
      'owner-1',
      asResumeObject(tailored.resume_object),
    );
    const run = await runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: tailored,
    });

    await app.request(addSource({ run_id: run.run_id }));

    const after = await careerProfileStore.get('owner-1');
    expect(after?.version).toBe(before.version);
    expect(after?.sources).toEqual([]);
  });

  it('returns counts and conflicts, and not the resumes being merged', async () => {
    // The proposal holds two full resumes. What crosses the wire is the summary
    // and the values in dispute — nothing else.
    const { app, careerProfileStore, runStore } = appWith();
    const tailored = sampleTailored;
    await seeded(
      careerProfileStore,
      'owner-1',
      asResumeObject(tailored.resume_object),
    );
    const run = await runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: tailored,
    });

    const res = await app.request(addSource({ run_id: run.run_id }));
    const body = await jsonOf<MergeProposal>(res);
    expect(body.merge_id).toBeTruthy();
    expect(body.summary).toMatchObject({ matched_entries: expect.any(Number) });
    expect(JSON.stringify(body)).not.toContain(tailored.resume_object.summary);
  });

  /*
   * No record used to be a 409, which made the record's only possible beginning
   * a hand-typed name. There is nothing to merge against when nothing exists,
   * so the first source becomes the record.
   */
  it('makes the first source the record itself, with no merge to review', async () => {
    // The structurer transcribes the document; nothing else is called.
    const structured = resume({ experience: [role({ company: 'Acme' })] });
    const { app, careerProfileStore, llm } = appWith({
      llm: new FakeLlm([structured]),
    });
    const res = await app.request(addSource({ resume_text: 'anything' }));

    expect(res.status).toBe(201);
    const created = (await res.json()) as CareerProfile;
    expect(created.version).toBe(1);
    expect(created.resume.experience.length).toBeGreaterThan(0);
    // A record, not a proposal: nothing is pending review.
    expect(created).not.toHaveProperty('merge_id');
    expect(await careerProfileStore.get('owner-1')).not.toBeNull();
    // One structuring call for a document, and NO merger call — there is
    // nothing to match it against.
    expect(llm.calls).toHaveLength(1);
  });

  it('records the source it was built from, and what that source supports', async () => {
    const structured = resume({ experience: [role({ company: 'Acme' })] });
    const { app } = appWith({ llm: new FakeLlm([structured]) });
    const res = await app.request(addSource({ resume_text: 'anything' }));
    const created = (await res.json()) as CareerProfile;

    expect(created.sources).toHaveLength(1);
    expect(created.sources[0].kind).toBe('upload');
    // Every experience entry traces to the document it came from.
    const sourceId = created.sources[0].id;
    for (let i = 0; i < created.resume.experience.length; i++) {
      expect(sourcesFor(created, `experience.${i}`)).toEqual([sourceId]);
    }
  });

  it('builds the record from a finished run without a single model call', async () => {
    const ctx = appWith();
    const run = await ctx.runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await ctx.runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: sampleTailored,
    });

    const res = await ctx.app.request(addSource({ run_id: run.run_id }));

    expect(res.status).toBe(201);
    const created = (await res.json()) as CareerProfile;
    expect(created.resume.experience[0].company).toBe(
      sampleTailored.resume_object.experience[0].company,
    );
    // A finished run is already structured, so seeding from one is free.
    expect(ctx.llm.calls).toEqual([]);
    expect(created.sources[0].kind).toBe('run');
  });
});

describe('applying a merge', () => {
  async function propose() {
    const ctx = appWith();
    const tailored = sampleTailored;
    // A record with a different employer, so the incoming run is a NEW role and
    // the rules settle it with no model call.
    await seeded(
      ctx.careerProfileStore,
      'owner-1',
      resume({ experience: [role({ company: 'Globex' })] }),
    );
    const run = await ctx.runStore.create({
      owner_id: 'owner-1',
      resume_text: 'x',
      job_text: 'y',
    });
    await ctx.runStore.update(run.run_id, 'owner-1', {
      status: 'done',
      result: tailored,
    });
    const proposal = await jsonOf<MergeProposal>(
      await ctx.app.request(addSource({ run_id: run.run_id })),
    );
    return { ...ctx, proposal, tailored };
  }

  it('writes the record, records the source, and clears the proposal', async () => {
    const { app, careerProfileStore, proposal } = await propose();

    const res = await app.request(
      new Request(`http://x/career-profile/merges/${proposal.merge_id}/apply`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ resolutions: [] }),
      }),
    );
    expect(res.status).toBe(200);

    const after = await careerProfileStore.get('owner-1');
    expect(after?.version).toBe(2);
    expect(after?.sources).toHaveLength(1);
    expect(after?.sources[0].kind).toBe('run');
    // Provenance now names the source for what it contributed.
    expect(after?.provenance.length).toBeGreaterThan(0);

    // The proposal is gone.
    expect(
      (await app.request(`http://x/career-profile/merges/${proposal.merge_id}`))
        .status,
    ).toBe(404);
  });

  it('adds nothing to the record that was not in a source', async () => {
    const { app, careerProfileStore, proposal, tailored } = await propose();
    const before = await careerProfileStore.get('owner-1');

    await app.request(
      new Request(`http://x/career-profile/merges/${proposal.merge_id}/apply`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ resolutions: [] }),
      }),
    );
    const after = await careerProfileStore.get('owner-1');

    const strings = (v: unknown): string[] =>
      typeof v === 'string'
        ? [v]
        : Array.isArray(v)
          ? v.flatMap(strings)
          : v && typeof v === 'object'
            ? Object.values(v).flatMap(strings)
            : [];
    const allowed = new Set([
      ...strings(before?.resume),
      ...strings(asResumeObject(tailored.resume_object)),
    ]);
    for (const s of strings(after?.resume)) expect(allowed.has(s)).toBe(true);
  });

  it('refuses a merge proposed before the record moved on', async () => {
    // The plan addresses entries positionally within the snapshot it was
    // computed against; applying it to a record whose entries have since moved
    // would silently re-target every decision in it.
    const { app, careerProfileStore, proposal } = await propose();
    const current = await careerProfileStore.get('owner-1');
    await careerProfileStore.put(
      {
        owner_id: 'owner-1',
        resume: { ...(current as CareerProfile).resume, summary: 'Edited.' },
        sources: [],
        provenance: [],
        evidence: [],
      },
      (current as CareerProfile).version,
    );

    const res = await app.request(
      new Request(`http://x/career-profile/merges/${proposal.merge_id}/apply`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ resolutions: [] }),
      }),
    );
    expect(res.status).toBe(409);
    expect((await careerProfileStore.get('owner-1'))?.resume.summary).toBe(
      'Edited.',
    );
  });

  it('discards a proposal on request', async () => {
    const { app, careerProfileStore, proposal } = await propose();
    const res = await app.request(
      new Request(`http://x/career-profile/merges/${proposal.merge_id}`, {
        method: 'DELETE',
      }),
    );
    expect(res.status).toBe(204);
    expect((await careerProfileStore.get('owner-1'))?.version).toBe(1);
  });

  it('answers another owner’s proposal as though it does not exist', async () => {
    const { proposal, careerProfileStore } = await propose();
    const theirs = appWith({ careerProfileStore, owner: 'owner-2' });
    expect(
      (
        await theirs.app.request(
          `http://x/career-profile/merges/${proposal.merge_id}`,
        )
      ).status,
    ).toBe(404);
  });
});
