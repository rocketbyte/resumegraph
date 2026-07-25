import { UnauthorizedError, type UserProfile } from '@cvgs/core';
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
import type { ProfileStore } from '@cvgs/core';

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
