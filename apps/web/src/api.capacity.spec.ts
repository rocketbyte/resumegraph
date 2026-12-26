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

/* A `402` is an allowance and may name a plan; a `429` lifts by itself. */
describe('a safety limit is never read as a spent allowance', () => {
  const limited = () =>
    new Response(JSON.stringify({ error: 'rate_limited' }), {
      status: 429,
      headers: { 'content-type': 'application/json', 'retry-after': '7200' },
    });
  const spent = () => respond(402, JSON.stringify({ error: 'quota_exceeded' }));

  it('for a cover letter and a translation', async () => {
    const api = await clientWith({});
    const letter = () =>
      api.createCoverLetterClient().generateCoverLetter('r1', () => undefined);
    const translation = () =>
      api.createTranslationClient().switchLanguage('r1', 'es');

    vi.stubGlobal('fetch', async () => limited());
    await expect(letter()).rejects.toMatchObject({ retryAfterS: 7200 });
    await expect(translation()).rejects.toMatchObject({ retryAfterS: 7200 });

    vi.stubGlobal('fetch', async () => spent());
    await expect(letter()).rejects.toBeInstanceOf(api.LetterQuotaError);
    await expect(translation()).rejects.toBeInstanceOf(
      api.TranslationQuotaError,
    );
  });

  it('for a download, which the plan calls unlimited', async () => {
    const api = await clientWith({});
    const download = () => api.createResumeClient().exportPdf('r1');
    vi.stubGlobal('fetch', async () => limited());
    await expect(download()).rejects.toMatchObject({ retryAfterS: 7200 });
    // The platform's own 429 is a renderer out of reach, so it still falls back.
    vi.stubGlobal('fetch', async () => respond(429, '<html>', 'text/html'));
    await expect(download()).rejects.toBeInstanceOf(api.ExportError);
  });

  it('for a career profile addition and an import', async () => {
    const api = await clientWith({});
    const add = () =>
      api.createCareerProfileClient().addSource({ run_id: 'r1' });
    const file = new File(['x'], 'r.pdf', { type: 'application/pdf' });
    const importing = (answer: () => Response) => {
      vi.stubGlobal('fetch', async (url: string) =>
        url.includes('/intake/')
          ? respond(200, JSON.stringify({ resume_text: 'word '.repeat(60) }))
          : answer(),
      );
      return api.createBlankRunClient().importResume(file);
    };

    vi.stubGlobal('fetch', async () => limited());
    expect(await add()).toMatchObject({
      reason: 'rate_limited',
      retryAfterS: 7200,
    });
    vi.stubGlobal('fetch', async () => spent());
    expect(await add()).toMatchObject({ reason: 'quota_exceeded' });

    await expect(importing(limited)).rejects.toMatchObject({
      reason: 'rate_limited',
      retryAfterS: 7200,
    });
    await expect(importing(spent)).rejects.toMatchObject({
      reason: 'quota_exceeded',
    });
  });
});
