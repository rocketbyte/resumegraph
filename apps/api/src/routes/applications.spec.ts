import { describe, expect, it } from 'vitest';
import {
  APPLICATION_LIMITS,
  ApplicationPageSchema,
  ApplicationViewSchema,
  type ApplicationStore,
  type ApplicationView,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import { createInMemoryApplicationStore } from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';

function makeApp(
  opts: { owner?: () => string; applicationStore?: ApplicationStore } = {},
) {
  const metering = createTestMetering();
  const applicationStore =
    opts.applicationStore ?? createInMemoryApplicationStore();
  const app = createApp(
    buildDeps({
      applicationStore,
      meter: metering.meter,
      usageView: metering.usageView,
      owner: opts.owner ?? (() => 'user-1'),
    }),
  );
  return { app, applicationStore, metering };
}

type App = ReturnType<typeof makeApp>['app'];

const send = (
  app: App,
  method: string,
  path: string,
  body?: unknown,
  headers: Record<string, string> = {},
) =>
  app.request(path, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    ...(body !== undefined && { body: JSON.stringify(body) }),
  });

async function create(app: App, body: Record<string, unknown> = {}) {
  const res = await send(app, 'POST', '/applications', {
    title: 'Data Analyst',
    company: 'Acme',
    ...body,
  });
  expect(res.status).toBe(201);
  return ApplicationViewSchema.parse(await res.json());
}

describe('creating and reading', () => {
  it('creates with two fields, answers 201 with a location and an entity tag', async () => {
    const { app } = makeApp();
    const res = await send(app, 'POST', '/applications', {
      title: 'Data Analyst',
      company: 'Acme',
    });
    expect(res.status).toBe(201);
    const view = ApplicationViewSchema.parse(await res.json());
    expect(res.headers.get('location')).toBe(`/applications/${view.id}`);
    expect(res.headers.get('etag')).toBe('"v1"');
    expect(view.stage).toBe('saved');
    expect(view).not.toHaveProperty('owner_id');
  });

  it('refuses invalid input without echoing it', async () => {
    const { app } = makeApp();
    const res = await send(app, 'POST', '/applications', {
      title: 'Analyst',
      posting_url: 'javascript:alert("secret-input")',
    });
    expect(res.status).toBe(400);
    const text = await res.text();
    expect(text).toContain('invalid_request');
    expect(text).not.toContain('secret-input');
  });

  it('refuses a field the contract does not define', async () => {
    const { app } = makeApp();
    const res = await send(app, 'POST', '/applications', {
      title: 'Analyst',
      company: 'Acme',
      recruiter_email: 'ana@example.com',
    });
    expect(res.status).toBe(400);
  });

  it("treats another account's application as missing, on every route", async () => {
    const store = createInMemoryApplicationStore();
    const mine = makeApp({ applicationStore: store });
    const view = await create(mine.app);
    const theirs = makeApp({
      applicationStore: store,
      owner: () => 'user-2',
    }).app;

    const attempts = await Promise.all([
      send(theirs, 'GET', `/applications/${view.id}`),
      send(
        theirs,
        'PATCH',
        `/applications/${view.id}`,
        { title: 'x' },
        { 'if-match': '"v1"' },
      ),
      send(theirs, 'PUT', `/applications/${view.id}/stage`, {
        stage: 'applied',
      }),
      send(theirs, 'PUT', `/applications/${view.id}/archive`, {
        archived: true,
      }),
      send(theirs, 'GET', `/applications/${view.id}/activity`),
      send(theirs, 'POST', `/applications/${view.id}/notes`, { text: 'hi' }),
      send(theirs, 'DELETE', `/applications/${view.id}`),
    ]);
    expect(attempts.map((r) => r.status)).toEqual([
      404, 404, 404, 404, 404, 404, 404,
    ]);
    expect(
      (await send(mine.app, 'GET', `/applications/${view.id}`)).status,
    ).toBe(200);
  });

  it('lists summaries without the posting, archived apart', async () => {
    const { app } = makeApp();
    const kept = await create(app, { posting_text: 'We are hiring a…' });
    const archived = await create(app);
    await send(app, 'PUT', `/applications/${archived.id}/archive`, {
      archived: true,
    });

    const res = await send(app, 'GET', '/applications');
    const page = ApplicationPageSchema.parse(await res.json());
    expect(page.items.map((i) => i.id)).toEqual([kept.id]);
    expect(JSON.stringify(page)).not.toContain('We are hiring');

    const old = ApplicationPageSchema.parse(
      await (await send(app, 'GET', '/applications?archived=true')).json(),
    );
    expect(old.items.map((i) => i.id)).toEqual([archived.id]);
  });

  it('refuses a page larger than the cap', async () => {
    const { app } = makeApp();
    const res = await send(
      app,
      'GET',
      `/applications?limit=${APPLICATION_LIMITS.pageSize + 1}`,
    );
    expect(res.status).toBe(400);
  });

  it('is free: nothing is reserved from the allowance', async () => {
    const { app, metering } = makeApp();
    const view = await create(app);
    await send(app, 'PUT', `/applications/${view.id}/stage`, {
      stage: 'applied',
    });
    await send(app, 'POST', `/applications/${view.id}/notes`, {
      text: 'Called',
    });
    expect((await metering.usageView('user-1')).used).toBe(0);
  });
});

