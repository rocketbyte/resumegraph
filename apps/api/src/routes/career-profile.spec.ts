import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryCareerProfileStore } from '../testing/in-memory-career-profile-store.js';
import { createTestMetering } from '../testing/in-memory-meter.js';
import { FakeLlm } from '../testing/fake-llm.js';
import type {
  CareerProfile,
  CareerProfileStore,
  ResumeObject,
  UsageView,
} from '@resumegraph/core';

/**
 * `GET`/`PUT`/`DELETE /career-profile` — the candidate's accumulated career
 * record (`career-profile-core`, #39).
 *
 * Three properties are worth defending here, and they are the three that would
 * be expensive to discover in production: the record is owner-scoped and says
 * nothing about whose it might be; a stale write is refused rather than applied;
 * and none of this costs a token or a quota unit.
 */

const routing = {
  writerModel: 'writer-x',
  analystModel: 'analyst-x',
  extractorModel: 'extractor-x',
};

const RESUME: ResumeObject = {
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
  experience: [],
  education: [],
  certifications: [],
};

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

function appWith(opts: { store?: CareerProfileStore; owner?: string } = {}) {
  const llm = new FakeLlm([]);
  const careerProfileStore = opts.store ?? createInMemoryCareerProfileStore();
  const metering = createTestMetering();
  const app = createApp(
    buildDeps({
      llm,
      routing,
      careerProfileStore,
      meter: metering.meter,
      usageView: async (uid: string): Promise<UsageView> =>
        metering.usageView(uid),
      owner: async () => opts.owner ?? 'owner-1',
    }),
  );
  return { app, careerProfileStore, llm, metering };
}

const put = (body: unknown) =>
  new Request('http://x/career-profile', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });

describe('GET /career-profile', () => {
  it('reports no record rather than an empty one', async () => {
    // The difference is the whole first-run experience: a surface has to tell
    // "never built one" from "built one and it says nothing", and an empty
    // record would render as a blank resume — indistinguishable from data loss.
    const { app } = appWith();
    const res = await app.request('http://x/career-profile');
    expect(res.status).toBe(404);
  });

  it('returns the owner’s record', async () => {
    const { app } = appWith();
    await app.request(put({ base_version: 0, resume: RESUME }));

    const res = await app.request('http://x/career-profile');
    expect(res.status).toBe(200);
    const body = await jsonOf<CareerProfile>(res);
    expect(body.owner_id).toBe('owner-1');
    expect(body.resume.name).toBe('Ada Lovelace');
    expect(body.version).toBe(1);
  });

  it('answers another owner exactly as it answers an absent record', async () => {
    const store = createInMemoryCareerProfileStore();
    const mine = appWith({ store, owner: 'owner-1' });
    await mine.app.request(put({ base_version: 0, resume: RESUME }));

    const theirs = appWith({ store, owner: 'owner-2' });
    const res = await theirs.app.request('http://x/career-profile');
    expect(res.status).toBe(404);
    expect(await res.text()).toBe(
      await (await appWith().app.request('http://x/career-profile')).text(),
    );
  });
});

describe('PUT /career-profile', () => {
  it('creates the record and advances the version on every write', async () => {
    const { app } = appWith();
    const first = await jsonOf<CareerProfile>(
      await app.request(put({ base_version: 0, resume: RESUME })),
    );
    expect(first.version).toBe(1);

    const second = await jsonOf<CareerProfile>(
      await app.request(
        put({
          base_version: 1,
          resume: { ...RESUME, summary: 'Rewritten.' },
        }),
      ),
    );
    expect(second.version).toBe(2);
    expect(second.resume.summary).toBe('Rewritten.');
    expect(second.created_at).toBe(first.created_at);
  });

  it('refuses a stale write and leaves the stored record untouched', async () => {
    const { app } = appWith();
    await app.request(put({ base_version: 0, resume: RESUME }));
    await app.request(
      put({ base_version: 1, resume: { ...RESUME, summary: 'Second.' } }),
    );

    // A third writer still holding version 1 — the ingestion-vs-editing race the
    // version field exists for.
    const res = await app.request(
      put({ base_version: 1, resume: { ...RESUME, summary: 'Stale.' } }),
    );
    expect(res.status).toBe(409);
    expect(await jsonOf<{ current_version: number }>(res)).toEqual({
      error: 'conflict',
      current_version: 2,
    });

    const stored = await jsonOf<CareerProfile>(
      await app.request('http://x/career-profile'),
    );
    expect(stored.resume.summary).toBe('Second.');
  });

  it('does not ship resume text back in a conflict response', async () => {
    const { app } = appWith();
    await app.request(put({ base_version: 0, resume: RESUME }));
    const res = await app.request(put({ base_version: 0, resume: RESUME }));
    expect(await res.text()).not.toContain('Operated resilient infrastructure');
  });

  it('refuses a body that is not a valid record', async () => {
    const { app } = appWith();
    const res = await app.request(
      put({ base_version: 0, resume: { name: '' } }),
    );
    expect(res.status).toBe(400);
  });

  it('takes the owner from the session, never from the body', async () => {
    const { app } = appWith({ owner: 'owner-1' });
    const body = await jsonOf<CareerProfile>(
      await app.request(
        put({ base_version: 0, resume: RESUME, owner_id: 'somebody-else' }),
      ),
    );
    expect(body.owner_id).toBe('owner-1');
  });

  it('takes the version from the store, never from the body', async () => {
    const { app } = appWith();
    const body = await jsonOf<CareerProfile>(
      await app.request(put({ base_version: 0, resume: RESUME, version: 99 })),
    );
    expect(body.version).toBe(1);
  });
});

describe('DELETE /career-profile', () => {
  it('removes the record so the owner can drop it without dropping the account', async () => {
    const { app } = appWith();
    await app.request(put({ base_version: 0, resume: RESUME }));

    const res = await app.request(
      new Request('http://x/career-profile', { method: 'DELETE' }),
    );
    expect(res.status).toBe(204);
    expect((await app.request('http://x/career-profile')).status).toBe(404);
  });

  it('discloses nothing about whether there was a record to delete', async () => {
    const { app } = appWith();
    const res = await app.request(
      new Request('http://x/career-profile', { method: 'DELETE' }),
    );
    expect(res.status).toBe(204);
  });

  it('leaves another owner’s record alone', async () => {
    const store = createInMemoryCareerProfileStore();
    await appWith({ store, owner: 'owner-1' }).app.request(
      put({ base_version: 0, resume: RESUME }),
    );

    await appWith({ store, owner: 'owner-2' }).app.request(
      new Request('http://x/career-profile', { method: 'DELETE' }),
    );

    expect(await store.get('owner-1')).not.toBeNull();
  });
});

describe('the cost of the career profile', () => {
  it('spends no token and reserves no quota across the whole surface', async () => {
    // The record is written by hand in this change. Building one from a document
    // is #41, which is where a model call and its allowance belong — so a model
    // call reaching this route is a defect, not a feature that arrived early.
    const { app, llm, metering } = appWith();
    await app.request('http://x/career-profile');
    await app.request(put({ base_version: 0, resume: RESUME }));
    await app.request(
      new Request('http://x/career-profile', { method: 'DELETE' }),
    );

    expect(llm.calls).toHaveLength(0);
    expect(await metering.usageView('owner-1')).toMatchObject({ used: 0 });
  });
});
