import { vi } from 'vitest';
import { createApp } from './app.js';
import type { RunsDeps } from './composition.js';

/** `/health` needs no deps; the routes are not exercised here. */
const deps = {} as RunsDeps;

const withEnv = async (
  env: Record<string, string | undefined>,
  fn: () => Promise<void>,
) => {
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
  it('lets the browser send the version an edit was made against', async () => {
    // Edits carry `If-Match`, which is not CORS-safelisted: without it in the
    // allowed headers the preflight fails and no application, round or
    // reminder can be saved from the app.
    const res = await createApp(deps).request('/applications/a1', {
      method: 'OPTIONS',
      headers: {
        origin: 'http://localhost:4200',
        'access-control-request-method': 'PATCH',
        'access-control-request-headers': 'authorization,content-type,if-match',
      },
    });
    const allowed = (res.headers.get('access-control-allow-headers') ?? '')
      .toLowerCase()
      .split(',')
      .map((h) => h.trim());
    expect(allowed).toContain('if-match');
  });

  it('serves a wildcard in dev', async () => {
    await withEnv(
      {
        CVGS_CORS_ORIGIN: undefined,
        CVGS_STORE: 'memory',
        CVGS_AUTH: undefined,
      },
      async () => expect(await originFor('https://caller.example')).toBe('*'),
    );
  });

  it('refuses a wildcard outside dev when no origin is configured', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await withEnv(
      {
        CVGS_CORS_ORIGIN: undefined,
        CVGS_STORE: undefined,
        CVGS_AUTH: undefined,
      },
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
      {
        CVGS_CORS_ORIGIN: 'https://app.example',
        CVGS_STORE: undefined,
        CVGS_AUTH: undefined,
      },
      async () =>
        expect(await originFor('https://app.example.')).toBe(
          'https://app.example.',
        ),
    );
  });

  it('serves any of several configured origins', async () => {
    // The app answers on a custom domain and on the Hosting site; pinning one
    // silently breaks the other.
    await withEnv(
      {
        CVGS_CORS_ORIGIN:
          'https://resumegraph.io, https://resume-graph-stack.web.app',
        CVGS_STORE: undefined,
        CVGS_AUTH: undefined,
      },
      async () => {
        expect(await originFor('https://resumegraph.io')).toBe(
          'https://resumegraph.io',
        );
        expect(await originFor('https://resume-graph-stack.web.app')).toBe(
          'https://resume-graph-stack.web.app',
        );
        expect(await originFor('https://not-listed.example')).not.toBe(
          'https://not-listed.example',
        );
      },
    );
  });

  describe('Firebase Hosting preview channels', () => {
    const site = 'https://resume-graph-stack.web.app';
    const prod = { CVGS_STORE: undefined, CVGS_AUTH: undefined };

    it('keeps previews working when a custom domain leads the list', async () => {
      // Preview widening derives from every Hosting-style entry, so making the
      // custom domain primary must not cost the previews their API access.
      await withEnv(
        { CVGS_CORS_ORIGIN: `https://resumegraph.io,${site}`, ...prod },
        async () => {
          const channel = 'https://resume-graph-stack--pr-7-9f8e7d6c.web.app';
          expect(await originFor(channel)).toBe(channel);
        },
      );
    });

    it('accepts a preview channel of the configured site', async () => {
      // CI deploys each PR to `pr-<n>`, served from a per-deploy host whose hash
      // cannot be configured ahead of time. Without this the preview SPA's every
      // API call dies at preflight.
      await withEnv({ CVGS_CORS_ORIGIN: site, ...prod }, async () => {
        const channel = 'https://resume-graph-stack--pr-42-a1b2c3d4.web.app';
        expect(await originFor(channel)).toBe(channel);
      });
    });

    it('rejects another site, a lookalike suffix, and a bare subdomain', async () => {
      await withEnv({ CVGS_CORS_ORIGIN: site, ...prod }, async () => {
        for (const caller of [
          'https://other-site--pr-42-a1b2c3d4.web.app',
          'https://resume-graph-stack--pr-42.web.app.evil.example',
          'https://resume-graph-stack.web.app.evil.example',
          // `--` is the channel separator; a single dash is not a channel host.
          'https://resume-graph-stack-pr-42.web.app',
          'http://resume-graph-stack--pr-42-a1b2c3d4.web.app',
        ]) {
          expect(await originFor(caller)).not.toBe(caller);
        }
      });
    });

    it('does not widen when the configured origin is a custom domain', async () => {
      // The channel host is unrelated to a custom domain, so nothing is derived.
      await withEnv(
        { CVGS_CORS_ORIGIN: 'https://app.example', ...prod },
        async () => {
          const channel = 'https://app--pr-42-a1b2c3d4.web.app';
          expect(await originFor(channel)).not.toBe(channel);
        },
      );
    });
  });

  it('honors a configured origin in every mode', async () => {
    for (const store of ['memory', undefined]) {
      await withEnv(
        {
          CVGS_CORS_ORIGIN: 'https://app.example',
          CVGS_STORE: store,
          CVGS_AUTH: undefined,
        },
        async () => {
          expect(await originFor('https://app.example')).toBe(
            'https://app.example',
          );
          // and nobody else
          expect(await originFor('https://evil.example')).not.toBe(
            'https://evil.example',
          );
        },
      );
    }
  });
});
