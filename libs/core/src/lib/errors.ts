import type { z } from 'zod';
import type { LlmUsage } from './ports/llm.js';

/** Base for all domain errors, carrying a stable machine-readable `code`. */
export class DomainError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/**
 * A value failed schema validation. `issues` mirrors Zod's issue list; `output`
 * carries the rejected value when there is one, so a repair loop can re-prompt
 * with the response the model actually produced instead of asking it to
 * regenerate blind. See `llm-cost-optimization`. `usage` is what a rejected
 * model response cost: it was billed like an accepted one.
 */
export class ValidationError extends DomainError {
  constructor(
    message: string,
    readonly issues: readonly z.core.$ZodIssue[],
    readonly output?: unknown,
    readonly usage?: LlmUsage,
  ) {
    super(message, 'validation_error');
  }
}

/** The pipeline exhausted its structured-output repair attempts. */
export class LlmValidationExhaustedError extends DomainError {
  constructor(message = 'LLM output failed validation after repair attempts') {
    super(message, 'llm_validation_exhausted');
  }
}

/**
 * The provider stopped before the response was complete: it hit the output-token
 * cap, or it refused. Not a `ValidationError`, so the repair loop does not ask the
 * same model again: that pays for the same outcome. A refusal is tried once on the
 * step's fallback model.
 */
export class LlmIncompleteOutputError extends DomainError {
  constructor(
    readonly stopReason: 'max_tokens' | 'refusal',
    readonly usage?: LlmUsage,
  ) {
    super(`LLM response incomplete (${stopReason})`, 'llm_incomplete_output');
  }
}

/** The account made more requests of this kind than its window allows. */
export class RateLimitedError extends DomainError {
  constructor(readonly retryAfterSeconds: number) {
    super('rate limit exceeded', 'rate_limited');
  }
}

/**
 * The model provider is at capacity — rate limited or overloaded — after the
 * adapter's own retries. Not the request's fault and not a broken system: the
 * answer is "busy, try again shortly" (`production-capacity`, #98).
 */
export class ModelBusyError extends DomainError {
  constructor(readonly providerStatus?: number) {
    super('the model provider is at capacity', 'model_busy');
  }
}

/** Seconds a client is asked to wait before retrying work the provider refused. */
export const MODEL_BUSY_RETRY_AFTER_SECONDS = 30;

/**
 * A password account whose email is not verified asked for something only a
 * verified account may do (`CVGS_REQUIRE_VERIFIED_EMAIL`).
 */
export class EmailUnverifiedError extends DomainError {
  constructor() {
    super('the account email is not verified', 'email_unverified');
  }
}

/**
 * A guest (an anonymous account) asked for something only an account may do
 * (`guest-try-before-signup`). The app answers by offering sign-up.
 */
export class AccountRequiredError extends DomainError {
  constructor() {
    super('an account is required for this operation', 'account_required');
  }
}

/**
 * A guest reached a guest limit — their one import, their network's hourly
 * limit, or the day's guest budget (#117). Creating an account lifts it.
 */
export class GuestLimitError extends DomainError {
  constructor(
    readonly limit: 'run' | 'blank' | 'address' | 'budget' | 'unavailable',
  ) {
    super(`guest limit reached: ${limit}`, 'guest_limit');
  }
}

/** The request did not carry a valid App Check token while it is enforced. */
export class AppCheckFailedError extends DomainError {
  constructor() {
    super('app check failed', 'app_check_failed');
  }
}

/**
 * The action is irreversible and the caller's sign-in is not recent enough to
 * be sure it is them — the app signs them in again and retries.
 */
export class ReauthenticationRequiredError extends DomainError {
  constructor() {
    super('a recent sign-in is required', 'reauthentication_required');
  }
}

/**
 * The service is configured in a way it must not run with — a development
 * setting in a deployed runtime. Refusing is the point: the alternative is to
 * serve requests on the wrong terms.
 */
export class MisconfiguredError extends DomainError {
  constructor(message: string) {
    super(message, 'misconfigured');
  }
}

/** The caller is not authenticated (missing or invalid credentials). */
export class UnauthorizedError extends DomainError {
  constructor(message = 'unauthorized') {
    super(message, 'unauthorized');
  }
}

