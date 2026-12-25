import { z } from 'zod';
import { ActivityEntrySchema, ApplicationViewSchema } from './application.js';
import { AssessmentResultSchema } from './assessment.js';
import { CareerProfileSchema } from './career-profile.js';
import {
  CalendarSuggestionViewSchema,
  ExportedCalendarConnectionSchema,
} from './google-calendar.js';
import { InterviewRoundViewSchema } from './interview-round.js';
import { ReminderViewSchema } from './reminder.js';
import { CoverLetterViewSchema } from './cover-letter.js';
import {
  PlanIdSchema,
  SubscriptionStatusSchema,
  UsageSchema,
} from './plans.js';
import { PurchaseViewSchema } from './purchase.js';
import { SharedResumeSchema } from './sharing.js';
import { UserProfileSchema } from './user.js';
import { ResumeObjectSchema } from '@resumekit/schema';

/**
 * Where a deletion stands. `pending` has not yet erased everything or removed
 * the identity; `final_pass` has, and waits out the tokens issued before it;
 * `completed` is the receipt.
 */
export const DeletionStatusSchema = z.enum([
  'pending',
  'final_pass',
  'completed',
]);
export type DeletionStatus = z.infer<typeof DeletionStatusSchema>;

/**
 * The ledger entry for one account's deletion (`account_deletions/{uid}`).
 *
 * Ids, timestamps and counts only: it is the one record about the account that
 * outlives it, so it must say that the account was deleted and nothing about
 * what was in it.
 */
export const DeletionRecordSchema = z.object({
  uid: z.string().min(1),
  status: DeletionStatusSchema,
  requested_at: z.string().min(1),
  /** When the sweep should next work on it. Absent once completed. */
  due_at: z.string().min(1).optional(),
  /** Failed attempts so far; drives the backoff. */
  attempts: z.int().min(0),
  /** The step that failed last, while one is failing. */
  failed_step: z.string().min(1).optional(),
  identity_removed_at: z.string().min(1).optional(),
  completed_at: z.string().min(1).optional(),
  /** Records or objects erased per store, summed over every pass. */
  erased: z.record(z.string(), z.int().min(0)).default({}),
});
export type DeletionRecord = z.infer<typeof DeletionRecordSchema>;

/**
 * `DELETE /me`. `erased`: nothing of the account remains but what the policy
 * keeps. `scheduled`: a step failed and the server will finish it — from the
 * owner's side the deletion is accepted either way.
 */
export const AccountDeletionResponseSchema = z.object({
  status: z.enum(['erased', 'scheduled']),
  reference: z.string().optional(),
});
export type AccountDeletionResponse = z.infer<
  typeof AccountDeletionResponseSchema
>;

/** The shape of the export, versioned so a copy stays readable across releases. */
export const PERSONAL_DATA_EXPORT_FORMAT = 'resumegraph.personal-data/v1';

/**
 * A run as exported: everything stored, resume and answers included. The run
 * record's fields are typed by the `RunStore` port; the export pins the ones a
 * reader needs to orient and carries the rest as stored.
 */
export const ExportedRunSchema = z
  .object({
    run_id: z.string(),
    status: z.string(),
    resume_text: z.string(),
    created_at: z.string(),
    updated_at: z.string(),
  })
  .loose();

export const ExportedSubscriptionSchema = z
  .object({ plan: PlanIdSchema, status: SubscriptionStatusSchema })
  .loose();

/** `GET /me/export`: a copy of everything held about the account. */
export const PersonalDataExportSchema = z.object({
  format: z.literal(PERSONAL_DATA_EXPORT_FORMAT),
  generated_at: z.string(),
  account: UserProfileSchema.nullable(),
  runs: z.array(ExportedRunSchema),
  cover_letters: z.array(CoverLetterViewSchema),
  career_profile: CareerProfileSchema.nullable(),
  /** Every tracked application, archived ones included, with its log (#122) and rounds (#126). */
  applications: z
    .array(
      ApplicationViewSchema.extend({
        activity: z.array(ActivityEntrySchema),
        interviews: z.array(InterviewRoundViewSchema).default([]),
      }),
    )
    .default([]),
  /** Events added from Google Calendar with no application yet (#177). */
  interviews_without_application: z.array(InterviewRoundViewSchema).default([]),
  /** The connected Google calendar, without its credentials, and what it suggests (#177). */
  google_calendar: ExportedCalendarConnectionSchema.nullable().default(null),
  calendar_suggestions: z.array(CalendarSuggestionViewSchema).default([]),
  /** Every reminder, done or open, with or without an application (#127). */
  reminders: z.array(ReminderViewSchema).default([]),
  /** Every language each resume was translated to (#100). */
  resume_versions: z
    .array(
      z.object({
        run_id: z.string(),
        language: z.string(),
        resume: ResumeObjectSchema,
        updated_at: z.string(),
      }),
    )
    .default([]),
  /** Every skill assessed, with its best and latest score (#146). Never answers. */
  assessment_results: z
    .array(AssessmentResultSchema.omit({ owner_id: true }))
    .default([]),
  /** Every resume shared as a link, as published, with its count (#142). */
  shared_resumes: z
    .array(SharedResumeSchema.omit({ owner_id: true }))
    .default([]),
  usage: UsageSchema,
  subscription: ExportedSubscriptionSchema.nullable(),
  purchases: z.array(PurchaseViewSchema),
  /** Plain-language retention per kind of record, from the data inventory. */
  retention: z.array(
    z.object({ store: z.string(), holds: z.string(), kept: z.string() }),
  ),
});
export type PersonalDataExport = z.infer<typeof PersonalDataExportSchema>;
