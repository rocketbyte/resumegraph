import { z } from 'zod';
import { HttpsUrlSchema } from './application.js';
import {
  CalendarSuggestionViewSchema,
  RoundGoogleViewSchema,
  googleViewOf,
  type GoogleLink,
} from './google-calendar.js';
import { InterviewKindSchema } from './interview-kind.js';
import { ReminderDueSchema } from './reminder.js';
import { isValidTimeZone } from './time-zone.js';

export * from './interview-kind.js';

/* ---- Interview rounds (`interview-schedule`, #126) ------------------------- */

export const InterviewFormatSchema = z.enum(['video', 'phone', 'in_person']);
export type InterviewFormat = z.infer<typeof InterviewFormatSchema>;

export const InterviewStatusSchema = z.enum([
  'scheduled',
  'completed',
  'cancelled',
]);
export type InterviewStatus = z.infer<typeof InterviewStatusSchema>;

export const INTERVIEW_LIMITS = {
  perApplication: 50,
  /** A month view with its leading and trailing days. */
  scheduleWindowDays: 62,
} as const;

const TimeZoneSchema = z
  .string()
  .max(64)
  .refine(isValidTimeZone, { message: 'unknown time zone' });

/**
 * The fields a candidate sets. No field names or describes the people
 * interviewing: a round is a time, a kind and a place.
 */
const roundFields = {
  kind: InterviewKindSchema,
  title: z.string().trim().min(1).max(120).optional(),
  /** For a take-home, the due time. */
  starts_at: z.iso.datetime(),
  /** The zone the time was arranged in — shown beside the viewer's own. */
  time_zone: TimeZoneSchema,
  duration_minutes: z.number().int().min(5).max(720).optional(),
  format: InterviewFormatSchema.optional(),
  location: z.string().trim().min(1).max(300).optional(),
  meeting_url: HttpsUrlSchema.optional(),
  prep_notes: z.string().max(10_000).optional(),
};

export const InterviewRoundViewSchema = z.object({
  id: z.string(),
  /** Absent on an event added from Google and not attached to one yet (#177). */
  application_id: z.string().optional(),
  ...roundFields,
  /** Any length: an event from Google may last days. */
  duration_minutes: z.number().int().min(1).optional(),
  status: InterviewStatusSchema,
  reflection: z.string().max(10_000).optional(),
  thank_you_sent_at: z.iso.datetime().optional(),
  version: z.number().int().min(1),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
  /** Present while the round is in the owner's connected Google calendar. */
  google: RoundGoogleViewSchema.optional(),
});
export type InterviewRoundView = z.infer<typeof InterviewRoundViewSchema>;

export type InterviewRound = Omit<InterviewRoundView, 'google'> & {
  owner_id: string;
  /** Server-owned; the owner sees {@link googleViewOf}. */
  google?: GoogleLink;
};

export function toInterviewRoundView(
  round: InterviewRound,
): InterviewRoundView {
  const { owner_id: _owner, google: _link, ...view } = round;
  const google = googleViewOf(round);
  return { ...view, ...(google && { google }) };
}

/** `POST /applications/:id/interviews`. */
export const NewInterviewRoundSchema = z.object(roundFields).strict();
export type NewInterviewRound = z.infer<typeof NewInterviewRoundSchema>;

/** `PATCH /interviews/:id`: `null` clears an optional field. */
export const InterviewRoundPatchSchema = z
  .object({
    kind: InterviewKindSchema,
    title: roundFields.title.unwrap().nullable(),
    starts_at: roundFields.starts_at,
    time_zone: TimeZoneSchema,
    duration_minutes: roundFields.duration_minutes.unwrap().nullable(),
    format: InterviewFormatSchema.nullable(),
    location: roundFields.location.unwrap().nullable(),
    meeting_url: HttpsUrlSchema.nullable(),
    prep_notes: roundFields.prep_notes.unwrap().nullable(),
    status: InterviewStatusSchema,
    reflection: z.string().max(10_000).nullable(),
    thank_you_sent_at: z.iso.datetime().nullable(),
    /** Only while the round has none. */
    application_id: z.string().min(1).max(128),
  })
  .partial()
  .strict();
export type InterviewRoundPatch = z.infer<typeof InterviewRoundPatchSchema>;

