import type { Context } from 'hono';
import { createApp } from './app.js';
import { buildDeps, type DepOverrides } from './composition.js';
import { GUEST_ROUTES, isGuestRoute } from './auth.js';
import { createInMemoryRunStore } from './testing/in-memory-run-store.js';
import { createTestMetering } from './testing/in-memory-meter.js';
import {
  FakeLlm,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './testing/fake-llm.js';
import {
  createInMemoryGuestSessionStore,
  createInMemoryIdentityDirectory,
  createInMemoryRateLimiter,
} from './dev/memory.js';
import { makeGuestExpiry } from './account/guest-expiry.js';
import { addressKey } from './metering/guest-limit.js';

const routing = { writerModel: 'w', analystModel: 'a', extractorModel: 'e' };

/*
 * The caller comes from test headers: `x-test-uid`, and `x-test-provider`,
 * which defaults to `anonymous` — a guest. The real guest gate runs around it.
 */
const identity = (c: Context) => ({
  uid: c.req.header('x-test-uid') ?? 'guest-1',
  sign_in_provider: c.req.header('x-test-provider') ?? 'anonymous',
});

function setup(
  responses: unknown[] = [],
  overrides: Partial<DepOverrides> = {},
) {
  const runStore = createInMemoryRunStore();
  const sessions = createInMemoryGuestSessionStore();
  const directory = createInMemoryIdentityDirectory();
  const rateLimiter = createInMemoryRateLimiter();
  const metering = createTestMetering();
  const deps = buildDeps({
    llm: new FakeLlm(responses),
    runStore,
    routing,
    meter: metering.meter,
    usageView: metering.usageView,
    identity,
    guestSessionStore: sessions,
    identityDirectory: directory,
    rateLimiter,
    guestLimitConfig: {
      addressKey: 'test-key',
      perAddressPerHour: 10,
      runsPerDay: 100,
    },
    verifyGuestToken: async (token) => {
      const [uid, provider, age] = token.split('|');
      return {
        uid,
        sign_in_provider: provider,
        iat: Math.floor(Date.now() / 1000) - Number(age ?? 0),
      };
    },
    ...overrides,
  });
  return {
    app: createApp(deps),
    deps,
    runStore,
    sessions,
    directory,
    metering,
  };
}

const call = (
  app: ReturnType<typeof setup>['app'],
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
) =>
  app.request(path, {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    headers: { 'content-type': 'application/json', ...headers },
  });

const asAccount = (uid = 'user-1') => ({
  'x-test-uid': uid,
  'x-test-provider': 'password',
});

/* Routes no caller authenticates for: health, the providers' webhooks, and the
   public template catalog. */
const PUBLIC = new Set([
  'GET /health',
  'POST /payments/webhook',
  // Google Calendar's notifications, believed by their channel's secret (#177).
  'POST /webhooks/google-calendar',
  'GET /templates',
  // A shared link, opened by anyone who has it (#142).
  'GET /public/resumes/:link',
  'POST /public/resumes/:link/views',
  // A referral invite: whose code and the discount, read before sign-up (#160).
  'GET /public/referral/:code',
]);

describe('the guest gate', () => {
  /*
   * Every route the app registers is either on the guest allowlist or refuses a
   * guest. A route added later fails this until it is classified on purpose.
   */
  it('refuses a guest on every route outside the allowlist', async () => {
    const { app } = setup();
    const routes = [
      ...new Set(
        app.routes
          .filter((r) => r.method !== 'ALL')
          .map((r) => `${r.method} ${r.path}`),
      ),
    ].filter((r) => !PUBLIC.has(r) && !GUEST_ROUTES.has(r));
    // The enumeration must find the gated work, or it proves nothing.
    expect(routes).toContain('DELETE /runs/:id');
    expect(routes).toContain('POST /runs/:id/export');

    const open: string[] = [];
    for (const route of routes) {
      const [method, pattern] = route.split(' ');
      const res = await call(
        app,
        method,
        pattern.replace(/:[a-z_]+/g, 'x'),
        method === 'GET' ? undefined : {},
      );
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (res.status !== 403 || body.error !== 'account_required') {
        open.push(`${route} → ${res.status}`);
      }
    }
    expect(open).toEqual([]);
  });

  it('serves an account on the same routes', async () => {
    const { app } = setup();
    const res = await call(app, 'GET', '/runs', undefined, asAccount());
    expect(res.status).toBe(200);
  });

  it('matches the route pattern, never the raw path', () => {
    expect(isGuestRoute('GET', '/runs/:id')).toBe(true);
    expect(isGuestRoute('GET', '/runs/abc')).toBe(false);
    expect(isGuestRoute('DELETE', '/runs/:id')).toBe(false);
    expect(isGuestRoute('get', '/runs')).toBe(true);
  });

  it('records the guest session on first use', async () => {
    const { app, sessions } = setup();
    await call(app, 'GET', '/runs');
    const later = new Date(Date.now() + 8 * 24 * 3600 * 1000);
    expect((await sessions.expired(later, 10)).map((s) => s.uid)).toEqual([
      'guest-1',
    ]);
  });
});

describe('App Check for guests', () => {
  const monitor = {
    appCheck: { mode: 'monitor' as const, verify: async () => false },
  };

  it('refuses a guest without a valid token in monitor mode', async () => {
    const { app } = setup([], monitor);
    const res = await call(app, 'GET', '/runs');
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: 'app_check_failed' });
  });

  it('still serves an account in monitor mode', async () => {
    const { app } = setup([], monitor);
    const res = await call(app, 'GET', '/runs', undefined, asAccount());
    expect(res.status).toBe(200);
  });
});

