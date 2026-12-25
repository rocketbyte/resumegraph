import {
  ApplicationLimitError,
  AssessmentExpiredError,
  AssessmentsNotConfiguredError,
  AssessmentTopicRejectedError,
  ApplicationVersionConflictError,
  CalendarAuthorizationError,
  CalendarNotConfiguredError,
  CalendarNotConnectedError,
  CalendarSyncFailedError,
  ManagedInGoogleError,
  RoundAlreadyAttachedError,
  DomainError,
  FailureProcessSchema,
  PaymentDeclinedError,
  PaymentUnavailableError,
  RateLimitedError,
  ReauthenticationRequiredError,
  EmailUnverifiedError,
  AppCheckFailedError,
  AccountRequiredError,
  GuestLimitError,
  SPAN_ATTRIBUTE_MAX_LENGTH,
  UnauthorizedError,
  UnsupportedMediaTypeError,
  type FailureLog,
  type FailureProcess,
  type RetryKind,
} from '@resumegraph/core';
import { Sentry } from './telemetry.js';

/**
 * The designed outcomes — the system working, not failing. Everything else is
 * a failure and is reported, including domain errors not named here: a new
 * error class is reported until someone decides it is an outcome, rather than
 * silenced by default because it extends `DomainError`.
 */
const EXPECTED_OUTCOMES = [
  UnauthorizedError,
  PaymentDeclinedError,
  PaymentUnavailableError,
  UnsupportedMediaTypeError,
  RateLimitedError,
  ReauthenticationRequiredError,
  EmailUnverifiedError,
  AppCheckFailedError,
  // A guest asked for account-only work, or reached a guest limit (#117).
  AccountRequiredError,
  GuestLimitError,
  // An edit against an older version, or a record cap (#122): the system working.
  ApplicationVersionConflictError,
  ApplicationLimitError,
  // Assessments not configured here, a topic the service will not write, and a
  // paper that expired mid-take (#146): stated to the candidate, not broken.
  AssessmentsNotConfiguredError,
  AssessmentTopicRejectedError,
  AssessmentExpiredError,
  // The Google calendar (#177): consent refused or stale, the feature off, no
  // calendar connected, a failed sync that already reported itself, and edits
  // that belong in Google or to a round that already has its application.
  CalendarAuthorizationError,
  CalendarNotConfiguredError,
  CalendarNotConnectedError,
  CalendarSyncFailedError,
  ManagedInGoogleError,
  RoundAlreadyAttachedError,
] as const;

export function isExpectedOutcome(error: unknown): boolean {
  return EXPECTED_OUTCOMES.some((outcome) => error instanceof outcome);
}

/**
 * Operations that fail without being a process a candidate can retry: a
 * best-effort follow-up, a degraded read, the reporting machinery itself.
 * Reported, never audited.
 */
export type Operation =
  | 'request'
  | 'run.mark_failed'
  | 'run.enrich'
  | 'meter.release'
  | 'store.read'
  | 'templates.config'
  | 'billing.price'
  | 'rate_limit'
  | 'guest_limit'
  | 'public_limit'
  | 'share.view'
  | 'calendar.disconnect'
  | 'failure_log';

export interface FailureContext {
  process: FailureProcess | Operation;
  step?: string;
  /** A run id, a letter id, a stored upload, a provider event id. */
  subjectId?: string;
  ownerId?: string;
  /** Present for an audited process: how it can be retried. */
  retry?: RetryKind;
}

/**
 * Report a failure a route handled instead of throwing, and — for an audited
 * process — record it for retry. Returns the report's reference (the Sentry
 * event id) so the response can carry it. Never throws: reporting must not
 * turn one failure into two.
 */
export type ReportFailure = (
  error: unknown,
  context: FailureContext,
) => Promise<string | undefined>;

/** Mark a process's open failures on a subject resolved, reporting — never throwing — on error. */
export type ResolveFailure = (
  ownerId: string,
  subjectId: string,
  process: FailureProcess,
) => Promise<void>;

const bounded = (value: string) => value.slice(0, SPAN_ATTRIBUTE_MAX_LENGTH);

function capture(error: unknown, context: FailureContext): string | undefined {
  if (!Sentry.getClient()) {
    console.error(`[${context.process}] failed:`, error);
    return undefined;
  }
  return Sentry.withScope((scope) => {
    scope.setTag('cvgs.process', context.process);
    if (context.step) scope.setTag('cvgs.step', bounded(context.step));
    if (context.subjectId) {
      scope.setTag('cvgs.subject_id', bounded(context.subjectId));
    }
    return Sentry.captureException(error);
  });
}

/** A stable code for the record: the domain code, else the HTTP status a provider gave. */
function codeOf(error: unknown): string | undefined {
  if (error instanceof DomainError) return error.code;
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === 'number' ? `http_${status}` : undefined;
}

function classOf(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}

export function makeReportFailure(failureLog: FailureLog): ReportFailure {
  return async (error, context) => {
    const reference = capture(error, context);
    const process = FailureProcessSchema.safeParse(context.process);
    if (context.retry && process.success) {
      try {
        await failureLog.record({
          ...(context.ownerId && { owner_id: context.ownerId }),
          process: process.data,
          ...(context.step && { step: context.step }),
          ...(context.subjectId && { subject_id: context.subjectId }),
          error_class: classOf(error),
          ...(codeOf(error) && { error_code: codeOf(error) }),
          retry: context.retry,
          ...(reference && { sentry_event_id: reference }),
        });
      } catch (recordError) {
        capture(recordError, { process: 'failure_log' });
      }
    }
    return reference;
  };
}

export function makeResolveFailure(
  failureLog: FailureLog,
  report: ReportFailure,
): ResolveFailure {
  return async (ownerId, subjectId, process) => {
    try {
      await failureLog.resolve(ownerId, subjectId, process);
    } catch (error) {
      await report(error, { process: 'failure_log' });
    }
  };
}
