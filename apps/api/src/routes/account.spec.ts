import { describe, expect, it } from 'vitest';
import {
  NewApplicationSchema,
  newApplicationRecord,
  PersonalDataExportSchema,
  type AccountDeletionResponse,
  type PersonalDataExport,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryApplicationStore,
  createInMemoryCareerProfileStore,
  createInMemoryCoverLetterStore,
  createInMemoryDeletionLedger,
  createInMemoryIdentityDirectory,
  createInMemoryPendingMergeStore,
  createInMemoryRunStore,
} from '../dev/memory.js';
import { createInMemoryFileStore } from '../testing/in-memory-file-store.js';
import { createInMemoryProfileStore } from '../testing/in-memory-profile-store.js';
import { FakeLlm, sampleCoverLetter } from '../testing/fake-llm.js';
import { exportObjectKey } from '../export/cache.js';

const now = () => Math.floor(Date.now() / 1000);

function setup() {
  let caller = { uid: 'user-1', auth_time: now() };
  const stores = {
    runStore: createInMemoryRunStore(),
    coverLetterStore: createInMemoryCoverLetterStore(),
    applicationStore: createInMemoryApplicationStore(),
    careerProfileStore: createInMemoryCareerProfileStore(),
    pendingMergeStore: createInMemoryPendingMergeStore(),
    profileStore: createInMemoryProfileStore(),
    fileStore: createInMemoryFileStore(),
    identityDirectory: createInMemoryIdentityDirectory(),
    deletionLedger: createInMemoryDeletionLedger(),
  };
  const deps = buildDeps({
    ...stores,
    llm: new FakeLlm([]),
    owner: () => caller.uid,
    identity: () => ({ ...caller, email: `${caller.uid}@example.com` }),
  });
  const app = createApp(deps);
  return {
    app,
    deps,
    ...stores,
    as: (uid: string, signedInSecondsAgo = 0) => {
      caller = { uid, auth_time: now() - signedInSecondsAgo };
    },
  };
}

/** An account with something in every store a person can fill. */
async function populate(t: ReturnType<typeof setup>, uid: string) {
  const run = await t.runStore.create({
    owner_id: uid,
    resume_text: `RESUME OF ${uid}`,
    job_text: 'JOB',
  });
  await t.runStore.update(run.run_id, uid, {
    status: 'done',
    answers: [
      { requirement_id: 'r1', question: 'Q?', answer: `ANSWER ${uid}` },
    ],
  });
  const letter = await t.coverLetterStore.save({
    owner_id: uid,
    run_id: run.run_id,
    letter: sampleCoverLetter,
  });
  await t.profileStore.upsert({
    uid,
    email: `${uid}@example.com`,
    created_at: '2026-01-01T00:00:00Z',
  });
  await t.fileStore.put(
    exportObjectKey(uid, run.run_id, 'h1'),
    new Uint8Array([1]),
  );
  await t.fileStore.put(
    exportObjectKey(uid, letter.id, 'h2'),
    new Uint8Array([2]),
  );
  await t.fileStore.put(`resumes/${uid}/legacy`, new Uint8Array([3]));
  const application = newApplicationRecord(
    NewApplicationSchema.parse({ title: 'Analyst', company: `Acme ${uid}` }),
    { id: `app-${uid}`, owner_id: uid },
    new Date(),
  );
  await t.applicationStore.create(application, [
    {
      id: `note-${uid}`,
      owner_id: uid,
      application_id: application.id,
      at: application.created_at,
      kind: 'note',
      text: `NOTE OF ${uid}`,
    },
  ]);
  await t.deps.meter.reserve(uid);
  return { run, letter };
}