describe('a guest starts a blank resume', () => {
  it('starts with a placeholder name, with nothing to fill in first', async () => {
    const { app } = setup();
    const res = await call(app, 'POST', '/runs/blank', {});
    expect(res.status).toBe(201);
    const { run_id } = (await res.json()) as { run_id: string };
    const view = (await (await call(app, 'GET', `/runs/${run_id}`)).json()) as {
      result: { resume_object: { name: string } };
    };
    expect(view.result.resume_object.name).toBe('Your Name');
  });
});

describe('what a guest may make', () => {
  const tailor = {
    resume_text: 'Ada Lovelace\nSRE at Acme',
    job_text: 'SRE at Initech',
  };

  it('tailors one resume and is refused a second', async () => {
    const { app } = setup([
      sampleJobSpec,
      sampleGapReport,
      sampleJobSpec,
      sampleGapReport,
    ]);
    const first = await call(app, 'POST', '/runs', tailor);
    expect(first.status).toBe(200);
    const second = await call(app, 'POST', '/runs', tailor);
    expect(second.status).toBe(429);
    expect(await second.json()).toEqual({ error: 'guest_limit', limit: 'run' });
  });

  it('carries the one tailored resume through the interview to the end', async () => {
    const { app } = setup([sampleJobSpec, sampleGapReport, sampleTailored]);
    // The writer is held to the source, so the source matches the canned resume.
    const source = {
      resume_text: 'RESUME — SRE at Acme Corp (2020-01 – Present)',
      job_text: 'JOB',
    };
    const { run_id } = (await (
      await call(app, 'POST', '/runs', source)
    ).json()) as {
      run_id: string;
    };
    const written = await call(app, 'POST', `/runs/${run_id}/answers`, {
      answers: [{ requirement_id: 'terraform', answer: 'Yes, 3 years' }],
    });
    expect(written.status).toBe(200);
    expect(await written.text()).toContain('event: result');
    const view = (await (await call(app, 'GET', `/runs/${run_id}`)).json()) as {
      status: string;
    };
    expect(view.status).toBe('done');
    // …and it cannot be downloaded without an account.
    const exported = await call(app, 'POST', `/runs/${run_id}/export`, {});
    expect(exported.status).toBe(403);
  });

  it('starts three blank resumes and is refused a fourth', async () => {
    const { app } = setup();
    for (let i = 0; i < 3; i += 1) {
      expect((await call(app, 'POST', '/runs/blank', {})).status).toBe(201);
    }
    const fourth = await call(app, 'POST', '/runs/blank', {});
    expect(await fourth.json()).toEqual({
      error: 'guest_limit',
      limit: 'blank',
    });
  });

  it('cannot delete a document', async () => {
    const { app } = setup();
    const { run_id } = (await (
      await call(app, 'POST', '/runs/blank', {})
    ).json()) as {
      run_id: string;
    };
    const res = await call(app, 'DELETE', `/runs/${run_id}`);
    expect(res.status).toBe(403);
  });

  it('is told what is left as yes or no, never as a count', async () => {
    const { app } = setup([sampleJobSpec, sampleGapReport]);
    const before = (await (await call(app, 'GET', '/usage')).json()) as {
      guest: unknown;
    };
    expect(before.guest).toEqual({ tailor: true, blank: true });
    await call(app, 'POST', '/runs', tailor);
    const after = (await (await call(app, 'GET', '/usage')).json()) as {
      guest: unknown;
    };
    expect(after.guest).toEqual({ tailor: false, blank: true });
  });

  it('gives an account no guest flags', async () => {
    const { app } = setup();
    const view = (await (
      await call(app, 'GET', '/usage', undefined, asAccount())
    ).json()) as {
      guest?: unknown;
    };
    expect(view.guest).toBeUndefined();
  });

  it('refuses at the day’s guest budget, and leaves accounts alone', async () => {
    const { app } = setup(
      [sampleJobSpec, sampleGapReport, sampleJobSpec, sampleGapReport],
      {
        guestLimitConfig: {
          addressKey: 'k',
          perAddressPerHour: 10,
          runsPerDay: 1,
        },
      },
    );
    await call(app, 'POST', '/runs', tailor);
    const next = await call(app, 'POST', '/runs', tailor, {
      'x-test-uid': 'guest-2',
    });
    expect(await next.json()).toEqual({
      error: 'guest_limit',
      limit: 'budget',
    });
    const account = await call(app, 'POST', '/runs', tailor, asAccount());
    expect(account.status).toBe(200);
  });

  it('counts the address the front end saw, not one the client wrote', async () => {
    const { app } = setup([], {
      guestLimitConfig: {
        addressKey: 'k',
        perAddressPerHour: 1,
        runsPerDay: 100,
      },
    });
    const upload = (uid: string, forwarded: string) =>
      call(
        app,
        'POST',
        '/intake/resume',
        { resume_text: 'x' },
        {
          'x-test-uid': uid,
          'x-forwarded-for': forwarded,
        },
      );
    expect((await upload('g1', '1.1.1.1, 9.9.9.9')).status).toBe(200);
    // A different spoofed leading value, the same real address: still limited.
    const res = await upload('g2', '2.2.2.2, 9.9.9.9');
    expect(await res.json()).toEqual({
      error: 'guest_limit',
      limit: 'address',
    });
  });

  it('refuses guest uploads when no address key is configured', async () => {
    const { app } = setup([], {
      guestLimitConfig: { perAddressPerHour: 10, runsPerDay: 100 },
    });
    const res = await call(app, 'POST', '/intake/resume', { resume_text: 'x' });
    expect(await res.json()).toEqual({
      error: 'guest_limit',
      limit: 'unavailable',
    });
  });

  it('never keeps the raw address', () => {
    const key = addressKey('k', '203.0.113.7');
    expect(key).not.toContain('203');
    expect(key).toHaveLength(22);
  });
});

