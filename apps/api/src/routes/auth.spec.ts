import {
  MAX_NAME_LENGTH,
  UnauthorizedError,
  type UserProfile,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryRunStore } from '../testing/in-memory-run-store.js';
import { createInMemoryProfileStore } from '../testing/in-memory-profile-store.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
} from '../testing/fake-llm.js';
import type { OwnerResolver } from '../auth.js';
import type { ProfileStore } from '@resumegraph/core';

function app(
  owner: OwnerResolver,
  profileStore: ProfileStore = createInMemoryProfileStore(),
) {
  return createApp(
    buildDeps({
      llm: new FakeLlm([sampleJobSpec, sampleGapReport]),
      runStore: createInMemoryRunStore(),
      profileStore,
      routing: { writerModel: 'w', analystModel: 'a', extractorModel: 'e' },
      owner,
    }),
  );
}

const jsonOf = async <T>(res: Response): Promise<T> => (await res.json()) as T;

const reject: OwnerResolver = () => {
  throw new UnauthorizedError();
};

describe('authentication', () => {
  it('rejects run endpoints without a valid token (401), no LLM call', async () => {
    const res = await app(reject).request('/runs', {
      method: 'POST',
      body: JSON.stringify({ resume_text: 'r', job_text: 'j' }),
      headers: { 'content-type': 'application/json' },
    });
    expect(res.status).toBe(401);
  });

  it('rejects /me without a valid token', async () => {
    const res = await app(reject).request('/me');
    expect(res.status).toBe(401);
  });
});

describe('GET /me', () => {
  it('creates the profile on first call and preserves created_at on the second', async () => {
    const store = createInMemoryProfileStore();
    const a = app(() => 'user-9', store);

    const first = await jsonOf<UserProfile>(await a.request('/me'));
    expect(first.uid).toBe('user-9');

    const second = await jsonOf<UserProfile>(await a.request('/me'));
    expect(second.created_at).toBe(first.created_at);
  });

  it('stores the email from the verified identity, and backfills it later', async () => {
    const store = createInMemoryProfileStore();
    const withIdentity = (email?: string) =>
      createApp(
        buildDeps({
          llm: new FakeLlm([]),
          runStore: createInMemoryRunStore(),
          profileStore: store,
          routing: { writerModel: 'w', analystModel: 'a', extractorModel: 'e' },
          identity: () => ({ uid: 'user-7', email }),
        }),
      );

    // Created before the email was captured — the account UI has nothing to show.
    const first = await jsonOf<UserProfile>(
      await withIdentity().request('/me'),
    );
    expect(first.email).toBeUndefined();

    const second = await jsonOf<UserProfile>(
      await withIdentity('ada@example.com').request('/me'),
    );
    expect(second.email).toBe('ada@example.com');
    expect(second.created_at).toBe(first.created_at);
  });

  it('is owner-scoped', async () => {
    const store = createInMemoryProfileStore();
    await app(() => 'user-A', store).request('/me');
    const bProfile = await jsonOf<UserProfile>(
      await app(() => 'user-B', store).request('/me'),
    );
    expect(bProfile.uid).toBe('user-B');
  });
});

describe('PATCH /me', () => {
  const patch = async (
    a: ReturnType<typeof app>,
    body: unknown,
  ): Promise<Response> =>
    a.request('/me', {
      method: 'PATCH',
      body: JSON.stringify(body),
      headers: { 'content-type': 'application/json' },
    });

  it('saves the display names and returns the updated profile', async () => {
    const store = createInMemoryProfileStore();
    const a = app(() => 'user-1', store);
    const created = await jsonOf<UserProfile>(await a.request('/me'));

    const updated = await jsonOf<UserProfile>(
      await patch(a, { first_name: 'Ada', last_name: 'Lovelace' }),
    );
    expect(updated.first_name).toBe('Ada');
    expect(updated.last_name).toBe('Lovelace');
    // The profile is a record, not a form: creation time survives an edit.
    expect(updated.created_at).toBe(created.created_at);

    const reread = await jsonOf<UserProfile>(await a.request('/me'));
    expect(reread.first_name).toBe('Ada');
  });

  it('saves a chosen time zone and refuses an unknown one', async () => {
    const store = createInMemoryProfileStore();
    const a = app(() => 'user-1', store);
    const created = await jsonOf<UserProfile>(await a.request('/me'));
    /* Never chosen: the profile says so rather than holding the default. */
    expect(created.time_zone).toBeUndefined();

    await patch(a, { time_zone: 'Europe/Madrid' });
    for (const time_zone of ['Mars/Olympus', '+05:00', '']) {
      expect((await patch(a, { time_zone })).status).toBe(400);
    }
    await patch(a, { first_name: 'Ada' });

    const reread = await jsonOf<UserProfile>(await a.request('/me'));
    expect(reread.time_zone).toBe('Europe/Madrid');
  });

  it('saves the app language without touching the names', async () => {
    const store = createInMemoryProfileStore();
    const a = app(() => 'user-1', store);
    await patch(a, { first_name: 'Ada' });

    const updated = await jsonOf<UserProfile>(await patch(a, { locale: 'es' }));
    expect(updated.locale).toBe('es');
    expect(updated.first_name).toBe('Ada');
    expect((await jsonOf<UserProfile>(await a.request('/me'))).locale).toBe(
      'es',
    );
  });

  it('refuses a language the app does not speak', async () => {
    const a = app(() => 'user-1', createInMemoryProfileStore());
    await a.request('/me');
    expect((await patch(a, { locale: 'fr' })).status).toBe(400);
  });

  it('refuses server-owned fields rather than ignoring them', async () => {
    const store = createInMemoryProfileStore();
    const a = app(() => 'user-1', store);
    await a.request('/me');

    for (const body of [
      { uid: 'someone-else' },
      { email: 'attacker@example.com' },
      { created_at: '1999-01-01T00:00:00.000Z' },
    ]) {
      expect((await patch(a, body)).status).toBe(400);
    }
    const after = await jsonOf<UserProfile>(await a.request('/me'));
    expect(after.uid).toBe('user-1');
    expect(after.email).toBeUndefined();
  });

  it('clears a name when an empty value is submitted', async () => {
    const store = createInMemoryProfileStore();
    const a = app(() => 'user-1', store);
    await patch(a, { first_name: 'Ada', last_name: 'Lovelace' });

    const cleared = await jsonOf<UserProfile>(
      await patch(a, { last_name: '' }),
    );
    expect(cleared.first_name).toBe('Ada');
    expect(cleared.last_name).toBeUndefined();
  });

  it('rejects a name longer than the cap', async () => {
    const a = app(() => 'user-1');
    const res = await patch(a, { first_name: 'x'.repeat(MAX_NAME_LENGTH + 1) });
    expect(res.status).toBe(400);
  });

  it("writes only the caller's own profile", async () => {
    const store = createInMemoryProfileStore();
    await patch(
      app(() => 'user-A', store),
      { first_name: 'Ada' },
    );
    const b = await jsonOf<UserProfile>(
      await app(() => 'user-B', store).request('/me'),
    );
    expect(b.first_name).toBeUndefined();
  });

  it('rejects an unauthenticated update', async () => {
    expect((await patch(app(reject), { first_name: 'Ada' })).status).toBe(401);
  });
});
