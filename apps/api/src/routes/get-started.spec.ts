import { describe, expect, it } from 'vitest';
import type {
  ApplicationStore,
  AssessmentResultStore,
  CareerProfileStore,
  GetStartedView,
  RunStore,
  UserProfile,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { FakeLlm } from '../testing/fake-llm.js';
import { createInMemoryProfileStore } from '../testing/in-memory-profile-store.js';

/** What the owner has: the records that prove each step, nothing else. */
interface Records {
  career?: boolean;
  resumes?: number;
  applications?: { open: number; archived: number };
  assessments?: number;
}

/*
 * The four stores the checklist reads, faked at the boundary: each answers
 * only the one read the route makes, and counts it.
 */
function setup(records: Records = {}) {
  const reads = { count: 0 };
  const item = <T>(n: number) => Array.from({ length: n }, () => ({}) as T);
  const careerProfileStore = {
    get: async () => {
      reads.count++;
      return records.career ? ({} as never) : null;
    },
  } as unknown as CareerProfileStore;
  const runStore = {
    listPageByOwner: async (_: string, page: { limit: number }) => {
      reads.count++;
      return { items: item(Math.min(records.resumes ?? 0, page.limit)) };
    },
  } as unknown as RunStore;
  const applicationStore = {
    list: async (_: string, q: { archived: boolean; limit: number }) => {
      reads.count++;
      const apps = records.applications ?? { open: 0, archived: 0 };
      const n = q.archived ? apps.archived : apps.open;
      return { items: item(Math.min(n, q.limit)) };
    },
  } as unknown as ApplicationStore;
  const assessmentResultStore = {
    listByOwner: async () => {
      reads.count++;
      return item(records.assessments ?? 0);
    },
  } as unknown as AssessmentResultStore;
  const profileStore = createInMemoryProfileStore();

  const deps = buildDeps({
    llm: new FakeLlm([]),
    owner: () => 'user-1',
    identity: () => ({
      uid: 'user-1',
      auth_time: Math.floor(Date.now() / 1000),
      email: 'user-1@example.com',
    }),
    profileStore,
    careerProfileStore,
    runStore,
    applicationStore,
    assessmentResultStore,
  });
  const app = createApp(deps);
  const view = async (): Promise<GetStartedView> =>
    (await app.request('/me/get-started')).json();
  const close = () => app.request('/me/get-started/close', { method: 'POST' });
  return { app, view, close, reads, profileStore };
}

const doneIds = (view: GetStartedView) =>
  view.closed ? [] : view.steps.filter((s) => s.done).map((s) => s.id);

describe('GET /me/get-started', () => {
  it('lists the four steps in order, none done, for a new account', async () => {
    const t = setup();
    const view = await t.view();
    expect(view).toEqual({
      closed: false,
      steps: [
        { id: 'profile', done: false },
        { id: 'resume', done: false },
        { id: 'application', done: false },
        { id: 'assessment', done: false },
      ],
    });
  });

  it('ticks a step from its record, an archived application included', async () => {
    const t = setup({
      resumes: 1,
      applications: { open: 0, archived: 1 },
    });
    expect(doneIds(await t.view())).toEqual(['resume', 'application']);
  });

  it('closes for good once every step is done, then reads only the profile', async () => {
    const t = setup({
      career: true,
      resumes: 2,
      applications: { open: 1, archived: 0 },
      assessments: 1,
    });
    // The finishing read says so once; every later read is plainly closed.
    expect(await t.view()).toEqual({ closed: true, completed: true });
    const profile = (await t.profileStore.get('user-1')) as UserProfile;
    expect(profile.get_started_closed_at).toBeTruthy();

    const before = t.reads.count;
    expect(await t.view()).toEqual({ closed: true });
    expect(t.reads.count).toBe(before);
  });
});

describe('POST /me/get-started/close', () => {
  it('closes an open checklist and keeps the first time when repeated', async () => {
    const t = setup({ resumes: 1 });
    const first = (await (await t.close()).json()) as UserProfile;
    expect(first.get_started_closed_at).toBeTruthy();
    expect(await t.view()).toEqual({ closed: true });

    const again = (await (await t.close()).json()) as UserProfile;
    expect(again.get_started_closed_at).toBe(first.get_started_closed_at);
  });

  it('is the only way to set it: PATCH /me refuses the field', async () => {
    const t = setup();
    const res = await t.app.request('/me', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ get_started_closed_at: '2026-01-01T00:00:00Z' }),
    });
    expect(res.status).toBe(400);
    expect(await t.profileStore.get('user-1')).toBeNull();
  });
});
