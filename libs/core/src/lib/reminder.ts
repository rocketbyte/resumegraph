import { z } from 'zod';
import { DateSchema } from './application.js';
import {
  isValidTimeZone,
  zonedDateTime,
  zonedWallTimeToInstant,
} from './time-zone.js';

/* ---- Reminders (`application-reminders`, #127) ----------------------------- */

export const REMINDER_LIMITS = { openPerAccount: 500 } as const;

const TimeZoneSchema = z
  .string()
  .max(64)
  .refine(isValidTimeZone, { message: 'unknown time zone' });

/**
 * A day ("follow up this week") or a moment. A day is never given a time it
 * was not set with: it is all-day on the calendar and "Today" all day long.
 */
export const ReminderDueSchema = z.union([
  z.object({ date: DateSchema }).strict(),
  z.object({ at: z.iso.datetime(), time_zone: TimeZoneSchema }).strict(),
]);
export type ReminderDue = z.infer<typeof ReminderDueSchema>;

export const ReminderViewSchema = z.object({
  id: z.string(),
  application_id: z.string().optional(),
  title: z.string().trim().min(1).max(200),
  due: ReminderDueSchema,
  status: z.enum(['open', 'done']),
  done_at: z.iso.datetime().optional(),
  origin: z.enum(['user', 'suggestion']),
  suggestion_key: z.string().max(200).optional(),
  /** The instant it falls due — a day's start in the owner's zone — for range reads. */
  due_sort: z.iso.datetime(),
  version: z.number().int().min(1),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
});
export type ReminderView = z.infer<typeof ReminderViewSchema>;
export type Reminder = ReminderView & { owner_id: string };

export function toReminderView(reminder: Reminder): ReminderView {
  const { owner_id: _owner, ...view } = reminder;
  return view;
}

/** `POST /reminders`. `time_zone` places a day-only due in the owner's day. */
export const NewReminderSchema = z
  .object({
    application_id: z.string().min(1).max(128).optional(),
    title: z.string().trim().min(1).max(200),
    due: ReminderDueSchema,
    time_zone: TimeZoneSchema.optional(),
  })
  .strict();
export type NewReminder = z.infer<typeof NewReminderSchema>;

export const ReminderPatchSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    due: ReminderDueSchema,
    application_id: z.string().min(1).max(128).nullable(),
    time_zone: TimeZoneSchema,
  })
  .partial()
  .strict();
export type ReminderPatch = z.infer<typeof ReminderPatchSchema>;

export const SnoozeRequestSchema = z
  .object({
    days: z.union([z.literal(1), z.literal(3), z.literal(7)]),
    time_zone: TimeZoneSchema,
  })
  .strict();
export type SnoozeRequest = z.infer<typeof SnoozeRequestSchema>;

export function dueSortOf(due: ReminderDue, timeZone = 'UTC'): string {
  return 'date' in due
    ? zonedWallTimeToInstant(due.date, '00:00', timeZone).instant.toISOString()
    : due.at;
}

/** The day a due falls on, in a zone. */
export function dueDay(due: ReminderDue, timeZone: string): string {
  return 'date' in due
    ? due.date
    : zonedDateTime(new Date(due.at), timeZone).date;
}

export function addDaysToDate(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * Later by some days, counted from today when the reminder is already
 * overdue — snoozing an old reminder by a day means tomorrow, not yesterday.
 * A day stays a day; a moment keeps its time of day in its own zone.
 */
export function snoozeDue(
  due: ReminderDue,
  days: number,
  now: Date,
  timeZone: string,
): ReminderDue {
  const today = zonedDateTime(now, timeZone).date;
  const from = (day: string) => (day < today ? today : day);
  if ('date' in due) return { date: addDaysToDate(from(due.date), days) };
  const local = zonedDateTime(new Date(due.at), due.time_zone);
  const date = addDaysToDate(from(local.date), days);
  return {
    at: zonedWallTimeToInstant(
      date,
      local.time,
      due.time_zone,
    ).instant.toISOString(),
    time_zone: due.time_zone,
  };
}

export function newReminder(
  input: NewReminder,
  ids: { id: string; owner_id: string },
  now: Date,
  origin:
    { origin: 'user' } | { origin: 'suggestion'; suggestion_key: string } = {
    origin: 'user',
  },
): Reminder {
  const stamp = now.toISOString();
  const { time_zone, ...rest } = input;
  return {
    ...ids,
    ...rest,
    ...origin,
    status: 'open',
    due_sort: dueSortOf(input.due, time_zone),
    version: 1,
    created_at: stamp,
    updated_at: stamp,
  };
}

export function applyReminderPatch(
  reminder: Reminder,
  patch: ReminderPatch,
  now: Date,
): Reminder {
  const { time_zone, ...fields } = patch;
  const next: Record<string, unknown> = { ...reminder };
  for (const [key, value] of Object.entries(fields)) {
    if (value === undefined) continue;
    if (value === null) delete next[key];
    else next[key] = value;
  }
  const result = next as unknown as Reminder;
  return {
    ...result,
    due_sort: patch.due ? dueSortOf(patch.due, time_zone) : reminder.due_sort,
    version: reminder.version + 1,
    updated_at: now.toISOString(),
  };
}
