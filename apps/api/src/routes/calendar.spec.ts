import { randomBytes } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ActivityPageSchema,
  ApplicationViewSchema,
  CalendarStatusSchema,
  InterviewRoundViewSchema,
  PersonalDataExportSchema,
  ScheduleItemSchema,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryGoogle,
  type WireEvent,
} from '../testing/in-memory-google.js';

/* Every scenario goes through the routes, against one in-memory Google. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const WEBHOOK = 'https://api.example.com/webhooks/google-calendar';

function setup() {
  const google = createInMemoryGoogle();
  let owner = 'ana';
  let anonymous = false;
  const deps = buildDeps({
    identity: () => ({
      uid: owner,
      auth_time: Math.floor(Date.now() / 1000),
      ...(anonymous && { sign_in_provider: 'anonymous' }),
    }),
    googleCalendar: {
      clientId: 'client-1',
      clientSecret: 'client-secret',
      tokenKey: `1:${randomBytes(32).toString('base64')}`,
      appUrl: 'https://app.example.com',
      webhookUrl: WEBHOOK,
      fetch: google.fetch,
    },
  });
  const app = createApp(deps);
  const send = (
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
  const status = async () =>
    CalendarStatusSchema.parse(
      await (await send('GET', '/calendar/google')).json(),
    );
  const begin = async () => {
    const res = await send('POST', '/calendar/google/authorize');
    return ((await res.json()) as { url: string }).url;
  };
  const connect = async () => {
    const res = await send(
      'POST',
      '/calendar/google/connect',
      google.consent(await begin()),
    );
    expect(res.status).toBe(200);
    await sync();
  };
  const sync = async () => {
    const res = await send('POST', '/calendar/google/sync');
    expect(res.status).toBe(200);
  };
  const schedule = async () => {
    const from = new Date(Date.now() - DAY).toISOString();
    const to = new Date(Date.now() + 60 * DAY).toISOString();
    const res = await send('GET', `/schedule?from=${from}&to=${to}`);
    return ScheduleItemSchema.array().parse((await res.json()).items);
  };
  const suggestions = async () =>
    (await schedule()).filter((i) => i.type === 'suggestion');
  const application = async () =>
    ApplicationViewSchema.parse(
      await (
        await send('POST', '/applications', {
          title: 'Data Analyst',
          company: 'Acme',
        })
      ).json(),
    );
  const round = async (id: string) =>
    InterviewRoundViewSchema.parse(
      await (await send('GET', `/interviews/${id}`)).json(),
    );
  const patch = async (id: string, body: unknown) =>
    send('PATCH', `/interviews/${id}`, body, {
      'if-match': `"v${(await round(id)).version}"`,
    });
  const add = async (suggestionId: string) => {
    const res = await send(
      'POST',
      `/calendar/suggestions/${suggestionId}/accept`,
    );
    expect(res.status).toBe(201);
    return InterviewRoundViewSchema.parse(await res.json());
  };
  /** Schedule an interview inside the app. */
  const plan = async (body: Record<string, unknown> = {}) => {
    const { id } = await application();
    const res = await send('POST', `/applications/${id}/interviews`, {
      kind: 'technical',
      starts_at: at(3 * DAY),
      time_zone: 'America/Santo_Domingo',
      duration_minutes: 60,
      prep_notes: 'PREP-NOTES',
      ...body,
    });
    expect(res.status).toBe(201);
    return InterviewRoundViewSchema.parse(await res.json());
  };
  const activity = async (id: string) =>
    ActivityPageSchema.parse(
      await (await send('GET', `/applications/${id}/activity`)).json(),
    ).items.map((e) => e.kind);
  return {
    google,
    deps,
    send,
    status,
    begin,
    connect,
    sync,
    schedule,
    suggestions,
    application,
    round,
    patch,
    add,
    plan,
    activity,
    as(uid: string, guest = false) {
      owner = uid;
      anonymous = guest;
    },
  };
}

const at = (ms: number) => new Date(Date.now() + ms).toISOString();

