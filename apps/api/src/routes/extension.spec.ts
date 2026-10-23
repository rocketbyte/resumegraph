import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import type { CallerIdentity } from '../auth.js';
import { createTestMetering } from '../testing/in-memory-meter.js';

function makeApp(caller: CallerIdentity) {
  const metering = createTestMetering();
  const mintCustomToken = vi.fn(
    async (uid: string) => `custom-token-for-${uid}`,
  );
  const app = createApp(
    buildDeps({
      meter: metering.meter,
      usageView: metering.usageView,
      identity: () => caller,
      mintCustomToken,
    }),
  );
  return { app, mintCustomToken };
}

const connect = (app: ReturnType<typeof makeApp>['app']) =>
  app.request('/auth/extension-token', { method: 'POST' });

describe('POST /auth/extension-token', () => {
  it('mints a token for the signed-in caller, and only for them', async () => {
    const { app, mintCustomToken } = makeApp({
      uid: 'user-1',
      sign_in_provider: 'password',
    });
    const res = await connect(app);
    expect(res.status).toBe(200);
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(await res.json()).toEqual({ token: 'custom-token-for-user-1' });
    expect(mintCustomToken).toHaveBeenCalledWith('user-1');
  });

  it('refuses a guest and mints nothing', async () => {
    const { app, mintCustomToken } = makeApp({
      uid: 'guest-1',
      sign_in_provider: 'anonymous',
    });
    const res = await connect(app);
    expect(res.status).toBe(403);
    expect(mintCustomToken).not.toHaveBeenCalled();
  });
});
