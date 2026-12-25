import { z } from 'zod';
import type { ApplicationStage, ApplicationView } from './application.js';
import { roundEndsAt, type InterviewRoundView } from './interview-round.js';
import { addDaysToDate, dueDay, type ReminderView } from './reminder.js';
import { zonedDateTime } from './time-zone.js';

/* ---- Suggested next steps (#127): five fixed rules, derived on read ------- */

export const SuggestionKindSchema = z.enum([
  'follow_up',
  'thank_you',
  'deadline',
  'record_outcome',
  'close_out',
]);
export type SuggestionKind = z.infer<typeof SuggestionKindSchema>;

export const SuggestionSchema = z.object({
  /** The rule and its occasion: dismissing it dismisses that occasion only. */
  key: z.string(),
  kind: SuggestionKindSchema,
  application_id: z.string(),
  company: z.string(),
  title: z.string(),
  round_id: z.string().optional(),
  /** The day it is about: today for an age rule, the deadline for a deadline. */
  due_date: z.string(),
  /** Days in the current stage, for the age rules. */
  days: z.number().int().optional(),
});
export type Suggestion = z.infer<typeof SuggestionSchema>;

export const FOLLOW_UP_DAYS = 7;
export const CLOSE_OUT_DAYS = 30;
export const THANK_YOU_DAYS = 3;
export const DEADLINE_DAYS = 3;
const RECORD_OUTCOME_HOURS = 24;

type AppForRules = Pick<
  ApplicationView,
  | 'id'
  | 'title'
  | 'company'
  | 'stage'
  | 'stage_history'
  | 'deadline'
  | 'dismissed_suggestions'
> & { archived?: boolean; archived_at?: string };

const dayNumber = (date: string) =>
  Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/** Whole calendar days from an instant to now, where the owner lives. */
export function daysSince(iso: string, now: Date, timeZone: string): number {
  return (
    dayNumber(zonedDateTime(now, timeZone).date) -
    dayNumber(zonedDateTime(new Date(iso), timeZone).date)
  );
}

const AGEING: ReadonlySet<ApplicationStage> = new Set(['applied', 'screening']);

/**
 * Every suggestion that holds now. Pure: the same data, time and zone always
 * give the same list, and nothing is stored.
 *
 * @param openReminders the owner's open reminders — a follow-up already on the
 *   list is not suggested again.
 */
export function deriveSuggestions(input: {
  applications: readonly AppForRules[];
  rounds: readonly InterviewRoundView[];
  openReminders: readonly Pick<
    ReminderView,
    'suggestion_key' | 'application_id'
  >[];
  now: Date;
  timeZone: string;
}): Suggestion[] {
  const { now, timeZone } = input;
  const today = zonedDateTime(now, timeZone).date;
  const active = new Map(
    input.applications
      .filter((a) => !a.archived && !a.archived_at)
      .map((a) => [a.id, a]),
  );
  const held = new Set(
    input.openReminders.flatMap((r) =>
      r.suggestion_key ? [r.suggestion_key] : [],
    ),
  );
  const out: Suggestion[] = [];
  const offer = (s: Suggestion, app: AppForRules) => {
    if (held.has(s.key) || app.dismissed_suggestions?.includes(s.key)) return;
    out.push(s);
  };

  for (const app of active.values()) {
    const entered = app.stage_history.at(-1)?.at;
    const base = {
      application_id: app.id,
      company: app.company,
      title: app.title,
    };
    if (entered && AGEING.has(app.stage)) {
      const days = daysSince(entered, now, timeZone);
      if (app.stage === 'applied' && days >= CLOSE_OUT_DAYS) {
        offer(
          {
            ...base,
            key: `close_out:${app.id}:${entered}`,
            kind: 'close_out',
            due_date: today,
            days,
          },
          app,
        );
      } else if (days >= FOLLOW_UP_DAYS) {
        offer(
          {
            ...base,
            key: `follow_up:${app.id}:${entered}`,
            kind: 'follow_up',
            due_date: today,
            days,
          },
          app,
        );
      }
    }
    if (app.stage === 'saved' && app.deadline) {
      const ahead = dayNumber(app.deadline) - dayNumber(today);
      if (ahead >= 0 && ahead <= DEADLINE_DAYS) {
        offer(
          {
            ...base,
            key: `deadline:${app.id}:${app.deadline}`,
            kind: 'deadline',
            due_date: app.deadline,
          },
          app,
        );
      }
    }
  }

  for (const round of input.rounds) {
    const app = round.application_id && active.get(round.application_id);
    if (!app || round.status === 'cancelled') continue;
    const ended = roundEndsAt(round) ?? round.starts_at;
    if (Date.parse(ended) > now.getTime()) continue;
    const base = {
      application_id: app.id,
      company: app.company,
      title: app.title,
      round_id: round.id,
      due_date: today,
    };
    if (
      round.status === 'scheduled' &&
      now.getTime() - Date.parse(ended) > RECORD_OUTCOME_HOURS * 3_600_000
    ) {
      offer(
        { ...base, key: `record_outcome:${round.id}`, kind: 'record_outcome' },
        app,
      );
    }
    if (
      !round.thank_you_sent_at &&
      daysSince(ended, now, timeZone) <= THANK_YOU_DAYS
    ) {
      offer({ ...base, key: `thank_you:${round.id}`, kind: 'thank_you' }, app);
    }
  }
  return out;
}