/** An invitation from a recruiter, two days from now. */
const invite = (over: Partial<WireEvent> = {}, starts = 2 * DAY) => ({
  id: 'invite1',
  summary: 'Interview with Globex',
  description: 'DESCRIPTION',
  location: 'Main St 1',
  hangoutLink: 'https://meet.google.com/abc',
  start: { dateTime: at(starts), timeZone: 'America/Chicago' },
  end: { dateTime: at(starts + HOUR), timeZone: 'America/Chicago' },
  organizer: { email: 'recruiter@globex.com' },
  attendees: [
    { email: 'recruiter@globex.com' },
    { email: 'ana@example.com', self: true, responseStatus: 'needsAction' },
  ],
  ...over,
});

beforeEach(() => {
  vi.stubEnv('CVGS_STORE', 'memory');
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-11-02T12:00:00Z') });
  vi.spyOn(console, 'info').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const later = (ms: number) => vi.setSystemTime(Date.now() + ms);

describe('connecting', () => {
  it('asks only for the owner’s events, and names the calendar once connected', async () => {
    const t = setup();
    expect(await t.status()).toEqual({ state: 'disconnected' });

    const url = new URL(await t.begin());
    expect(url.searchParams.get('scope')).toBe(
      'https://www.googleapis.com/auth/calendar.events.owned',
    );
    await t.connect();
    expect(await t.status()).toMatchObject({
      state: 'connected',
      calendar_name: 'ana@example.com',
      stale: false,
    });
  });

  it('refuses a state from another account, a used one and an old one', async () => {
    const t = setup();
    const answer = t.google.consent(await t.begin());
    const post = () => t.send('POST', '/calendar/google/connect', answer);

    t.as('eva');
    await t.begin();
    expect((await post()).status).toBe(400);
    expect(await t.status()).toEqual({ state: 'disconnected' });

    t.as('ana');
    later(11 * MINUTE);
    expect((await post()).status).toBe(400);
    expect((await post()).status).toBe(400);
    expect(await t.status()).toEqual({ state: 'disconnected' });
  });

  it('connects nothing when the calendar permission was left unticked', async () => {
    const t = setup();
    t.google.grant('openid');
    const res = await t.send(
      'POST',
      '/calendar/google/connect',
      t.google.consent(await t.begin()),
    );
    expect([res.status, await res.json()]).toEqual([
      400,
      { error: 'access_not_granted' },
    ]);
    expect(await t.status()).toEqual({ state: 'disconnected' });
    expect(t.google.refreshTokens.size).toBe(0);
  });

  it('is closed to guests', async () => {
    const t = setup();
    t.as('guest', true);
    expect((await t.send('POST', '/calendar/google/authorize')).status).toBe(
      403,
    );
  });

  it('never answers with a credential, and stores none in the clear', async () => {
    const t = setup();
    await t.connect();
    const [refresh] = t.google.refreshTokens;
    const stored = await t.deps.calendarConnectionStore.get('ana');
    expect(stored?.credential).toBeDefined();

    const exported = await (await t.send('GET', '/me/export')).text();
    expect(
      PersonalDataExportSchema.parse(JSON.parse(exported)).google_calendar,
    ).toMatchObject({ calendar_name: 'ana@example.com', state: 'connected' });
    const read = JSON.stringify(await t.status());
    for (const text of [exported, read, JSON.stringify(stored)]) {
      expect(text).not.toContain(refresh);
    }
    for (const text of [exported, read]) {
      expect(text).not.toContain(stored?.credential as string);
    }
  });
});

describe('suggestions', () => {
  it('offers what may be an interview, without guests or description', async () => {
    const t = setup();
    t.google.put(invite());
    t.google.put(
      invite({
        id: 'allday',
        start: { date: '2026-11-05' },
        end: { date: '2026-11-06' },
      }),
    );
    t.google.put(invite({ id: 'focus', eventType: 'focusTime' }));
    t.google.put(
      invite({
        id: 'no',
        attendees: [{ self: true, responseStatus: 'declined' }],
      }),
    );
    await t.connect();

    expect(await t.suggestions()).toEqual([
      expect.objectContaining({
        title: 'Interview with Globex',
        time_zone: 'America/Chicago',
        meeting_url: 'https://meet.google.com/abc',
        repeats: false,
      }),
    ]);
    expect(await t.status()).toMatchObject({ suggestions: 1 });
    const stored = JSON.stringify(
      await t.deps.calendarSuggestionStore.listAllForOwner('ana'),
    );
    expect(stored).not.toMatch(/recruiter|DESCRIPTION/);
  });

  it('follows the event, and goes when it is deleted', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    t.google.put(invite({}, 3 * DAY));
    await t.sync();
    expect(await t.suggestions()).toMatchObject([{ starts_at: at(3 * DAY) }]);
    t.google.remove('invite1');
    await t.sync();
    expect(await t.suggestions()).toEqual([]);
  });

  it('adds one once, attaches its application later, and records it there', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    const [s] = await t.suggestions();
    const added = await t.add(s.id);
    expect((await t.add(s.id)).id).toBe(added.id);
    expect(added).toMatchObject({
      kind: 'other',
      title: 'Interview with Globex',
      google: { managed: true },
    });
    expect(added.application_id).toBeUndefined();
    expect(await t.schedule()).toEqual([
      expect.objectContaining({
        type: 'interview',
        title: 'Interview with Globex',
      }),
    ]);

    const { id } = await t.application();
    expect((await t.patch(added.id, { application_id: id })).status).toBe(200);
    expect(await t.activity(id)).toContain('interview_scheduled');
    const again = await t.patch(added.id, { application_id: id });
    expect(again.status).toBe(409);
  });

  it('keeps a dismissed event away, even after a full read', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    const [s] = await t.suggestions();
    await t.send('DELETE', `/calendar/suggestions/${s.id}`);
    t.google.expireSync();
    t.google.put(invite({ summary: 'Changed' }));
    await t.sync();

    expect(await t.suggestions()).toEqual([]);
    expect(t.google.get('invite1')?.status).toBe('confirmed');
    const conn = await t.deps.calendarConnectionStore.get('ana');
    expect(JSON.stringify(conn?.markers)).not.toContain('invite1');

    /* Its day passes, and only then is it moved to a later one. */
    later(3 * DAY);
    await t.sync();
    t.google.put(invite({}, 4 * DAY));
    await t.sync();
    expect(await t.suggestions()).toEqual([]);
  });

  it('gives one added during a sync what that sync had just read', async () => {
    const t = setup();
    t.google.put(invite());
    t.google.put(invite({ id: 'other' }, 4 * DAY));
    await t.connect();
    const [s, other] = await t.suggestions();
    await t.add(other.id);

    t.google.put(invite({}, 5 * DAY));
    t.google.remove('other');
    let id = '';
    t.google.during('/other', async () => {
      id = (await t.add(s.id)).id;
    });
    await t.sync();
    expect(await t.round(id)).toMatchObject({ starts_at: at(5 * DAY) });
    expect(await t.suggestions()).toEqual([]);
  });

  it('dismisses every occurrence of a repeating event', async () => {
    const t = setup();
    for (const [i, day] of [2, 9, 16].entries()) {
      t.google.put(
        invite({ id: `weekly_${i}`, recurringEventId: 'weekly' }, day * DAY),
      );
    }
    await t.connect();
    const [s] = await t.suggestions();
    expect(s).toMatchObject({ repeats: true });
    const res = await t.send('DELETE', `/calendar/suggestions/${s.id}`);
    expect(await res.json()).toEqual({ removed: 3 });
    t.google.put(
      invite({ id: 'weekly_3', recurringEventId: 'weekly' }, 23 * DAY),
    );
    await t.sync();
    expect(await t.suggestions()).toEqual([]);
  });
});