describe('claiming a guest into an existing account', () => {
  async function guestWithDocument(app: ReturnType<typeof setup>['app']) {
    const res = await call(app, 'POST', '/runs/blank', {});
    return ((await res.json()) as { run_id: string }).run_id;
  }

  it('moves the guest’s documents and deletes the guest', async () => {
    const { app, directory, metering } = setup();
    const runId = await guestWithDocument(app);
    directory.anonymous.add('guest-1');
    const before = await metering.counters.read('user-1');

    const res = await call(
      app,
      'POST',
      '/guest/claim',
      { guest_token: 'guest-1|anonymous|60' },
      asAccount(),
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ moved: 1 });

    const mine = await call(
      app,
      'GET',
      `/runs/${runId}`,
      undefined,
      asAccount(),
    );
    expect(mine.status).toBe(200);
    expect(directory.removed.has('guest-1')).toBe(true);
    // Documents move; allowance never does.
    expect(await metering.counters.read('user-1')).toEqual(before);
  });

  it('refuses a guest as the destination', async () => {
    const { app } = setup();
    const res = await call(app, 'POST', '/guest/claim', {
      guest_token: 'guest-2|anonymous|60',
    });
    expect(res.status).toBe(403);
  });

  it.each([
    ['not anonymous', 'other|password|60'],
    ['too old', 'guest-1|anonymous|7200'],
    ['the caller itself', 'user-1|anonymous|60'],
  ])('refuses a token that is %s', async (_, token) => {
    const { app, runStore } = setup();
    await guestWithDocument(app);
    const res = await call(
      app,
      'POST',
      '/guest/claim',
      { guest_token: token },
      asAccount(),
    );
    expect(res.status).toBe(400);
    expect(await runStore.listByOwner('user-1')).toHaveLength(0);
  });

  it('refuses a token the verifier rejects', async () => {
    const { app } = setup([], {
      verifyGuestToken: async () => {
        throw new Error('revoked');
      },
    });
    const res = await call(
      app,
      'POST',
      '/guest/claim',
      { guest_token: 't' },
      asAccount(),
    );
    expect(res.status).toBe(400);
  });
});