/**
 * A payment provider's notification did not verify.
 *
 * The webhook route answers this with a bare 401 and reports nothing: an
 * unauthenticated internet-facing endpoint that files an error for every bad
 * signature is a free error-quota drain for anyone who finds it.
 */
export class WebhookVerificationError extends DomainError {
  constructor(message = 'webhook signature did not verify') {
    super(message, 'webhook_verification_failed');
  }
}

/**
 * A verified provider notification the product acts on, which it cannot apply.
 *
 * - `unknown_plan`: it names a provider plan the configuration does not map.
 *   Configuration can be fixed, so the notification is refused and the
 *   provider redelivers it.
 * - `no_owner`: it carries no account reference — made outside this product.
 *   Nothing will change on redelivery, so it is acknowledged and reported.
 *
 * Deliberately NOT a `DomainError`: either is a failure someone must look at.
 */
export class UnmappedPaymentNotificationError extends Error {
  constructor(
    readonly reason: 'unknown_plan' | 'no_owner',
    readonly notification_type: string,
  ) {
    super(`payment notification could not be applied: ${reason}`);
    this.name = 'UnmappedPaymentNotificationError';
  }
}

/**
 * A stored subscription the provider cannot reconcile:
 *
 * - `unknown_to_provider`: the provider does not know it — made against another
 *   environment (sandbox records in a live deployment), or purged;
 * - `owner_mismatch`: the provider says it belongs to another account.
 *
 * Either way the record cannot be kept current, so it is reported every time
 * it is met rather than skipped. Not a `DomainError`: someone must look at it.
 */
export class SubscriptionReconcileError extends Error {
  constructor(readonly reason: 'unknown_to_provider' | 'owner_mismatch') {
    super(`subscription could not be reconciled: ${reason}`);
    this.name = 'SubscriptionReconcileError';
  }
}

/**
 * The provider would charge an amount other than the one the catalog advertises.
 *
 * Refusing here is deliberate: provider plan ids are configuration, so the
 * catalog price and the provider price can drift, and a page advertising $20
 * while the provider charges $19 is the failure this makes impossible to ship
 * rather than merely unlikely.
 */
export class PriceMismatchError extends DomainError {
  constructor(
    readonly catalog_cents: number,
    readonly provider_cents: number,
    readonly currency: string,
  ) {
    super(
      `provider price ${provider_cents} ${currency} does not match catalog price ${catalog_cents} ${currency}`,
      'price_mismatch',
    );
  }
}

/** Payment is not configured, so nothing can be bought. Other routes are unaffected. */
export class PaymentUnavailableError extends DomainError {
  constructor(message = 'payment is not configured') {
    super(message, 'payment_unavailable');
  }
}

/**
 * The provider refused the buyer's funding source — a declined card, or a
 * PayPal balance that cannot cover the payment. Nothing was charged.
 *
 * Distinct from "nothing applied" (a checkout the buyer abandoned) because the
 * buyer's next step differs: another card or balance can complete the purchase,
 * so the page asks for one instead of reporting a dead end.
 */
export class PaymentDeclinedError extends DomainError {
  constructor(message = 'the payment method was declined') {
    super(message, 'payment_declined');
  }
}

/** An upload's content type is not supported for extraction. */
export class UnsupportedMediaTypeError extends DomainError {
  constructor(contentType: string) {
    super(`unsupported media type: ${contentType}`, 'unsupported_media_type');
  }
}

/** An edit was made against a version that is no longer the stored one. */
export class ApplicationVersionConflictError extends DomainError {
  constructor(readonly current_version: number) {
    super('the record changed since it was read', 'version_conflict');
  }
}

/** An account or an application reached one of its record caps. */
export class ApplicationLimitError extends DomainError {
  constructor(
    readonly limit:
      'applications' | 'notes' | 'documents' | 'interviews' | 'reminders',
  ) {
    super(`limit reached: ${limit}`, 'limit_reached');
  }
}

/** A discriminated result so callers can branch without try/catch. */
export type ParseResult<T> =
  { ok: true; value: T } | { ok: false; error: ValidationError };