describe('editing with If-Match', () => {
  it('requires a precondition', async () => {
    const { app } = makeApp();
    const view = await create(app);
    const res = await send(app, 'PATCH', `/applications/${view.id}`, {
      title: 'Lead',
    });
    expect(res.status).toBe(428);
  });

  it('applies an edit made against the current version', async () => {
    const { app } = makeApp();
    const view = await create(app, { location: 'Berlin' });
    const res = await send(
      app,
      'PATCH',
      `/applications/${view.id}`,
      { title: 'Lead Analyst', location: null },
      { 'if-match': '"v1"' },
    );
    expect(res.status).toBe(200);
    expect(res.headers.get('etag')).toBe('"v2"');
    const next = (await res.json()) as ApplicationView;
    expect(next.title).toBe('Lead Analyst');
    expect(next).not.toHaveProperty('location');
  });

  it('refuses a stale edit with the current version and changes nothing', async () => {
    const { app } = makeApp();
    const view = await create(app);
    await send(
      app,
      'PATCH',
      `/applications/${view.id}`,
      { title: 'First' },
      { 'if-match': '"v1"' },
    );
    const res = await send(
      app,
      'PATCH',
      `/applications/${view.id}`,
      { title: 'Second' },
      { 'if-match': '"v1"' },
    );
    expect(res.status).toBe(412);
    expect(await res.json()).toEqual({ error: 'version_conflict', version: 2 });
    expect(res.headers.get('etag')).toBe('"v2"');
    const read = (await (
      await send(app, 'GET', `/applications/${view.id}`)
    ).json()) as ApplicationView;
    expect(read.title).toBe('First');
  });

  it('a note does not invalidate an edit in progress', async () => {
    const { app } = makeApp();
    const view = await create(app);
    await send(app, 'POST', `/applications/${view.id}/notes`, {
      text: 'Called them',
    });
    const res = await send(
      app,
      'PATCH',
      `/applications/${view.id}`,
      { interest: 5 },
      { 'if-match': '"v1"' },
    );
    expect(res.status).toBe(200);
  });
});

describe('stages', () => {
  it('records a move and its activity, without a precondition', async () => {
    const { app } = makeApp();
    const view = await create(app);
    await send(
      app,
      'PATCH',
      `/applications/${view.id}`,
      { title: 'Edited' },
      { 'if-match': '"v1"' },
    );
    const res = await send(app, 'PUT', `/applications/${view.id}/stage`, {
      stage: 'interviewing',
    });
    expect(res.status).toBe(200);
    const moved = (await res.json()) as ApplicationView;
    expect(moved.stage).toBe('interviewing');
    expect(moved.applied_at).toBeDefined();

    const log = (await (
      await send(app, 'GET', `/applications/${view.id}/activity`)
    ).json()) as {
      items: { kind: string; from?: string; to?: string }[];
    };
    expect(log.items[0]).toMatchObject({
      kind: 'stage_changed',
      from: 'saved',
      to: 'interviewing',
    });
    expect(log.items.at(-1)?.kind).toBe('created');
  });

  it('moving to the current stage writes nothing', async () => {
    const { app } = makeApp();
    const view = await create(app);
    const res = await send(app, 'PUT', `/applications/${view.id}/stage`, {
      stage: 'saved',
    });
    expect(res.headers.get('etag')).toBe('"v1"');
    const log = (await (
      await send(app, 'GET', `/applications/${view.id}/activity`)
    ).json()) as {
      items: unknown[];
    };
    expect(log.items).toHaveLength(1);
  });

  it('refuses a move dated in the future', async () => {
    const { app } = makeApp();
    const view = await create(app);
    const tomorrow = new Date(Date.now() + 86_400_000).toISOString();
    const res = await send(app, 'PUT', `/applications/${view.id}/stage`, {
      stage: 'applied',
      at: tomorrow,
    });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({
      error: 'invalid_stage_date',
      reason: 'future',
    });
  });
});