describe('DELETE /me', () => {
  it('refuses a sign-in older than five minutes and touches nothing', async () => {
    const t = setup();
    await populate(t, 'user-1');
    t.as('user-1', 10 * 60);

    const res = await t.app.request('/me', { method: 'DELETE' });

    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ error: 'reauthentication_required' });
    expect(await t.runStore.listByOwner('user-1')).toHaveLength(1);
    expect(t.identityDirectory.suspended.size).toBe(0);
  });

  it('erases every store and removes the identity, leaving other accounts alone', async () => {
    const t = setup();
    await populate(t, 'user-1');
    await populate(t, 'user-2');

    const res = await t.app.request('/me', { method: 'DELETE' });

    expect(res.status).toBe(200);
    expect((await res.json()) as AccountDeletionResponse).toEqual({
      status: 'erased',
    });
    expect(await t.runStore.listByOwner('user-1')).toEqual([]);
    expect(await t.coverLetterStore.listByOwner('user-1')).toEqual([]);
    expect(await t.applicationStore.get('user-1', 'app-user-1')).toBeNull();
    expect(
      await t.applicationStore.getActivity(
        'user-1',
        'app-user-1',
        'note-user-1',
      ),
    ).toBeNull();
    expect(await t.profileStore.get('user-1')).toBeNull();
    expect(t.fileStore.keys().filter((k) => k.includes('user-1'))).toEqual([]);
    expect(t.identityDirectory.removed.has('user-1')).toBe(true);
    expect((await t.deps.usageView('user-1')).used).toBe(0);

    expect(await t.runStore.listByOwner('user-2')).toHaveLength(1);
    expect(await t.applicationStore.get('user-2', 'app-user-2')).not.toBeNull();
    expect(t.fileStore.keys().filter((k) => k.includes('user-2'))).toHaveLength(
      3,
    );
  });
});

describe('GET /me/export', () => {
  it('returns the documents in full, as an uncached attachment', async () => {
    const t = setup();
    await populate(t, 'user-1');

    const res = await t.app.request('/me/export');

    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-disposition')).toMatch(
      /^attachment; filename="resumegraph-data-\d{4}-\d{2}-\d{2}\.json"$/,
    );
    const body = PersonalDataExportSchema.parse(await res.json());
    expect(body.account?.email).toBe('user-1@example.com');
    expect(body.runs[0]?.resume_text).toBe('RESUME OF user-1');
    expect(JSON.stringify(body.runs[0])).toContain('ANSWER user-1');
    expect(body.cover_letters).toHaveLength(1);
    expect(body.usage.grant_count).toBe(1);
    expect(body.retention.map((r) => r.store)).toContain('runs');
  });

  it('contains nothing of another account', async () => {
    const t = setup();
    await populate(t, 'user-1');
    await populate(t, 'user-2');

    const body = (await (
      await t.app.request('/me/export')
    ).json()) as PersonalDataExport;

    expect(JSON.stringify(body)).not.toContain('user-2');
  });

  it('is rate limited', async () => {
    const t = setup();
    for (let i = 0; i < 5; i++) {
      expect((await t.app.request('/me/export')).status).toBe(200);
    }
    const refused = await t.app.request('/me/export');
    expect(refused.status).toBe(429);
    expect(refused.headers.get('retry-after')).toBeTruthy();
  });
});

describe('deleting a document deletes what was rendered from it', () => {
  it('removes the PDFs of the run and of its letters', async () => {
    const t = setup();
    const { run } = await populate(t, 'user-1');

    const res = await t.app.request(`/runs/${run.run_id}`, {
      method: 'DELETE',
    });

    expect(res.status).toBe(204);
    expect(t.fileStore.keys().filter((k) => k.startsWith('exports/'))).toEqual(
      [],
    );
  });

  it('removes a letter’s PDFs and keeps its run’s', async () => {
    const t = setup();
    const { run, letter } = await populate(t, 'user-1');

    const res = await t.app.request(`/cover-letters/${letter.id}`, {
      method: 'DELETE',
    });

    expect(res.status).toBe(204);
    expect(t.fileStore.keys().filter((k) => k.startsWith('exports/'))).toEqual([
      exportObjectKey('user-1', run.run_id, 'h1'),
    ]);
  });
});
