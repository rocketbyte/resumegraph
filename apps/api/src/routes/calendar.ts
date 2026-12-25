import { Hono } from 'hono';
import {
  CalendarConnectRequestSchema,
  CalendarNotConfiguredError,
  toInterviewRoundView,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';
import { invalidRequest, notFound, readBody, taggedJson } from './http.js';

/**
 * Connecting a Google calendar, syncing it, and deciding on what it suggests
 * (`google-calendar-sync`, #177). Free on every plan: no allowance, no model
 * call. Accounts only — none of these is a guest route.
 */
export function calendarRoutes(deps: ApiDeps): Hono {
  const r = new Hono();
  const configured = () => {
    if (!deps.calendarSync) throw new CalendarNotConfiguredError();
    return deps.calendarSync;
  };

  r.get('/calendar/google', async (c) => {
    const owner = await deps.owner(c);
    return c.json(
      deps.calendarSync
        ? await deps.calendarSync.status(owner)
        : { state: 'unavailable' },
    );
  });

  r.post('/calendar/google/authorize', async (c) => {
    const owner = await deps.owner(c);
    const calendar = configured();
    await deps.rateLimit(owner, 'calendar_connect');
    return c.json({ url: await calendar.authorize(owner) });
  });

  /* Google returns to the web app, which posts the code here with the owner's
     own sign-in: a callback on the API would not know who is asking. */
  r.post('/calendar/google/connect', async (c) => {
    const owner = await deps.owner(c);
    const calendar = configured();
    await deps.rateLimit(owner, 'calendar_connect');
    const parsed = await readBody(c, CalendarConnectRequestSchema);
    if (!parsed.success) return invalidRequest(c, parsed.error);
    await calendar.connect(owner, parsed.data);
    return c.json(await calendar.status(owner));
  });

  r.post('/calendar/google/sync', async (c) => {
    const owner = await deps.owner(c);
    const calendar = configured();
    await deps.rateLimit(owner, 'calendar_sync');
    await calendar.sync(owner);
    return c.json(await calendar.status(owner));
  });

  r.delete('/calendar/google', async (c) => {
    const owner = await deps.owner(c);
    await configured().disconnect(owner);
    return c.body(null, 204);
  });

  r.post('/calendar/suggestions/:id/accept', async (c) => {
    const owner = await deps.owner(c);
    const round = await configured().accept(owner, c.req.param('id'));
    if (!round) return notFound(c);
    c.header('Location', `/interviews/${round.id}`);
    return taggedJson(c, round.version, toInterviewRoundView(round), 201);
  });

  r.delete('/calendar/suggestions/:id', async (c) => {
    const owner = await deps.owner(c);
    const dismissed = await configured().dismiss(owner, c.req.param('id'));
    return dismissed ? c.json(dismissed) : notFound(c);
  });

  return r;
}

/**
 * Google's notifications. They say only that something changed, and are
 * believed only when the channel and its secret match a connection. Every
 * request gets the same answer, so it tells a stranger nothing.
 */
export function calendarWebhookRoutes(deps: ApiDeps): Hono {
  const r = new Hono();
  r.post('/webhooks/google-calendar', async (c) => {
    const channel = c.req.header('x-goog-channel-id');
    const token = c.req.header('x-goog-channel-token');
    /* `sync` only announces that the channel is open. */
    const changed = c.req.header('x-goog-resource-state') !== 'sync';
    if (deps.calendarSync && channel && token && changed) {
      await deps.calendarSync.notified(channel, token);
    }
    return c.body(null, 204);
  });
  return r;
}