describe('from the app to Google', () => {
  it('creates, moves and removes the event, sending no notes and emailing nobody', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    expect(made.google).toMatchObject({ managed: false });
    const [event] = t.google.live();
    expect(event).toMatchObject({
      summary: 'Technical interview — Acme',
      start: { dateTime: at(3 * DAY) },
    });
    expect(event.description).toContain('Data Analyst at Acme');
    expect(JSON.stringify(event)).not.toContain('PREP-NOTES');

    await t.patch(made.id, { starts_at: at(4 * DAY) });
    expect(t.google.get(event.id)?.start?.dateTime).toBe(at(4 * DAY));
    /* Its own writes come back as nothing: no suggestion, no new version. */
    const { version } = await t.round(made.id);
    await t.sync();
    expect((await t.round(made.id)).version).toBe(version);
    expect(await t.suggestions()).toEqual([]);

    await t.patch(made.id, { status: 'cancelled' });
    expect(t.google.live()).toEqual([]);
    await t.patch(made.id, { status: 'scheduled' });
    expect(t.google.live()).toHaveLength(1);
    await t.send('DELETE', `/applications/${made.application_id}`);
    expect(t.google.live()).toEqual([]);

    const writes = t.google.requests.filter(
      (r) => r.method !== 'GET' && !/watch|stop/.test(r.url.pathname),
    );
    expect(writes.length).toBeGreaterThan(4);
    expect(
      writes.every((r) => r.url.searchParams.get('sendUpdates') === 'none'),
    ).toBe(true);
  });

  it('leaves alone what the owner changed in Google and the app did not', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    const [event] = t.google.live();
    t.google.put({
      ...event,
      description: 'MY OWN NOTES',
      start: { date: '2026-11-05' },
      end: { date: '2026-11-06' },
      updated: undefined,
    });
    expect((await t.patch(made.id, { location: 'Room 9' })).status).toBe(200);
    expect(t.google.get(event.id)).toMatchObject({
      location: 'Room 9',
      description: 'MY OWN NOTES',
      start: { date: '2026-11-05' },
    });
    expect(await t.round(made.id)).toMatchObject({ starts_at: at(3 * DAY) });
    expect(await t.deps.calendarConnectionStore.listJobs('ana')).toEqual([]);

    /* A new time is the owner's word again. */
    await t.patch(made.id, { starts_at: at(6 * DAY) });
    expect(t.google.get(event.id)?.start).toMatchObject({
      dateTime: at(6 * DAY),
      date: null,
    });
  });

  it('puts back nothing the owner changed in Google on a completed round', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    const [event] = t.google.live();
    await t.patch(made.id, { status: 'completed' });
    later(MINUTE);
    t.google.put({ ...event, summary: 'MY TITLE', updated: undefined });
    await t.patch(made.id, { location: 'Room 9' });
    await t.patch(made.id, { location: 'Room 10' });
    expect(t.google.get(event.id)).toMatchObject({
      summary: 'MY TITLE',
      location: 'Room 10',
    });
  });

  it('removes on reconnecting what was cancelled while disconnected', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    await t.send('DELETE', '/calendar/google');
    await t.patch(made.id, { status: 'cancelled' });
    expect(t.google.live()).toHaveLength(1);
    await t.connect();
    expect(t.google.live()).toEqual([]);
  });

  it('sends the interviews scheduled before connecting', async () => {
    const t = setup();
    await t.plan();
    await t.connect();
    expect(t.google.live()).toHaveLength(1);
  });

  it('saves while Google is down, and retries into one event', async () => {
    const t = setup();
    await t.connect();
    t.google.setDown(true);
    const made = await t.plan();
    await t.patch(made.id, { duration_minutes: 45 });
    expect(t.google.live()).toEqual([]);

    await t.deps.calendarSync?.sweep();
    t.google.setDown(false);
    later(HOUR);
    await t.deps.calendarSync?.sweep();
    await t.deps.calendarSync?.sweep();
    expect(t.google.live()).toHaveLength(1);
    expect((await t.round(made.id)).google?.url).toBeDefined();
    expect(await t.deps.calendarConnectionStore.listJobs('ana')).toEqual([]);
  });
});

