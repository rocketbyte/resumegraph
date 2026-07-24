import { vi } from 'vitest';
import { createApp } from './app.js';
import type { RunsDeps } from './composition.js';

/** `/health` needs no deps; the routes are not exercised here. */
const deps = {} as RunsDeps;

const withEnv = async (env: Record<string, string | undefined>, fn: () => Promise<void>) => {
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) {
    saved[k] = process.env[k];
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  try {
    await fn();
  } finally {
    for (const [k, v] of Object.entries(saved)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }
};

/**
 * `Access-Control-Allow-Origin` for a request from `caller`. Hono echoes a
 * configured string origin only when the request's Origin matches it — so a
 * mismatched caller correctly gets no header.
 */
const originFor = async (caller: string): Promise<string | null> => {
  const res = await createApp(deps).request('/health', {
    headers: { origin: caller },
  });
  return res.headers.get('access-control-allow-origin');
};

describe('CORS origin policy', () => {
  it('serves a wildcard in dev', async () => {
    await withEnv(
      { CVGS_CORS_ORIGIN: undefined, CVGS_STORE: 'memory', CVGS_AUTH: undefined },
      async () => expect(await originFor('https://caller.example')).toBe('*'),
    );
  });

  it('refuses a wildcard outside dev when no origin is configured', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await withEnv(
      { CVGS_CORS_ORIGIN: undefined, CVGS_STORE: undefined, CVGS_AUTH: undefined },
      async () => {
        // A deployed API must not answer every origin by default. The failure is
        // reported rather than thrown — throwing at module load would break
        // Cloud Functions deploy-time discovery.
        expect(await originFor('https://caller.example')).not.toBe('*');
        expect(err).toHaveBeenCalledWith(
          expect.stringContaining('CVGS_CORS_ORIGIN'),
        );
      },
    );
    err.mockRestore();
  });

  it('accepts a trailing-dot FQDN of the configured origin', async () => {
    // A browser reaching the site via `https://host.web.app.` sends that exact
    // origin; an exact string match rejects it and the preflight fails. The
    // reflected ACAO must echo the dotted origin the browser will compare against.
    await withEnv(
      { CVGS_CORS_ORIGIN: 'https://app.example', CVGS_STORE: undefined, CVGS_AUTH: undefined },
      async () =>
        expect(await originFor('https://app.example.')).toBe(
          'https://app.example.',
        ),
    );
  });

  it('honors a configured origin in every mode', async () => {
    for (const store of ['memory', undefined]) {
      await withEnv(
        { CVGS_CORS_ORIGIN: 'https://app.example', CVGS_STORE: store, CVGS_AUTH: undefined },
        async () => {
          expect(await originFor('https://app.example')).toBe('https://app.example');
          // and nobody else
          expect(await originFor('https://evil.example')).not.toBe(
            'https://evil.example',
          );
        },
      );
    }
  });
});