/* ---- Up next -------------------------------------------------------------- */

type RoundItem = {
  type: 'round';
  id: string;
  application_id: string;
  company: string;
  title: string;
  kind: InterviewRoundView['kind'];
  round_title?: string;
  starts_at: string;
  time_zone: string;
  meeting_url?: string;
};

export type UpNextItem =
  | RoundItem
  | { type: 'reminder'; reminder: ReminderView; company?: string }
  | { type: 'suggestion'; suggestion: Suggestion };

export interface UpNext {
  overdue: UpNextItem[];
  today: UpNextItem[];
  week: UpNextItem[];
  counts: { overdue: number; today: number };
  /** Non-archived applications in a stage that is still open — decides the landing. */
  active_applications: number;
}

/**
 * Put each item in Overdue, Today or This week (the next six days), by its day
 * in the owner's zone. A round is never overdue: one that has passed becomes a
 * "record the outcome" suggestion instead.
 */
export function bucketUpNext(
  items: readonly UpNextItem[],
  now: Date,
  timeZone: string,
): Omit<UpNext, 'active_applications'> {
  const today = zonedDateTime(now, timeZone).date;
  const weekEnd = addDaysToDate(today, 6);
  const dayOf = (item: UpNextItem) =>
    item.type === 'round'
      ? zonedDateTime(new Date(item.starts_at), timeZone).date
      : item.type === 'reminder'
        ? dueDay(item.reminder.due, timeZone)
        : item.suggestion.due_date;
  const sortKey = (item: UpNextItem) =>
    item.type === 'round'
      ? item.starts_at
      : item.type === 'reminder'
        ? item.reminder.due_sort
        : `${item.suggestion.due_date}T00:00:00.000Z`;

  const overdue: UpNextItem[] = [];
  const todayItems: UpNextItem[] = [];
  const week: UpNextItem[] = [];
  for (const item of items) {
    const day = dayOf(item);
    if (day < today) {
      if (item.type !== 'round') overdue.push(item);
    } else if (day === today) todayItems.push(item);
    else if (day <= weekEnd) week.push(item);
  }
  const byDue = (a: UpNextItem, b: UpNextItem) =>
    sortKey(a).localeCompare(sortKey(b));
  overdue.sort(byDue);
  todayItems.sort(byDue);
  week.sort(byDue);
  return {
    overdue,
    today: todayItems,
    week,
    counts: { overdue: overdue.length, today: todayItems.length },
  };
}
