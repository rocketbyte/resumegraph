import { describe, expect, it } from 'vitest';
import {
  ApplicationViewSchema,
  ReminderViewSchema,
  type ApplicationStore,
  type UpNext,
} from '@resumegraph/core';
import { createApp } from '../app.js';
import { buildDeps } from '../composition.js';
import {
  createInMemoryApplicationStore,
  createInMemoryReminderStore,
} from '../dev/memory.js';
import { createTestMetering } from '../testing/in-memory-meter.js';

const DAY = 86_400_000;

function makeApp() {
  const metering = createTestMetering();
  const applicationStore = createInMemoryApplicationStore();
  const reminderStore = createInMemoryReminderStore();
  const appFor = (owner: string) =>
    createApp(
      buildDeps({
        applicationStore,
        reminderStore,
        meter: metering.meter,
        usageView: metering.usageView,
        owner: () => owner,
      }),
    );
  return { app: appFor('user-1'), appFor, applicationStore, reminderStore };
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

const today = () => new Date().toISOString().slice(0, 10);

async function application(app: App, body: Record<string, unknown> = {}) {
  const res = await send(app, 'POST', '/applications', {
    title: 'Data Analyst',
    company: 'Acme',
    stage: 'applied',
    ...body,
  });
  return ApplicationViewSchema.parse(await res.json());
}

/** Backdate an application's stage entry, as if it had sat quiet. */
async function quiet(store: ApplicationStore, id: string, days: number) {
  await store.mutate('user-1', id, (current) => ({
    next: {
      ...current,
      stage_history: current.stage_history.map((e) => ({
        ...e,
        at: new Date(Date.now() - days * DAY).toISOString(),
      })),
    },
  }));
}

describe('reminders', () => {
  it('keeps a day without a time, marks it done and snoozes it', async () => {
    const { app } = makeApp();
    const created = await send(app, 'POST', '/reminders', {
      title: 'Send portfolio link',
      due: { date: today() },
      time_zone: 'Europe/Berlin',
    });
    expect(created.status).toBe(201);
    const reminder = ReminderViewSchema.parse(await created.json());
    expect(reminder.due).toEqual({ date: today() });

    const snoozed = ReminderViewSchema.parse(
      await (
        await send(app, 'POST', `/reminders/${reminder.id}/snooze`, {
          days: 1,
          time_zone: 'UTC',
        })
      ).json(),
    );
    expect('date' in snoozed.due && snoozed.due.date > today()).toBe(true);

    const done = await send(app, 'POST', `/reminders/${reminder.id}/done`);
    expect(ReminderViewSchema.parse(await done.json()).status).toBe('done');
  });

  it("refuses another account's application and reminder", async () => {
    const { app, appFor } = makeApp();
    const a = await application(app);
    const theirs = appFor('user-2');
    const res = await send(theirs, 'POST', '/reminders', {
      title: 'x',
      application_id: a.id,
      due: { date: today() },
    });
    expect(res.status).toBe(404);
    const mine = ReminderViewSchema.parse(
      await (
        await send(app, 'POST', '/reminders', {
          title: 'x',
          due: { date: today() },
        })
      ).json(),
    );
    expect((await send(theirs, 'DELETE', `/reminders/${mine.id}`)).status).toBe(
      404,
    );
  });

  it('deleting an application deletes its reminders', async () => {
    const { app, reminderStore } = makeApp();
    const a = await application(app);
    await send(app, 'POST', '/reminders', {
      title: 'Follow up',
      application_id: a.id,
      due: { date: today() },
    });
    await send(app, 'DELETE', `/applications/${a.id}`);
    expect(await reminderStore.listAllForOwner('user-1')).toEqual([]);
  });
});

describe('suggestions', () => {
  it('suggests a follow-up for a quiet application, and accepting makes a reminder', async () => {
    const { app, applicationStore } = makeApp();
    const a = await application(app);
    await quiet(applicationStore, a.id, 8);

    const { items } = (await (
      await send(app, 'GET', '/suggestions?tz=UTC')
    ).json()) as { items: { key: string; kind: string }[] };
    expect(items.map((s) => s.kind)).toEqual(['follow_up']);

    const accepted = await send(app, 'POST', '/suggestions/accept', {
      key: items[0]?.key,
      time_zone: 'UTC',
      title: 'Escribir a Acme',
    });
    expect(accepted.status).toBe(201);
    const body = (await accepted.json()) as {
      reminder: { title: string; origin: string };
    };
    expect(body.reminder).toMatchObject({
      title: 'Escribir a Acme',
      origin: 'suggestion',
    });
    const again = (await (
      await send(app, 'GET', '/suggestions?tz=UTC')
    ).json()) as { items: unknown[] };
    expect(again.items).toEqual([]);
  });

  it('a dismissal lasts for the occasion', async () => {
    const { app, applicationStore } = makeApp();
    const a = await application(app);
    await quiet(applicationStore, a.id, 8);
    const { items } = (await (
      await send(app, 'GET', '/suggestions?tz=UTC')
    ).json()) as { items: { key: string }[] };

    expect(
      (await send(app, 'POST', '/suggestions/dismiss', { key: items[0]?.key }))
        .status,
    ).toBe(204);
    const after = (await (
      await send(app, 'GET', '/suggestions?tz=UTC')
    ).json()) as { items: unknown[] };
    expect(after.items).toEqual([]);
  });

  it('closing out moves a month-quiet application to No response', async () => {
    const { app, applicationStore } = makeApp();
    const a = await application(app);
    await quiet(applicationStore, a.id, 31);
    const { items } = (await (
      await send(app, 'GET', '/suggestions?tz=UTC')
    ).json()) as { items: { key: string; kind: string }[] };
    expect(items[0]?.kind).toBe('close_out');

    const res = await send(app, 'POST', '/suggestions/accept', {
      key: items[0]?.key,
    });
    const body = (await res.json()) as { application: { stage: string } };
    expect(body.application.stage).toBe('no_response');
  });
});

describe('Up next', () => {
  it('counts what is overdue and due today, and how many applications are open', async () => {
    const { app, applicationStore } = makeApp();
    const a = await application(app);
    await quiet(applicationStore, a.id, 8);
    await send(app, 'POST', '/reminders', {
      title: 'Yesterday',
      due: { date: new Date(Date.now() - DAY).toISOString().slice(0, 10) },
    });
    await send(app, 'POST', '/reminders', {
      title: 'Today',
      due: { date: today() },
    });

    const up = (await (
      await send(app, 'GET', '/up-next?tz=UTC')
    ).json()) as UpNext;
    expect(up.counts).toEqual({ overdue: 1, today: 2 });
    expect(up.active_applications).toBe(1);
  });
});