describe('guest data expires after 7 days', () => {
  const later = () => new Date(Date.now() + 8 * 24 * 3600 * 1000);

  it('erases a guest who never signed up', async () => {
    const { app, deps, directory, runStore, sessions } = setup();
    await call(app, 'POST', '/runs/blank', {});
    directory.anonymous.add('guest-1');

    await makeGuestExpiry({ ...expiryDeps(deps), now: later }).sweep();

    expect(await runStore.listByOwner('guest-1')).toHaveLength(0);
    expect(directory.removed.has('guest-1')).toBe(true);
    expect(await sessions.expired(later(), 10)).toEqual([]);
  });

  it('keeps a guest who signed up, and forgets only the session', async () => {
    const { app, deps, directory, runStore, sessions } = setup();
    await call(app, 'POST', '/runs/blank', {});
    // Not anonymous any more: a credential was linked.

    await makeGuestExpiry({ ...expiryDeps(deps), now: later }).sweep();

    expect(await runStore.listByOwner('guest-1')).toHaveLength(1);
    expect(directory.removed.has('guest-1')).toBe(false);
    expect(await sessions.expired(later(), 10)).toEqual([]);
  });

  it('keeps the session when erasing fails, so the next sweep retries', async () => {
    const { app, deps, directory, sessions } = setup();
    await call(app, 'POST', '/runs/blank', {});
    directory.anonymous.add('guest-1');
    const reportFailure = vi.fn(async () => 'ref');

    await makeGuestExpiry({
      ...expiryDeps(deps),
      accountDeletion: {
        request: async () => {
          throw new Error('firestore down');
        },
        sweep: async () => 0,
      },
      reportFailure,
      now: later,
    }).sweep();

    expect(reportFailure).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ process: 'guest.expire', retry: 'server' }),
    );
    expect(await sessions.expired(later(), 10)).toHaveLength(1);
  });
});

function expiryDeps(deps: ReturnType<typeof setup>['deps']) {
  return {
    sessions: deps.guestSessions,
    identity: deps.identityDirectory,
    accountDeletion: deps.accountDeletion,
    reportFailure: deps.reportFailure,
    resolveFailure: deps.resolveFailure,
  };
}