/** Parse `input` with `schema`, returning a typed result (never throws). */
export function safeParse<T>(
  schema: z.ZodType<T>,
  input: unknown,
): ParseResult<T> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  return {
    ok: false,
    error: new ValidationError('validation failed', result.error.issues),
  };
}

/** Parse `input` with `schema`, throwing a {@link ValidationError} on failure. */
export function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = safeParse(schema, input);
  if (!result.ok) throw result.error;
  return result.value;
}

/**
 * No assessment provider is configured, so the section cannot run. The rest of
 * the app is unaffected (#146). A deployment choice, not a failure.
 */
export class AssessmentsNotConfiguredError extends DomainError {
  constructor() {
    super(
      'the assessment service is not configured',
      'assessments_unavailable',
    );
  }
}

/** The assessment service is down, at capacity, or refused our key (#146). */
export class AssessmentServiceError extends DomainError {
  constructor(
    message: string,
    readonly retryAfterSeconds = 30,
    readonly providerStatus?: number,
  ) {
    super(message, 'assessment_service_error');
  }
}

/** The assessment service will not write questions on this topic (#146). */
export class AssessmentTopicRejectedError extends DomainError {
  constructor() {
    super('the assessment service rejected the topic', 'topic_rejected');
  }
}

/**
 * The paper being graded no longer exists at the provider: it expired during
 * the take (#146).
 */
export class AssessmentExpiredError extends DomainError {
  constructor() {
    super('the assessment expired', 'assessment_expired');
  }
}

/**
 * Google refuses the stored access — the owner withdrew it, or it expired. Only
 * reconnecting repairs it (`google-calendar-sync`, #177).
 */
export class GoogleAccessRevokedError extends DomainError {
  constructor() {
    super('Google refused the stored access', 'google_access_revoked');
  }
}

/** Google is busy, limiting or unreachable: the same request may work later. */
export class GoogleUnavailableError extends DomainError {
  constructor(readonly status?: number) {
    super(
      `Google Calendar is unavailable (${status ?? 'no answer'})`,
      'google_unavailable',
    );
  }
}

/** The saved sync position is too old: read the calendar again in full. */
export class GoogleSyncExpiredError extends DomainError {
  constructor() {
    super('the sync position has expired', 'google_sync_expired');
  }
}

/** The event is not there. */
export class GoogleEventMissingError extends DomainError {
  constructor() {
    super('the event does not exist in Google', 'google_event_missing');
  }
}

/** The event changed since it was read (`changed`), or its id is taken (`exists`). */
export class GoogleEventConflictError extends DomainError {
  constructor(readonly reason: 'changed' | 'exists') {
    super(`the event conflicts (${reason})`, 'google_event_conflict');
  }
}

/** Google refused the request itself. Never carries Google's message: it may quote the event. */
export class GoogleRequestError extends DomainError {
  constructor(
    readonly status: number,
    readonly reason: string,
  ) {
    super(`Google refused the request (${status} ${reason})`, 'google_request');
  }
}

/** The return from Google's page is unknown here: not this account's, used, or older than ten minutes. */
export class CalendarAuthorizationError extends DomainError {
  constructor(readonly reason: 'invalid_state' | 'access_not_granted') {
    super(`the calendar was not connected (${reason})`, reason);
  }
}

/** The app's Google Calendar connection is not configured in this deployment. */
export class CalendarNotConfiguredError extends DomainError {
  constructor() {
    super('Google Calendar is not configured', 'calendar_unavailable');
  }
}

/** The owner has no working connection to sync. */
export class CalendarNotConnectedError extends DomainError {
  constructor() {
    super('no Google calendar is connected', 'calendar_not_connected');
  }
}

/** The calendar could not be read. Already reported where it failed, and retried by the server. */
export class CalendarSyncFailedError extends DomainError {
  constructor() {
    super('the calendar could not be synced', 'calendar_sync_failed');
  }
}

/** Time, title and place of this event change only in Google. */
export class ManagedInGoogleError extends DomainError {
  constructor() {
    super('this event is managed in Google Calendar', 'managed_in_google');
  }
}

/** The round already belongs to an application. */
export class RoundAlreadyAttachedError extends DomainError {
  constructor() {
    super('the round already has an application', 'already_attached');
  }
}
