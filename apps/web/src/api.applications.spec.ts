import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ApplicationConflictError,
  ApplicationLimitReachedError,
  createApplicationClient,
} from './api.js';

function respond(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('the applications client', () => {
  it('sends the version it edited against as If-Match', async () => {
    const fetch = vi.fn(async () => respond(200, { id: 'a1' }));
    vi.stubGlobal('fetch', fetch);
    await createApplicationClient('https://api.test').update('a1', 4, {
      title: 'Lead',
    });
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.test/applications/a1');
    expect((init.headers as Record<string, string>)['if-match']).toBe('"v4"');
  });

  it('turns a failed precondition into a conflict with the current version', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        respond(412, { error: 'version_conflict', version: 6 }),
      ),
    );
    const error = await createApplicationClient()
      .update('a1', 4, { title: 'Lead' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApplicationConflictError);
    expect((error as ApplicationConflictError).version).toBe(6);
  });

  it('names the cap that was reached', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        respond(409, { error: 'limit_reached', limit: 'notes' }),
      ),
    );
    const error = await createApplicationClient()
      .addNote('a1', 'hi')
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApplicationLimitReachedError);
    expect((error as ApplicationLimitReachedError).limit).toBe('notes');
  });

  it('reads a missing application as null', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => respond(404, { error: 'not_found' })),
    );
    expect(await createApplicationClient().get('nope')).toBeNull();
  });
});
