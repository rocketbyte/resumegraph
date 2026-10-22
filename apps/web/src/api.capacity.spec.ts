import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * Where long work goes, and how a busy service reads (`production-capacity`,
 * #98). The client reads its URLs at module load, so each test imports it
 * fresh after setting the environment.
 */
async function clientWith(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return import('./api.js');
}

function respond(status: number, body: string, type = 'application/json') {
  return new Response(body, { status, headers: { 'content-type': type } });
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('a busy service', () => {
  it('marks an analysis refused for capacity as busy, keeping its run', async () => {
    vi.stubGlobal('fetch', async () =>
      respond(503, JSON.stringify({ error: 'model_busy', run_id: 'r1' })),
    );
    const api = await clientWith({});
    const error = await api
      .createTailorClient()
      .createRun({ resume_text: 'R', job_text: 'J' })
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(api.RunFailedError);
    expect((error as InstanceType<typeof api.RunFailedError>).busy).toBe(true);
    expect((error as InstanceType<typeof api.RunFailedError>).runId).toBe('r1');
  });

  it('reads a platform 429 as busy, and our own 429 as a rate limit', async () => {
    const api = await clientWith({});
    const client = api.createTailorClient();

    vi.stubGlobal('fetch', async () =>
      respond(429, '<html>Rate exceeded.</html>', 'text/html'),
    );
    await expect(client.intakeJob({ job_text: 'J' })).rejects.toBeInstanceOf(
      api.ServiceBusyError,
    );

    vi.stubGlobal('fetch', async () =>
      respond(429, JSON.stringify({ error: 'rate_limited' })),
    );
    await expect(client.intakeJob({ job_text: 'J' })).rejects.toBeInstanceOf(
      api.TooManyAttemptsError,
    );
  });
});
