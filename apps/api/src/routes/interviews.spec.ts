import { describe, expect, it } from 'vitest';
import {
  ActivityPageSchema,
  ApplicationViewSchema,
  InterviewRoundViewSchema,
  ScheduleItemSchema,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryApplicationStore,
  createInMemoryInterviewRoundStore,
} from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';

function makeApp() {
  const metering = createTestMetering();
  const applicationStore = createInMemoryApplicationStore();
  const interviewRoundStore = createInMemoryInterviewRoundStore();
  const appFor = (owner: string) =>
    createApp(
      buildDeps({
        applicationStore,
        interviewRoundStore,
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => owner,
      }),
    );
  return { app: appFor('user-1'), appFor, interviewRoundStore };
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

async function application(app: App, body: Record<string, unknown> = {}) {
  const res = await send(app, 'POST', '/applications', {
    title: 'Data Analyst',
    company: 'Acme',
    ...body,
  });
  return ApplicationViewSchema.parse(await res.json());
}

const technical = {
  kind: 'technical',
  starts_at: '2026-10-20T15:00:00.000Z',
  time_zone: 'America/Chicago',
  duration_minutes: 60,
  format: 'video',
  meeting_url: 'https://meet.example.com/abc',
  prep_notes: 'PREP-NOTES',
};

async function schedule(app: App, appId: string, body = technical) {
  const res = await send(
    app,
    'POST',
    `/applications/${appId}/interviews`,
    body,
  );
  expect(res.status).toBe(201);
  return InterviewRoundViewSchema.parse(await res.json());
}

describe('rounds', () => {
  it('schedules a round with its zone and logs it on the application', async () => {
    const { app } = makeApp();
    const a = await application(app);
    const round = await schedule(app, a.id);

    expect(round).toMatchObject({
      status: 'scheduled',
      time_zone: 'America/Chicago',
      duration_minutes: 60,
    });
    const log = ActivityPageSchema.parse(
      await (await send(app, 'GET', `/applications/${a.id}/activity`)).json(),
    );
    expect(log.items[0]).toMatchObject({
      kind: 'interview_scheduled',
      round_id: round.id,
      interview_kind: 'technical',
    });
  });

  it('refuses a field for the people interviewing', async () => {
    const { app } = makeApp();
    const a = await application(app);
    const res = await send(app, 'POST', `/applications/${a.id}/interviews`, {
      ...technical,
      interviewer: 'Ana',
    });
    expect(res.status).toBe(400);
  });

  it('completes a round against its version, and refuses a stale edit', async () => {
    const { app } = makeApp();
    const a = await application(app);
    const round = await schedule(app, a.id);

    const done = await send(
      app,
      'PATCH',
      `/interviews/${round.id}`,
      { status: 'completed', reflection: 'Went well' },
      { 'if-match': '"v1"' },
    );
    expect(done.status).toBe(200);
    expect(InterviewRoundViewSchema.parse(await done.json()).status).toBe(
      'completed',
    );

    const stale = await send(
      app,
      'PATCH',
      `/interviews/${round.id}`,
      { title: 'x' },
      { 'if-match': '"v1"' },
    );
    expect(stale.status).toBe(412);
    const unconditioned = await send(app, 'PATCH', `/interviews/${round.id}`, {
      title: 'x',
    });
    expect(unconditioned.status).toBe(428);
  });

  it("treats another account's round and application as missing", async () => {
    const { app, appFor } = makeApp();
    const a = await application(app);
    const round = await schedule(app, a.id);
    const theirs = appFor('user-2');

    const attempts = await Promise.all([
      send(theirs, 'GET', `/applications/${a.id}/interviews`),
      send(theirs, 'POST', `/applications/${a.id}/interviews`, technical),
      send(theirs, 'GET', `/interviews/${round.id}`),
      send(theirs, 'GET', `/interviews/${round.id}/ics`),
      send(theirs, 'DELETE', `/interviews/${round.id}`),
    ]);
    expect(attempts.map((r) => r.status)).toEqual([404, 404, 404, 404, 404]);
  });

  it('downloads a calendar file without the prep notes', async () => {
    const { app } = makeApp();
    const a = await application(app);
    const round = await schedule(app, a.id);
    const res = await send(app, 'GET', `/interviews/${round.id}/ics`);
    expect(res.headers.get('content-type')).toContain('text/calendar');
    const text = await res.text();
    expect(text).toContain('DTSTART:20261020T150000Z');
    expect(text).toContain('Acme');
    expect(text).not.toContain('PREP-NOTES');
  });
});

describe('the schedule', () => {
  const window = '?from=2026-10-01T00:00:00.000Z&to=2026-11-01T00:00:00.000Z';

  it('holds rounds and deadlines of active applications, without prep notes', async () => {
    const { app } = makeApp();
    const a = await application(app, { deadline: '2026-10-24' });
    await schedule(app, a.id);
    const archived = await application(app, { company: 'Globex' });
    await schedule(app, archived.id);
    await send(app, 'PUT', `/applications/${archived.id}/archive`, {
      archived: true,
    });

    const res = await send(app, 'GET', `/schedule${window}`);
    const text = await res.text();
    const items = ScheduleItemSchema.array().parse(JSON.parse(text).items);

    expect(
      items.map((i) => [i.type, i.type === 'reminder' ? i.title : i.company]),
    ).toEqual([
      ['interview', 'Acme'],
      ['deadline', 'Acme'],
    ]);
    expect(text).not.toContain('PREP-NOTES');
  });

  it('refuses a window wider than 62 days', async () => {
    const { app } = makeApp();
    const res = await send(
      app,
      'GET',
      '/schedule?from=2026-10-01T00:00:00.000Z&to=2026-12-30T00:00:00.000Z',
    );
    expect(res.status).toBe(400);
  });

  it('deleting an application takes its rounds with it', async () => {
    const { app, interviewRoundStore } = makeApp();
    const a = await application(app);
    await schedule(app, a.id);
    await schedule(app, a.id, {
      ...technical,
      starts_at: '2026-10-22T15:00:00.000Z',
    });

    expect((await send(app, 'DELETE', `/applications/${a.id}`)).status).toBe(
      204,
    );
    expect(await interviewRoundStore.listAllForOwner('user-1')).toEqual([]);
    const res = await send(app, 'GET', `/schedule${window}`);
    expect((await res.json()).items).toEqual([]);
  });
});