describe('notes', () => {
  it('adds, edits and deletes a note', async () => {
    const { app } = makeApp();
    const view = await create(app);
    const added = await send(app, 'POST', `/applications/${view.id}/notes`, {
      text: 'First call',
    });
    expect(added.status).toBe(201);
    const note = (await added.json()) as { id: string };

    const edited = await send(
      app,
      'PATCH',
      `/applications/${view.id}/notes/${note.id}`,
      { text: 'First call — went well' },
    );
    expect(await edited.json()).toMatchObject({
      text: 'First call — went well',
      edited_at: expect.any(String),
    });

    expect(
      (await send(app, 'DELETE', `/applications/${view.id}/notes/${note.id}`))
        .status,
    ).toBe(204);
    const log = (await (
      await send(app, 'GET', `/applications/${view.id}/activity`)
    ).json()) as {
      items: { kind: string }[];
    };
    expect(log.items.map((e) => e.kind)).toEqual(['created']);
  });

  it('a stage entry cannot be edited as a note', async () => {
    const { app } = makeApp();
    const view = await create(app);
    await send(app, 'PUT', `/applications/${view.id}/stage`, {
      stage: 'applied',
    });
    const log = (await (
      await send(app, 'GET', `/applications/${view.id}/activity`)
    ).json()) as {
      items: { id: string; kind: string }[];
    };
    const stageEntry = log.items.find((e) => e.kind === 'stage_changed')!;
    const res = await send(
      app,
      'PATCH',
      `/applications/${view.id}/notes/${stageEntry.id}`,
      { text: 'rewrite history' },
    );
    expect(res.status).toBe(404);
  });

  it('pages the log', async () => {
    const { app } = makeApp();
    const view = await create(app);
    for (let i = 0; i < 3; i++) {
      await send(app, 'POST', `/applications/${view.id}/notes`, {
        text: `n${i}`,
      });
    }
    const first = (await (
      await send(app, 'GET', `/applications/${view.id}/activity?limit=2`)
    ).json()) as {
      items: unknown[];
      next_cursor?: string;
    };
    expect(first.items).toHaveLength(2);
    const rest = (await (
      await send(
        app,
        'GET',
        `/applications/${view.id}/activity?limit=2&cursor=${first.next_cursor}`,
      )
    ).json()) as { items: unknown[]; next_cursor?: string };
    expect(rest.items).toHaveLength(2);
    expect(rest.next_cursor).toBeUndefined();
  });
});

describe('limits and deletion', () => {
  it('refuses a new application at the account cap', async () => {
    const store = createInMemoryApplicationStore();
    const full: ApplicationStore = {
      ...store,
      countActive: async () => APPLICATION_LIMITS.perAccount,
    };
    const { app } = makeApp({ applicationStore: full });
    const res = await send(app, 'POST', '/applications', {
      title: 'x',
      company: 'y',
    });
    expect(res.status).toBe(409);
    expect(await res.json()).toEqual({
      error: 'limit_reached',
      limit: 'applications',
    });
  });

  it('deleting an application deletes its log', async () => {
    const { app, applicationStore } = makeApp();
    const view = await create(app);
    await send(app, 'POST', `/applications/${view.id}/notes`, { text: 'n' });
    expect((await send(app, 'DELETE', `/applications/${view.id}`)).status).toBe(
      204,
    );
    expect(await applicationStore.get('user-1', view.id)).toBeNull();
    expect(
      (await applicationStore.listActivity('user-1', view.id, { limit: 10 }))
        .items,
    ).toEqual([]);
  });

  it('the data export includes every application with its log', async () => {
    const { app } = makeApp();
    const view = await create(app);
    await send(app, 'POST', `/applications/${view.id}/notes`, {
      text: 'kept in the export',
    });
    const res = await send(app, 'GET', '/me/export');
    const body = (await res.json()) as {
      applications: { id: string; activity: { kind: string }[] }[];
    };
    expect(body.applications).toHaveLength(1);
    // Both entries, in either order: they can share a millisecond.
    expect(body.applications[0].activity.map((e) => e.kind).sort()).toEqual([
      'created',
      'note',
    ]);
  });
});