describe('from Google to the app', () => {
  it('moves an added interview and keeps what is the app’s', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    const added = await t.add((await t.suggestions())[0].id);
    const { id } = await t.application();
    await t.patch(added.id, {
      application_id: id,
      kind: 'final',
      prep_notes: 'MINE',
    });
    t.google.put(invite({}, 5 * DAY));
    await t.sync();
    expect(await t.round(added.id)).toMatchObject({
      starts_at: at(5 * DAY),
      application_id: id,
      kind: 'final',
      prep_notes: 'MINE',
    });
    expect(await t.activity(id)).toContain('interview_rescheduled');

    t.google.remove('invite1');
    await t.sync();
    expect(await t.round(added.id)).toMatchObject({
      status: 'cancelled',
      prep_notes: 'MINE',
    });

    /* The deletion is undone in Google. */
    later(MINUTE);
    t.google.put(invite({}, 5 * DAY));
    await t.sync();
    expect(await t.round(added.id)).toMatchObject({
      status: 'scheduled',
      google: { managed: true },
    });
  });

  it('does not change what someone else organizes, and leaves it in Google', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    const added = await t.add((await t.suggestions())[0].id);
    const before = t.google.get('invite1')?.etag;

    const moved = await t.patch(added.id, { starts_at: at(6 * DAY) });
    expect([moved.status, await moved.json()]).toEqual([
      409,
      { error: 'managed_in_google' },
    ]);
    await t.send('DELETE', `/interviews/${added.id}`);
    t.google.expireSync();
    await t.sync();
    expect(t.google.get('invite1')?.etag).toBe(before);
    expect(await t.schedule()).toEqual([]);
  });

  it('keeps both changes when each side changed something else', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    const [event] = t.google.live();
    t.google.put({
      ...event,
      start: { dateTime: at(7 * DAY) },
      end: { dateTime: at(7 * DAY + HOUR) },
      updated: undefined,
    });
    await t.patch(made.id, { location: 'Room 9' });
    expect(t.google.get(event.id)).toMatchObject({
      location: 'Room 9',
      start: { dateTime: at(7 * DAY) },
    });
    expect(await t.round(made.id)).toMatchObject({
      location: 'Room 9',
      starts_at: at(7 * DAY),
    });
  });

  it('starts over when the position is refused, losing and repeating nothing', async () => {
    const t = setup();
    t.google.put(invite());
    t.google.put(invite({ id: 'other' }, 4 * DAY));
    t.google.put(invite({ id: 'third' }, 5 * DAY));
    await t.connect();
    const added = await t.add((await t.suggestions())[0].id);
    t.google.expireSync();
    await t.sync();
    expect((await t.schedule()).map((i) => i.type)).toEqual([
      'interview',
      'suggestion',
      'suggestion',
    ]);
    expect((await t.round(added.id)).status).toBe('scheduled');
  });
});

