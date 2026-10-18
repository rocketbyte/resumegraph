import { describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';
import { UnauthorizedError } from '@resumegraph/core';

const { verifyIdToken } = vi.hoisted(() => ({ verifyIdToken: vi.fn() }));
vi.mock('../firebase.js', () => ({
  getAuthAdmin: () => ({ verifyIdToken }),
}));

async function resolve() {
  const { createFirebaseIdentityResolver } = await import('./firebase-auth.js');
  const identity = createFirebaseIdentityResolver();
  const app = new Hono();
  let outcome: unknown;
  app.get('/', async (c) => {
    outcome = await Promise.resolve()
      .then(() => identity(c))
      .catch((e: unknown) => e);
    return c.body(null, 204);
  });
  await app.request('/', { headers: { authorization: 'Bearer t' } });
  return outcome;
}

describe('Firebase identity resolver', () => {
  it('answers a refused token as unauthorized', async () => {
    verifyIdToken.mockRejectedValueOnce(
      Object.assign(new Error('expired'), { code: 'auth/id-token-expired' }),
    );
    expect(await resolve()).toBeInstanceOf(UnauthorizedError);
  });

  /*
   * A cold instance that cannot fetch the signing keys must not sign anybody
   * out: that is a server failure, reported and answered 5xx.
   */
  it('passes a server-side failure through, not as unauthorized', async () => {
    const outage = Object.assign(new Error('fetch failed'), {
      code: 'app/network-error',
    });
    verifyIdToken.mockRejectedValueOnce(outage);
    expect(await resolve()).toBe(outage);
  });
});
