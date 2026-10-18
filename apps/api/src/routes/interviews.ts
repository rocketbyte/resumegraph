import { randomUUID } from 'node:crypto';
import { Hono, type Context } from 'hono';
import {
  ApplicationLimitError,
  ApplicationVersionConflictError,
  INTERVIEW_LIMITS,
  InterviewRoundPatchSchema,
  NewInterviewRoundSchema,
  ScheduleQuerySchema,
  applicationEtag,
  applyRoundPatch,
  newInterviewRound,
  scheduleItemOf,
  toIcs,
  toInterviewRoundView,
  versionFromIfMatch,
  type ActivityRecord,
  type InterviewRound,
  type ScheduleItem,
} from '@resumegraph/core';
import type { z } from 'zod';
import type { RunsDeps } from '../composition.js';
import { allApplications } from './application-links.js';

type RoundEvent =
  | 'interview_scheduled'
  | 'interview_rescheduled'
  | 'interview_completed'
  | 'interview_cancelled';

/**
 * Interview rounds on an application, and the schedule across all of them
 * (`interview-schedule`, #126). Free on every plan, like the tracker: no
 * allowance, no model call.
 */
export function interviewRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  const rounds = deps.interviewRoundStore;
  const applications = deps.applicationStore;
  const appUrl = (process.env['CVGS_APP_URL'] ?? '').replace(/\/$/, '');

  const bodyOf = (c: Context) =>
    c.req.json().catch(() => ({}) as Record<string, never>);
  const invalid = (c: Context, error: z.ZodError) =>
    c.json(
      {
        error: 'invalid_request',
        issues: error.issues.map((i) => ({
          path: i.path.join('.'),
          message: i.message,
        })),
      },
      400,
    );
  const notFound = (c: Context) => c.json({ error: 'not_found' }, 404);
  const withEtag = (
    c: Context,
    round: InterviewRound,
    status: 200 | 201 = 200,
  ) => {
    c.header('ETag', applicationEtag(round.version));
    return c.json(toInterviewRoundView(round), status);
  };

  /** One entry on the application's log; the application's version is untouched. */
  const logEvent = (owner: string, round: InterviewRound, kind: RoundEvent) =>
    applications.mutate(owner, round.application_id, (current) => {
      const at = new Date().toISOString();
      const entry: ActivityRecord = {
        id: randomUUID(),
        owner_id: owner,
        application_id: current.id,
        at,
        kind,
        round_id: round.id,
        interview_kind: round.kind,
      };
      return { next: { ...current, updated_at: at }, put: [entry] };
    });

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
    const parsed = NewInterviewRoundSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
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
    await rounds.create(round);
    /* The application went between the read and the write: take the round back. */
    if (!(await logEvent(owner, round, 'interview_scheduled'))) {
      await rounds.remove(owner, round.id);
      return notFound(c);
    }
    c.header('Location', `/interviews/${round.id}`);
    return withEtag(c, round, 201);
  });

  r.get('/interviews/:id', async (c) => {
    const owner = await deps.owner(c);
    const round = await rounds.get(owner, c.req.param('id'));
    return round ? withEtag(c, round) : notFound(c);
  });

  r.patch('/interviews/:id', async (c) => {
    const owner = await deps.owner(c);
    const ifMatch = c.req.header('If-Match');
    if (!ifMatch) return c.json({ error: 'precondition_required' }, 428);
    const expected = versionFromIfMatch(ifMatch);
    const parsed = InterviewRoundPatchSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);

    let change: RoundEvent | undefined;
    const updated = await rounds.update(owner, c.req.param('id'), (current) => {
      if (expected !== current.version) {
        throw new ApplicationVersionConflictError(current.version);
      }
      if (Object.keys(parsed.data).length === 0) return 'unchanged';
      const result = applyRoundPatch(current, parsed.data, new Date());
      change = result.change;
      return result.next;
    });
    if (!updated) return notFound(c);
    if (change) {
      await logEvent(owner, updated, change).catch((error: unknown) =>
        deps.reportFailure(error, {
          process: 'request',
          step: 'interview_activity',
          subjectId: updated.id,
          ownerId: owner,
        }),
      );
    }
    return withEtag(c, updated);
  });

  r.delete('/interviews/:id', async (c) => {
    const owner = await deps.owner(c);
    const removed = await rounds.remove(owner, c.req.param('id'));
    return removed ? c.body(null, 204) : notFound(c);
  });

  /* Built on request and never stored; no prep notes or reflection in it. */
  r.get('/interviews/:id/ics', async (c) => {
    const owner = await deps.owner(c);
    const round = await rounds.get(owner, c.req.param('id'));
    if (!round) return notFound(c);
    const app = await applications.get(owner, round.application_id);
    if (!app) return notFound(c);
    const body = toIcs(
      toInterviewRoundView(round),
      app,
      `${appUrl}/applications/${encodeURIComponent(app.id)}?tab=interviews`,
    );
    return c.body(body, 200, {
      'content-type': 'text/calendar; charset=utf-8',
      'content-disposition': `attachment; filename="interview-${round.id}.ics"`,
      'cache-control': 'no-store',
    });
  });

  /* Rounds and deadlines across active applications, summaries only. */
  r.get('/schedule', async (c) => {
    const owner = await deps.owner(c);
    const query = ScheduleQuerySchema.safeParse(c.req.query());
    if (!query.success) return invalid(c, query.error);
    const { from, to } = query.data;
    const [inWindow, apps, due] = await Promise.all([
      rounds.listInWindow(owner, from, to),
      allApplications(deps, owner),
      deps.reminderStore.listInWindow(owner, from, to),
    ]);
    const active = new Map(
      apps.filter((a) => !a.archived).map((a) => [a.id, a]),
    );
    const fromDay = from.slice(0, 10);
    const toDay = to.slice(0, 10);
    const items: ScheduleItem[] = [
      ...inWindow.flatMap((round) => {
        const app = active.get(round.application_id);
        return app ? [scheduleItemOf(round, app)] : [];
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
    ];
    return c.json({ items });
  });

  return r;
}