describe('staying in step', () => {
  const notify = (
    t: ReturnType<typeof setup>,
    channel: string,
    token: string,
  ) =>
    t.send('POST', '/webhooks/google-calendar', undefined, {
      'x-goog-channel-id': channel,
      'x-goog-channel-token': token,
      'x-goog-resource-state': 'exists',
    });

  it('reads on a genuine notification, and starts nothing on a forged one', async () => {
    const t = setup();
    await t.connect();
    const [[channel, { token, address }]] = [...t.google.channels];
    expect(address).toBe(WEBHOOK);
    t.google.put(invite());
    const before = t.google.requests.length;

    const forged = [
      await notify(t, channel, 'wrong'),
      await notify(t, 'unknown', token),
      await t.send('POST', '/webhooks/google-calendar'),
    ];
    expect(t.google.requests).toHaveLength(before);
    const genuine = await notify(t, channel, token);
    expect(await t.suggestions()).toHaveLength(1);
    for (const res of [...forged, genuine]) {
      expect([res.status, await res.text()]).toEqual([204, '']);
    }
  });

  it('checks every six hours, and replaces its notifications before they end', async () => {
    const t = setup();
    await t.connect();
    const [first] = t.google.channels.keys();
    t.google.put(invite());
    later(5 * HOUR);
    await t.deps.calendarSync?.sweep();
    expect(await t.suggestions()).toEqual([]);
    later(HOUR + MINUTE);
    await t.deps.calendarSync?.sweep();
    expect(await t.suggestions()).toHaveLength(1);

    later(6 * DAY);
    await t.deps.calendarSync?.sweep();
    expect(t.google.channels.size).toBe(1);
    expect(t.google.channels.has(first)).toBe(false);
  });

  it('asks to reconnect when access is withdrawn, then sends what waited', async () => {
    const t = setup();
    t.google.put(invite());
    t.google.put(invite({ id: 'other' }, 4 * DAY));
    await t.connect();
    const [s, dismissed] = await t.suggestions();
    const added = await t.add(s.id);
    await t.send('DELETE', `/calendar/suggestions/${dismissed.id}`);

    t.google.withdraw();
    await t.sync();
    expect(await t.status()).toMatchObject({ state: 'needs_reconnect' });
    const made = await t.plan();
    expect(made.google).toBeUndefined();

    await t.connect();
    expect(await t.suggestions()).toEqual([]);
    expect((await t.round(added.id)).status).toBe('scheduled');
    expect((await t.round(made.id)).google).toBeDefined();
  });
});