export function newInterviewRound(
  input: NewInterviewRound,
  ids: { id: string; owner_id: string; application_id: string },
  now: Date,
): InterviewRound {
  const stamp = now.toISOString();
  return {
    ...ids,
    ...input,
    status: 'scheduled',
    version: 1,
    created_at: stamp,
    updated_at: stamp,
  };
}

/** What a patch changed that the application's log records. */
export type RoundChange =
  'interview_rescheduled' | 'interview_completed' | 'interview_cancelled';

export function applyRoundPatch(
  round: InterviewRound,
  patch: InterviewRoundPatch,
  now: Date,
): { next: InterviewRound; change?: RoundChange } {
  const next: Record<string, unknown> = { ...round };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) delete next[key];
    else next[key] = value;
  }
  const result = {
    ...(next as unknown as InterviewRound),
    version: round.version + 1,
    updated_at: now.toISOString(),
  };
  const change: RoundChange | undefined =
    patch.status === 'completed' && round.status !== 'completed'
      ? 'interview_completed'
      : patch.status === 'cancelled' && round.status !== 'cancelled'
        ? 'interview_cancelled'
        : patch.starts_at && patch.starts_at !== round.starts_at
          ? 'interview_rescheduled'
          : undefined;
  return { next: result, ...(change && { change }) };
}

/** When the round ends; a take-home or a round with no duration ends as it starts. */
export function roundEndsAt(
  round: Pick<InterviewRoundView, 'starts_at' | 'duration_minutes'>,
): string | undefined {
  if (!round.duration_minutes) return undefined;
  return new Date(
    Date.parse(round.starts_at) + round.duration_minutes * 60_000,
  ).toISOString();
}

/* ---- The schedule --------------------------------------------------------- */

export const ScheduleQuerySchema = z
  .object({ from: z.iso.datetime(), to: z.iso.datetime() })
  .refine((q) => Date.parse(q.from) < Date.parse(q.to), {
    message: 'from must be before to',
  })
  .refine(
    (q) =>
      Date.parse(q.to) - Date.parse(q.from) <=
      INTERVIEW_LIMITS.scheduleWindowDays * 86_400_000,
    { message: 'window too wide' },
  );
export type ScheduleQuery = z.infer<typeof ScheduleQuerySchema>;

/** Summary-only: never prep notes or a reflection. */
export const ScheduleItemSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('interview'),
    id: z.string(),
    /** Absent, with the company, on an event with no application. */
    application_id: z.string().optional(),
    company: z.string().optional(),
    /** The application's role, or the event's own title. */
    title: z.string(),
    kind: InterviewKindSchema,
    round_title: z.string().optional(),
    status: InterviewStatusSchema,
    starts_at: z.iso.datetime(),
    ends_at: z.iso.datetime().optional(),
    time_zone: z.string(),
    format: InterviewFormatSchema.optional(),
    meeting_url: z.string().optional(),
  }),
  z.object({
    type: z.literal('deadline'),
    application_id: z.string(),
    company: z.string(),
    title: z.string(),
    /** `YYYY-MM-DD`, an all-day item. */
    date: z.string(),
  }),
  /* #127: the owner's reminders; the title is theirs. */
  z.object({
    type: z.literal('reminder'),
    id: z.string(),
    application_id: z.string().optional(),
    title: z.string(),
    due: ReminderDueSchema,
    status: z.enum(['open', 'done']),
  }),
  /* #177: an event in the owner's Google calendar, waiting for a decision. */
  CalendarSuggestionViewSchema.extend({ type: z.literal('suggestion') }),
]);
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;

export function scheduleItemOf(
  round: InterviewRoundView,
  app: { title: string; company: string } | null,
): ScheduleItem {
  const ends_at = roundEndsAt(round);
  return {
    type: 'interview',
    id: round.id,
    ...(app && {
      application_id: round.application_id,
      company: app.company,
    }),
    title: app?.title ?? round.title ?? '',
    kind: round.kind,
    ...(round.title && { round_title: round.title }),
    status: round.status,
    starts_at: round.starts_at,
    ...(ends_at && { ends_at }),
    time_zone: round.time_zone,
    ...(round.format && { format: round.format }),
    ...(round.meeting_url && { meeting_url: round.meeting_url }),
  };
}
