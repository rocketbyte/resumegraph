import { randomUUID } from 'node:crypto';
import { Hono, type Context } from 'hono';
import {
  ApplicationLimitError,
  ApplicationVersionConflictError,
  INTERVIEW_LIMITS,
  InterviewRoundPatchSchema,
  NewInterviewRoundSchema,
  ScheduleQuerySchema,
  ManagedInGoogleError,
  RoundAlreadyAttachedError,
  applyRoundPatch,
  changesManagedField,
  noteEdits,
  toSuggestionView,
  newInterviewRound,
  scheduleItemOf,
  toIcs,
  toInterviewRoundView,
  type InterviewRound,
  type ScheduleItem,
} from '@resumegraph/core';
import { logRoundEvent, type RoundEvent } from '../calendar/round-activity.js';
import { NO_OUTBOX } from '../calendar/sync.js';
import type { ApiDeps } from '../composition.js';
import { allApplications } from './application-links.js';
import {
  invalidRequest,
  readBody,
  notFound,
  taggedJson,
  ifMatchVersion,
} from './http.js';

/**
 * Interview rounds on an application, and the schedule across all of them
 * (`interview-schedule`, #126). Free on every plan, like the tracker: no
 * allowance, no model call.
 */
export function interviewRoutes(deps: ApiDeps): Hono {
  const r = new Hono();
  const rounds = deps.interviewRoundStore;
  const applications = deps.applicationStore;
  const appUrl = (process.env['CVGS_APP_URL'] ?? '').replace(/\/$/, '');

  const withEtag = (
    c: Context,
    round: InterviewRound,
    status: 200 | 201 = 200,
  ) => taggedJson(c, round.version, toInterviewRoundView(round), status);

  const logEvent = (owner: string, round: InterviewRound, kind: RoundEvent) =>
    logRoundEvent(applications, owner, round, kind);
  /** Carries a change to the owner's Google calendar, when one is connected (#177). */
  const outboxFor = async (owner: string) =>
    deps.calendarSync ? deps.calendarSync.outbox(owner) : NO_OUTBOX;

  r.get('/applications/:id/interviews', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    if (!(await applications.get(owner, id))) return notFound(c);
    const list = await rounds.listForApplication(owner, id);
    return c.json(list.map(toInterviewRoundView));
  });

  r.post('/applications/:id/interviews', async (c) => {
    const owner = await deps.owner(c);
    const id = c.req.param('id');
    const parsed = await readBody(c, NewInterviewRoundSchema, {});
    if (!parsed.success) return invalidRequest(c, parsed.error);
    if (!(await applications.get(owner, id))) return notFound(c);
    const existing = await rounds.listForApplication(owner, id);
    if (existing.length >= INTERVIEW_LIMITS.perApplication) {
      throw new ApplicationLimitError('interviews');
    }
    const round = newInterviewRound(
      parsed.data,
      { id: randomUUID(), owner_id: owner, application_id: id },
      new Date(),
    );
    const outbox = await outboxFor(owner);
    await rounds.create(round, outbox.created(round));
    /* The application went between the read and the write: take the round back. */
    if (!(await logEvent(owner, round, 'interview_scheduled'))) {
      await rounds.remove(owner, round.id, outbox.removed);
      await outbox.flush();
      return notFound(c);
    }
    await outbox.flush();
    c.header('Location', `/interviews/${round.id}`);
    return withEtag(c, (await rounds.get(owner, round.id)) ?? round, 201);
  });

  r.get('/interviews/:id', async (c) => {
    const owner = await deps.owner(c);
    const round = await rounds.get(owner, c.req.param('id'));
    return round ? withEtag(c, round) : notFound(c);
  });

  r.patch('/interviews/:id', async (c) => {
    const owner = await deps.owner(c);
    const expected = ifMatchVersion(c);
    if (expected instanceof Response) return expected;
    const parsed = await readBody(c, InterviewRoundPatchSchema, {});
    if (!parsed.success) return invalidRequest(c, parsed.error);

    /* An event added from Google is given its application here (#177). */
    const attaching = parsed.data.application_id;
    if (attaching) {
      if (!(await applications.get(owner, attaching))) return notFound(c);
      const existing = await rounds.listForApplication(owner, attaching);
      if (existing.length >= INTERVIEW_LIMITS.perApplication) {
        throw new ApplicationLimitError('interviews');
      }
    }

    let events: RoundEvent[] = [];
    const outbox = await outboxFor(owner);
    const updated = await rounds.update(
      owner,
      c.req.param('id'),
      (current) => {
        events = [];
        if (expected !== current.version) {
          throw new ApplicationVersionConflictError(current.version);
        }
        if (Object.keys(parsed.data).length === 0) return 'unchanged';
        if (attaching && current.application_id) {
          throw new RoundAlreadyAttachedError();
        }
        if (changesManagedField(current, parsed.data)) {
          throw new ManagedInGoogleError();
        }
        const now = new Date();
        const { next, change } = applyRoundPatch(current, parsed.data, now);
        events = [
          ...(attaching ? (['interview_scheduled'] as const) : []),
          ...(change ? [change] : []),
        ];
        return noteEdits(current, next, now);
      },
      outbox.changed,
    );
    if (!updated) return notFound(c);
    for (const event of events) {
      await logEvent(owner, updated, event).catch((error: unknown) =>
        deps.reportFailure(error, {
          process: 'request',
          step: 'interview_activity',
          subjectId: updated.id,
          ownerId: owner,
        }),
      );
    }
    await outbox.flush();
    return withEtag(c, (await rounds.get(owner, updated.id)) ?? updated);
  });

  r.delete('/interviews/:id', async (c) => {
    const owner = await deps.owner(c);
    const outbox = await outboxFor(owner);
    const removed = await rounds.remove(
      owner,
      c.req.param('id'),
      outbox.removed,
    );
    await outbox.flush();
    return removed ? c.body(null, 204) : notFound(c);
  });

  /* Built on request and never stored; no prep notes or reflection in it. */
  r.get('/interviews/:id/ics', async (c) => {
    const owner = await deps.owner(c);
    const round = await rounds.get(owner, c.req.param('id'));
    if (!round) return notFound(c);
    const app = round.application_id
      ? await applications.get(owner, round.application_id)
      : null;
    if (round.application_id && !app) return notFound(c);
    const body = toIcs(
      toInterviewRoundView(round),
      app,
      app
        ? `${appUrl}/applications/${encodeURIComponent(app.id)}?tab=interviews`
        : `${appUrl}/calendar`,
    );
    return c.body(body, 200, {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="interview-${round.id}.ics"`,
      'cache-control': 'no-store',
    });
  });

  /* Rounds and deadlines across active applications, events with none, and what
     Google suggests: summaries only. */
  r.get('/schedule', async (c) => {
    const owner = await deps.owner(c);
    const query = ScheduleQuerySchema.safeParse(c.req.query());
    if (!query.success) return invalidRequest(c, query.error);
    const { from, to } = query.data;
    const [inWindow, apps, due, suggested] = await Promise.all([
      rounds.listInWindow(owner, from, to),
      allApplications(deps, owner),
      deps.reminderStore.listInWindow(owner, from, to),
      deps.calendarSync
        ? deps.calendarSuggestionStore.listInWindow(owner, from, to)
        : [],
    ]);
    const active = new Map(
      apps.filter((a) => !a.archived).map((a) => [a.id, a]),
    );
    const fromDay = from.slice(0, 10);
    const toDay = to.slice(0, 10);
    const items: ScheduleItem[] = [
      ...inWindow.flatMap((round) => {
        if (!round.application_id)
          return [scheduleItemOf(toInterviewRoundView(round), null)];
        const app = active.get(round.application_id);
        return app ? [scheduleItemOf(toInterviewRoundView(round), app)] : [];
      }),
      ...[...active.values()]
        .filter(
          (a) => a.deadline && a.deadline >= fromDay && a.deadline <= toDay,
        )
        .map((a): ScheduleItem => ({
          type: 'deadline',
          application_id: a.id,
          company: a.company,
          title: a.title,
          date: a.deadline as string,
        })),
      ...due
        .filter(
          (reminder) =>
            !reminder.application_id || active.has(reminder.application_id),
        )
        .map((reminder): ScheduleItem => ({
          type: 'reminder',
          id: reminder.id,
          ...(reminder.application_id && {
            application_id: reminder.application_id,
          }),
          title: reminder.title,
          due: reminder.due,
          status: reminder.status,
        })),
      ...suggested.map((s): ScheduleItem => ({
        type: 'suggestion',
        ...toSuggestionView(s),
      })),
    ];
    return c.json({ items });
  });

  return r;
}