describe('reconnecting', () => {
  it('cancels nothing when it is another account with a calendar of that name', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    t.google.switchAccount();
    await t.connect();
    expect((await t.round(made.id)).status).toBe('scheduled');
    expect(t.google.live()).toHaveLength(1);
  });

  it('knows its calendar under a new name', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    await t.plan();
    const [s] = await t.suggestions();
    await t.send('DELETE', `/calendar/suggestions/${s.id}`);
    t.google.withdraw();
    t.google.rename('Work');
    await t.connect();
    expect(await t.status()).toMatchObject({ calendar_name: 'Work' });
    expect(await t.suggestions()).toEqual([]);
    expect(t.google.live()).toHaveLength(2);
  });

  it('is asked for when the key of the stored access is taken away', async () => {
    const t = setup();
    await t.connect();
    const conn = await t.deps.calendarConnectionStore.get('ana');
    const next = setup();
    await next.deps.calendarConnectionStore.update('ana', () => ({
      ...(conn as NonNullable<typeof conn>),
      credential: conn?.credential?.replace(/^1\./, '0.'),
    }));
    await next.sync();
    expect(await next.status()).toMatchObject({ state: 'needs_reconnect' });
  });
});

describe('leaving', () => {
  it('forgets a change that was still being sent, so another account cancels nothing', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    const [event] = t.google.live();
    t.google.during(`/${event.id}`, async () =>
      t.send('DELETE', '/calendar/google'),
    );
    await t.patch(made.id, { location: 'Room 9' });
    expect(await t.round(made.id)).not.toHaveProperty('google');

    t.google.switchAccount();
    await t.connect();
    expect((await t.round(made.id)).status).toBe('scheduled');
    expect(t.google.live()).toHaveLength(1);
  });

  it('keeps nothing a sync was still reading when the owner disconnected', async () => {
    const t = setup();
    await t.connect();
    const made = await t.plan();
    for (const n of [1, 2, 3]) t.google.put(invite({ id: `e${n}` }, n * DAY));
    t.google.during('/events', async () =>
      t.send('DELETE', '/calendar/google'),
    );
    await t.send('POST', '/calendar/google/sync');
    expect(await t.deps.calendarSuggestionStore.listAllForOwner('ana')).toEqual(
      [],
    );
    expect(await t.round(made.id)).not.toHaveProperty('google');
  });

  it('disconnects even when Google is down, and keeps the owner’s events', async () => {
    const t = setup();
    t.google.put(invite());
    t.google.put(invite({ id: 'other' }, 4 * DAY));
    await t.connect();
    const added = await t.add((await t.suggestions())[0].id);
    await t.plan();
    t.google.setDown(true);

    expect((await t.send('DELETE', '/calendar/google')).status).toBe(204);
    t.google.setDown(false);
    expect(await t.status()).toEqual({ state: 'disconnected' });
    expect(await t.suggestions()).toEqual([]);
    expect((await t.schedule()).map((i) => i.type)).toEqual([
      'interview',
      'interview',
    ]);
    expect(await t.round(added.id)).not.toHaveProperty('google');

    /* The same calendar again: recognised, not repeated. */
    await t.connect();
    expect(t.google.live()).toHaveLength(3);
    expect(await t.suggestions()).toHaveLength(1);
    expect((await t.round(added.id)).google).toBeDefined();
  });

  it('withdraws the access and erases everything with the account', async () => {
    const t = setup();
    t.google.put(invite());
    await t.connect();
    expect((await t.send('DELETE', '/me')).status).toBeLessThan(300);
    expect(t.google.refreshTokens.size).toBe(0);
    expect(t.google.channels.size).toBe(0);
    expect(await t.deps.calendarConnectionStore.get('ana')).toBeNull();
    expect(await t.deps.calendarSuggestionStore.listAllForOwner('ana')).toEqual(
      [],
    );
  });
});

it('shows nothing of the feature while it is not configured', async () => {
  const app = createApp(buildDeps({ owner: () => 'ana' }));
  const res = await app.request('/calendar/google');
  expect(await res.json()).toEqual({ state: 'unavailable' });
  const post = await app.request('/calendar/google/authorize', {
    method: 'POST',
  });
  expect(post.status).toBe(503);
});
