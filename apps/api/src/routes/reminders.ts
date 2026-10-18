import { randomUUID } from 'node:crypto';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import {
  ApplicationLimitError,
  ApplicationVersionConflictError,
  NewReminderSchema,
  REMINDER_LIMITS,
  ReminderPatchSchema,
  SnoozeRequestSchema,
  applicationEtag,
  applyReminderPatch,
  applyStageChange,
  bucketUpNext,
  deriveSuggestions,
  isClosedStage,
  isValidTimeZone,
  newReminder,
  snoozeDue,
  dueSortOf,
  toApplicationView,
  toInterviewRoundView,
  toReminderView,
  versionFromIfMatch,
  zonedDateTime,
  type ActivityRecord,
  type Reminder,
  type Suggestion,
  type UpNext,
  type UpNextItem,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';
import { allApplications } from './application-links.js';

const DAY = 86_400_000;

const AcceptSchema = z
  .object({
    key: z.string().min(1).max(200),
    time_zone: z.string().max(64).optional(),
    /** The reminder's title in the owner's language; the client words it. */
    title: z.string().trim().min(1).max(200).optional(),
  })
  .strict();
const DismissSchema = z.object({ key: z.string().min(1).max(200) }).strict();

const DEFAULT_TITLES: Record<string, (s: Suggestion) => string> = {
  follow_up: (s) => `Follow up with ${s.company}`,
  thank_you: (s) => `Send a thank-you note to ${s.company}`,
};

/**
 * Reminders, suggested next steps and Up next (`application-reminders`, #127).
 * Free on every plan, like the tracker; suggestions come from fixed rules, never
 * a model, and are not stored.
 */
export function reminderRoutes(deps: RunsDeps): Hono {
  const r = new Hono();
  const reminders = deps.reminderStore;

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
    reminder: Reminder,
    status: 200 | 201 = 200,
  ) => {
    c.header('ETag', applicationEtag(reminder.version));
    return c.json(toReminderView(reminder), status);
  };
  const zoneOf = (value: string | undefined) =>
    value && isValidTimeZone(value) ? value : 'UTC';
  const ownsApplication = async (owner: string, id: string | undefined) =>
    !id || Boolean(await deps.applicationStore.get(owner, id));

  /** Everything the rules read, in three bounded reads. */
  async function gather(owner: string, timeZone: string, now: Date) {
    const [applications, rounds, open] = await Promise.all([
      allApplications(deps, owner),
      deps.interviewRoundStore.listInWindow(
        owner,
        new Date(now.getTime() - 30 * DAY).toISOString(),
        new Date(now.getTime() + 8 * DAY).toISOString(),
      ),
      reminders.listOpen(owner),
    ]);
    const suggestions = deriveSuggestions({
      applications,
      rounds: rounds.map(toInterviewRoundView),
      openReminders: open,
      now,
      timeZone,
    });
    return { applications, rounds, open, suggestions };
  }

  r.get('/reminders', async (c) => {
    const owner = await deps.owner(c);
    const applicationId = c.req.query('application_id');
    const list = applicationId
      ? await reminders.listForApplication(owner, applicationId)
      : await reminders.listOpen(owner);
    return c.json(list.map(toReminderView));
  });

  r.post('/reminders', async (c) => {
    const owner = await deps.owner(c);
    const parsed = NewReminderSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    if (!(await ownsApplication(owner, parsed.data.application_id)))
      return notFound(c);
    if ((await reminders.countOpen(owner)) >= REMINDER_LIMITS.openPerAccount) {
      throw new ApplicationLimitError('reminders');
    }
    const reminder = newReminder(
      parsed.data,
      { id: randomUUID(), owner_id: owner },
      new Date(),
    );
    await reminders.create(reminder);
    c.header('Location', `/reminders/${reminder.id}`);
    return withEtag(c, reminder, 201);
  });

  r.patch('/reminders/:id', async (c) => {
    const owner = await deps.owner(c);
    const ifMatch = c.req.header('If-Match');
    if (!ifMatch) return c.json({ error: 'precondition_required' }, 428);
    const expected = versionFromIfMatch(ifMatch);
    const parsed = ReminderPatchSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    if (
      !(await ownsApplication(owner, parsed.data.application_id ?? undefined))
    )
      return notFound(c);
    const updated = await reminders.update(
      owner,
      c.req.param('id'),
      (current) => {
        if (expected !== current.version) {
          throw new ApplicationVersionConflictError(current.version);
        }
        if (Object.keys(parsed.data).length === 0) return 'unchanged';
        return applyReminderPatch(current, parsed.data, new Date());
      },
    );
    return updated ? withEtag(c, updated) : notFound(c);
  });

  /* Done and reopen are idempotent by value, so they need no precondition. */
  for (const [path, status] of [
    ['done', 'done'],
    ['reopen', 'open'],
  ] as const) {
    r.post(`/reminders/:id/${path}`, async (c) => {
      const owner = await deps.owner(c);
      const updated = await reminders.update(
        owner,
        c.req.param('id'),
        (current) => {
          if (current.status === status) return 'unchanged';
          const now = new Date().toISOString();
          const { done_at: _was, ...rest } = current;
          return {
            ...rest,
            status,
            ...(status === 'done' && { done_at: now }),
            version: current.version + 1,
            updated_at: now,
          };
        },
      );
      return updated ? withEtag(c, updated) : notFound(c);
    });
  }

  r.post('/reminders/:id/snooze', async (c) => {
    const owner = await deps.owner(c);
    const parsed = SnoozeRequestSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const updated = await reminders.update(
      owner,
      c.req.param('id'),
      (current) => {
        const now = new Date();
        const due = snoozeDue(
          current.due,
          parsed.data.days,
          now,
          parsed.data.time_zone,
        );
        return {
          ...current,
          due,
          due_sort: dueSortOf(due, parsed.data.time_zone),
          version: current.version + 1,
          updated_at: now.toISOString(),
        };
      },
    );
    return updated ? withEtag(c, updated) : notFound(c);
  });

  r.delete('/reminders/:id', async (c) => {
    const owner = await deps.owner(c);
    const removed = await reminders.remove(owner, c.req.param('id'));
    return removed ? c.body(null, 204) : notFound(c);
  });

  r.get('/suggestions', async (c) => {
    const owner = await deps.owner(c);
    const { suggestions } = await gather(
      owner,
      zoneOf(c.req.query('tz')),
      new Date(),
    );
    return c.json({ items: suggestions });
  });

  /* Accepting performs the suggestion's one action. */
  r.post('/suggestions/accept', async (c) => {
    const owner = await deps.owner(c);
    const parsed = AcceptSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const timeZone = zoneOf(parsed.data.time_zone);
    const now = new Date();
    const { suggestions } = await gather(owner, timeZone, now);
    const suggestion = suggestions.find((s) => s.key === parsed.data.key);
    if (!suggestion) return notFound(c);

    switch (suggestion.kind) {
      case 'follow_up':
      case 'thank_you': {
        if (
          (await reminders.countOpen(owner)) >= REMINDER_LIMITS.openPerAccount
        ) {
          throw new ApplicationLimitError('reminders');
        }
        const title =
          parsed.data.title ??
          (DEFAULT_TITLES[suggestion.kind] as (s: Suggestion) => string)(
            suggestion,
          );
        const reminder = newReminder(
          {
            application_id: suggestion.application_id,
            title,
            due: { date: zonedDateTime(now, timeZone).date },
            time_zone: timeZone,
          },
          { id: randomUUID(), owner_id: owner },
          now,
          { origin: 'suggestion', suggestion_key: suggestion.key },
        );
        await reminders.create(reminder);
        return c.json(
          { action: 'reminder', reminder: toReminderView(reminder) },
          201,
        );
      }
      case 'deadline':
        return c.json({
          action: 'open',
          application_id: suggestion.application_id,
          tab: 'documents',
        });
      case 'record_outcome':
        return c.json({
          action: 'open',
          application_id: suggestion.application_id,
          tab: 'interviews',
        });
      case 'close_out': {
        const updated = await deps.applicationStore.mutate(
          owner,
          suggestion.application_id,
          (current) => {
            const result = applyStageChange(
              current,
              'no_response',
              undefined,
              now,
            );
            if (!result.ok || !result.changed) return 'unchanged';
            const entry: ActivityRecord = {
              id: randomUUID(),
              owner_id: owner,
              application_id: current.id,
              at: now.toISOString(),
              kind: 'stage_changed',
              from: result.from,
              to: 'no_response',
            };
            return { next: result.next, put: [entry] };
          },
        );
        if (!updated) return notFound(c);
        return c.json({
          action: 'moved',
          application: toApplicationView(updated),
        });
      }
    }
  });

  /* Dismissed for this occasion only: the key carries it. */
  r.post('/suggestions/dismiss', async (c) => {
    const owner = await deps.owner(c);
    const parsed = DismissSchema.safeParse(await bodyOf(c));
    if (!parsed.success) return invalid(c, parsed.error);
    const { suggestions } = await gather(owner, 'UTC', new Date());
    const suggestion = suggestions.find((s) => s.key === parsed.data.key);
    if (!suggestion) return notFound(c);
    const updated = await deps.applicationStore.mutate(
      owner,
      suggestion.application_id,
      (current) => {
        const held = current.dismissed_suggestions ?? [];
        if (held.includes(suggestion.key)) return 'unchanged';
        return {
          next: {
            ...current,
            dismissed_suggestions: [...held, suggestion.key].slice(-100),
          },
        };
      },
    );
    return updated ? c.body(null, 204) : notFound(c);
  });

  r.get('/up-next', async (c) => {
    const owner = await deps.owner(c);
    const timeZone = zoneOf(c.req.query('tz'));
    const now = new Date();
    const { applications, rounds, open, suggestions } = await gather(
      owner,
      timeZone,
      now,
    );
    const active = new Map(
      applications.filter((a) => !a.archived).map((a) => [a.id, a]),
    );
    const items: UpNextItem[] = [
      ...rounds.flatMap((round): UpNextItem[] => {
        const app = active.get(round.application_id);
        if (!app || round.status !== 'scheduled') return [];
        if (Date.parse(round.starts_at) < now.getTime() - DAY) return [];
        return [
          {
            type: 'round',
            id: round.id,
            application_id: app.id,
            company: app.company,
            title: app.title,
            kind: round.kind,
            ...(round.title && { round_title: round.title }),
            starts_at: round.starts_at,
            time_zone: round.time_zone,
            ...(round.meeting_url && { meeting_url: round.meeting_url }),
          },
        ];
      }),
      ...open.map((reminder): UpNextItem => {
        const company = reminder.application_id
          ? active.get(reminder.application_id)?.company
          : undefined;
        return {
          type: 'reminder',
          reminder: toReminderView(reminder),
          ...(company && { company }),
        };
      }),
      ...suggestions.map((suggestion): UpNextItem => ({
        type: 'suggestion',
        suggestion,
      })),
    ];
    const body: UpNext = {
      ...bucketUpNext(items, now, timeZone),
      active_applications: [...active.values()].filter(
        (a) => !isClosedStage(a.stage),
      ).length,
    };
    return c.json(body);
  });

  return r;
}
