import { z } from 'zod';

/**
 * The processes whose failures are audited so they can be retried. Named by
 * what the candidate was doing, not by the route that served it.
 */
export const FailureProcessSchema = z.enum([
  'run.analyze',
  'run.write',
  'run.import',
  'cover_letter.generate',
  'profile.source_add',
  'intake.extract',
  'export.pdf',
  'payment.webhook',
  'payment.reconcile',
  'account.delete',
  'run.translate',
  'guest.claim',
  'guest.expire',
  'assessment.prepare',
  'assessment.grade',
  'calendar.pull',
  'calendar.push',
]);
export type FailureProcess = z.infer<typeof FailureProcessSchema>;

/**
 * How a failure can be retried:
 * - `server` — the inputs are stored and the API can run it again;
 * - `resend` — the inputs are held only by the app, which sends them again;
 * - `provider` — the provider redelivers it.
 */
export const RetryKindSchema = z.enum(['server', 'resend', 'provider']);
export type RetryKind = z.infer<typeof RetryKindSchema>;

/** How long a failure record is kept. */
export const FAILURE_RETENTION_DAYS = 30;

/**
 * One failed attempt at a process, kept so it can be retried and investigated.
 *
 * Identifiers, codes, counts and timestamps only. Never the error's message:
 * third-party messages can quote their input, which here is a resume, an
 * answer or a posting. The stack lives in the error report, behind its
 * scrubbing, and `sentry_event_id` joins the two.
 */
export const FailureRecordSchema = z.object({
  failure_id: z.string().min(1),
  /** Absent only for failures no account is attached to (a provider webhook). */
  owner_id: z.string().min(1).optional(),
  process: FailureProcessSchema,
  step: z.string().min(1).optional(),
  /** What the failure concerns: a run id, a letter id, a stored upload, an event id. */
  subject_id: z.string().min(1).optional(),
  error_class: z.string().min(1),
  error_code: z.string().min(1).optional(),
  retry: RetryKindSchema,
  /** 1 for the first open failure of this process on this subject, then 2, … */
  attempt: z.int().min(1),
  sentry_event_id: z.string().min(1).optional(),
  created_at: z.string().min(1),
  expires_at: z.string().min(1),
  resolved_at: z.string().min(1).optional(),
});
export type FailureRecord = z.infer<typeof FailureRecordSchema>;

/** What a caller supplies; the log assigns the id, attempt and times. */
export type NewFailure = Omit<
  FailureRecord,
  'failure_id' | 'attempt' | 'created_at' | 'expires_at' | 'resolved_at'
>;

/** When a record created at `createdAt` expires. */
export function failureExpiry(createdAt: Date): string {
  return new Date(
    createdAt.getTime() + FAILURE_RETENTION_DAYS * 24 * 3600 * 1000,
  ).toISOString();
}
