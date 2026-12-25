/**
 * What the product keeps about an account, for how long, and why
 * (`pii-retention-deletion`, #28).
 *
 * This is the single source of truth for retention. `docs/data-protection.md`
 * and the public privacy policy describe it; the API's tests hold every adapter
 * to it; and account deletion cannot be constructed without an eraser for each
 * store marked `erase` below. A store that is not listed here is a store nobody
 * decided the lifetime of — which is the failure this file exists to prevent.
 */

import { CALENDAR_SYNC } from './google-calendar.js';

/** Why a store may hold the data at all (GDPR Art. 6(1) terms, used worldwide). */
export type LegalBasis =
  /** Needed to provide the service the account asked for. */
  | 'contract'
  /** Security, abuse prevention and reliability, balanced against the owner's interests. */
  | 'legitimate_interests'
  /** Required by tax and accounting law. */
  | 'legal_obligation';

export type DataCategory =
  /** Resumes, answers, generated documents — the most sensitive. */
  | 'content'
  /** The account itself: identity, email, names, preferences, usage. */
  | 'account'
  /** Amounts, plans and provider references. No instrument, no payer contact. */
  | 'financial'
  /** Ids, counts and codes kept to run the service. */
  | 'operational';

export type Retention =
  /** Kept until the owner deletes it, or deletes the account. */
  | { kind: 'until_deleted' }
  /** Deleted by the platform `hours` after it is written. */
  | { kind: 'ttl'; hours: number }
  /** Kept for `years` after the account is deleted, then deleted by TTL. */
  | { kind: 'legal_hold'; years: number }
  /** Never stored beyond the request that received it. */
  | { kind: 'not_retained' };

/** What account deletion does to a store. */
export type OnAccountDeletion =
  /** Erased. */
  | 'erase'
  /** Kept, minimal, under {@link FINANCIAL_RECORD_RETENTION_YEARS}. */
  | 'legal_hold'
  /** The deletion's own receipt. */
  | 'receipt';

export interface DataStore {
  /** A Firestore collection, `storage:<prefix>`, or `auth`. */
  store: string;
  medium: 'firestore' | 'storage' | 'auth';
  /** What it holds, in plain words. */
  holds: string;
  category: DataCategory;
  basis: LegalBasis;
  retention: Retention;
  on_account_deletion: OnAccountDeletion;
  /** The Timestamp field a Firestore TTL policy deletes on, when it has one. */
  ttl_field?: string;
}

/** Tax and accounting records outlive the account by the longest common requirement. */
export const FINANCIAL_RECORD_RETENTION_YEARS = 10;

/** Proof that a deletion happened, kept for the limitation period of a claim about it. */
export const DELETION_RECEIPT_RETENTION_YEARS = 3;

/** How old a sign-in may be for the account to be deleted with it. */
export const RECENT_SIGN_IN_SECONDS = 5 * 60;

/**
 * The final pass waits out every ID token issued before the identity was
 * deleted: Firebase tokens live one hour, plus a margin for clock skew.
 */
export const FINAL_PASS_DELAY_MINUTES = 65;

/** Rendered PDFs are a cache of derived personal data, not an archive. */
export const EXPORT_RETENTION_DAYS = 30;

const HOURS_PER_DAY = 24;

export const DATA_INVENTORY = [
  {
    store: 'runs',
    medium: 'firestore',
    holds:
      'Each document: the resume text, the job posting, the interview answers, the written resume, its design and its name.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'cover_letters',
    medium: 'firestore',
    holds: 'Cover letters and their edits.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'applications',
    medium: 'firestore',
    holds:
      'Each job application tracked: the role, company, stage and its dates, the posting as pasted, the salary posted, asked for and offered, and tags.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'application_activity',
    medium: 'firestore',
    holds: 'Each application’s stage changes and the notes written on it.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'interview_rounds',
    medium: 'firestore',
    holds:
      'Each interview round, and each event added from Google Calendar: its kind, time and time zone, format, place or meeting link, the candidate’s prep notes and reflection, and which Google event it matches.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'calendar_connections',
    medium: 'firestore',
    holds:
      'The connected Google calendar (#177): its name, the access Google granted, encrypted, when it last synced, and unreadable markers of the events dismissed. Deleted on disconnecting.',
    category: 'account',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'calendar_suggestions',
    medium: 'firestore',
    holds:
      'Each upcoming Google Calendar event not decided on yet: its title, times, place and meeting link. Never guests or the description. Deleted when it is added or dismissed, or seven days after it ends.',
    category: 'content',
    basis: 'contract',
    retention: {
      kind: 'ttl',
      hours:
        (CALENDAR_SYNC.windowDays + CALENDAR_SYNC.suggestionDays) *
        HOURS_PER_DAY,
    },
    on_account_deletion: 'erase',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'calendar_sync_jobs',
    medium: 'firestore',
    holds:
      'Which interview changes are still to be sent to Google Calendar. Ids and times only, deleted once sent.',
    category: 'operational',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'reminders',
    medium: 'firestore',
    holds:
      'Each reminder: its title, when it is due, whether it is done, and the application it is for.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'career_profiles',
    medium: 'firestore',
    holds: 'The career record built from resumes and answers.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'resume_versions',
    medium: 'firestore',
    holds:
      'Each resume in every language it has been translated to (#100), and the translations it was made with.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'shared_resumes',
    medium: 'firestore',
    holds:
      'Each resume the owner shared as a link (#142): the copy they published, contact details only when shown, and how many times it was viewed. Nothing about who viewed it.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'assessment_results',
    medium: 'firestore',
    holds:
      'For each skill the owner was assessed on (#146): the number of attempts, the best and latest score with their dates and time taken, how far through the questions they have come in each language, and whether the owner published it. Never the questions or the answers.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'pending_merges',
    medium: 'firestore',
    holds: 'A proposed change to the career record, holding two resumes.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'ttl', hours: 24 },
    on_account_deletion: 'erase',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'storage:exports/',
    medium: 'storage',
    holds: 'PDFs rendered from documents and letters.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'ttl', hours: EXPORT_RETENTION_DAYS * HOURS_PER_DAY },
    on_account_deletion: 'erase',
  },
  {
    store: 'storage:resumes/',
    medium: 'storage',
    holds:
      'Uploaded resume files. No longer written; swept by lifecycle within a day.',
    category: 'content',
    basis: 'contract',
    retention: { kind: 'not_retained' },
    on_account_deletion: 'erase',
  },
  {
    store: 'process_failures',
    medium: 'firestore',
    holds:
      'Which process failed, when, and how to retry it. Ids and codes only.',
    category: 'operational',
    basis: 'legitimate_interests',
    retention: { kind: 'ttl', hours: 30 * HOURS_PER_DAY },
    on_account_deletion: 'erase',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'guest_sessions',
    medium: 'firestore',
    holds:
      'When a guest (an account not yet signed up) started, and when their work expires. No content.',
    category: 'operational',
    basis: 'legitimate_interests',
    retention: { kind: 'ttl', hours: 7 * HOURS_PER_DAY },
    on_account_deletion: 'erase',
  },
  {
    store: 'rate_limits',
    medium: 'firestore',
    holds:
      "Request counts per hour, and the day's count of guest uploads. A guest's network address is never stored, only a keyed hash of it.",
    category: 'operational',
    basis: 'legitimate_interests',
    retention: { kind: 'ttl', hours: 48 },
    on_account_deletion: 'erase',
    ttl_field: 'expires_at',
  },
  {
    store: 'usage',
    medium: 'firestore',
    holds: 'This period’s usage counts and the purchased-credit balance.',
    category: 'account',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'users',
    medium: 'firestore',
    holds: 'Email address, the names given, and the app language.',
    category: 'account',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'auth',
    medium: 'auth',
    holds: 'The sign-in identity (email, provider, sign-in times).',
    category: 'account',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'subscriptions',
    medium: 'firestore',
    holds: 'The plan, its status and dates, and the provider’s reference.',
    category: 'financial',
    basis: 'legal_obligation',
    retention: { kind: 'legal_hold', years: FINANCIAL_RECORD_RETENTION_YEARS },
    on_account_deletion: 'legal_hold',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'purchases',
    medium: 'firestore',
    holds: 'What was bought, the amount, currency, status and date.',
    category: 'financial',
    basis: 'legal_obligation',
    retention: { kind: 'legal_hold', years: FINANCIAL_RECORD_RETENTION_YEARS },
    on_account_deletion: 'legal_hold',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'payment_events',
    medium: 'firestore',
    holds: 'Which provider notifications were applied, and when.',
    category: 'financial',
    basis: 'legal_obligation',
    retention: { kind: 'legal_hold', years: FINANCIAL_RECORD_RETENTION_YEARS },
    on_account_deletion: 'legal_hold',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'referral_codes',
    medium: 'firestore',
    holds: 'A member’s referral code, when it expires and how many used it.',
    category: 'operational',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'referrals',
    medium: 'firestore',
    holds:
      'Which code an account entered, whose it was, and when it first paid. Ids and dates only.',
    category: 'operational',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'coupons',
    medium: 'firestore',
    holds:
      'A coupon code’s hash, when it was made, and when and by which account it was redeemed.',
    category: 'operational',
    basis: 'contract',
    retention: { kind: 'until_deleted' },
    on_account_deletion: 'erase',
  },
  {
    store: 'commissions',
    medium: 'firestore',
    holds:
      'Referral commissions: the two account ids, the amount paid, the rate, the commission and its dates.',
    category: 'financial',
    basis: 'legal_obligation',
    retention: { kind: 'legal_hold', years: FINANCIAL_RECORD_RETENTION_YEARS },
    on_account_deletion: 'legal_hold',
    ttl_field: 'expires_ttl',
  },
  {
    store: 'account_deletions',
    medium: 'firestore',
    holds:
      'That an account was deleted: the account id, timestamps and counts.',
    category: 'operational',
    basis: 'legal_obligation',
    retention: {
      kind: 'legal_hold',
      years: DELETION_RECEIPT_RETENTION_YEARS,
    },
    on_account_deletion: 'receipt',
    ttl_field: 'expires_ttl',
  },
] as const satisfies readonly DataStore[];

/** Every store account deletion erases — the keys of the eraser table. */
export type ErasableStore = Extract<
  (typeof DATA_INVENTORY)[number],
  { on_account_deletion: 'erase' }
>['store'];

/** Every store kept on legal hold after deletion. */
export type LegalHoldStore = Extract<
  (typeof DATA_INVENTORY)[number],
  { on_account_deletion: 'legal_hold' }
>['store'];

export const ERASABLE_STORES = DATA_INVENTORY.filter(
  (s) => s.on_account_deletion === 'erase',
).map((s) => s.store) as ErasableStore[];

export const LEGAL_HOLD_STORES = DATA_INVENTORY.filter(
  (s) => s.on_account_deletion === 'legal_hold',
).map((s) => s.store) as LegalHoldStore[];

/**
 * A third party that receives personal data to run the product. The privacy
 * policy names every one of these.
 */
export interface Processor {
  name: string;
  purpose: string;
  receives: string;
  /** Where it processes, and the transfer safeguard. */
  location: string;
  /** How long it keeps what it receives, in its own terms. */
  retention: string;
}

export const PROCESSORS = [
  {
    name: 'Google Cloud / Firebase',
    purpose:
      'Hosting, database, file storage, sign-in, the document renderer, and bot protection (reCAPTCHA, through App Check).',
    receives:
      'Everything the product stores; for reCAPTCHA, signals about the browser and how the page is used.',
    location:
      'United States (us-central1). Standard Contractual Clauses and the EU–US Data Privacy Framework.',
    retention:
      'As this inventory states; point-in-time recovery keeps deleted data for up to 7 days.',
  },
  {
    name: 'Anthropic',
    purpose: 'The language model that analyses and writes.',
    receives:
      'Resume text, the job posting, interview answers and the career record, per request.',
    location: 'United States. Standard Contractual Clauses.',
    retention:
      'Not used for training. Deleted within 30 days, or not retained under zero-data-retention.',
  },
  {
    name: 'Synapset (Rocketbyte)',
    purpose: 'Writes skills assessment questions and grades the answers.',
    receives:
      'The name of the skill being assessed and, when grading, the chosen answers. No resume text, no account id and nothing else about the candidate.',
    location: 'United States (us-central1).',
    retention:
      'Questions are cached per skill for 30 days and shared by every account. Answers are not kept.',
  },
  {
    name: 'Sentry',
    purpose: 'Error and performance reporting.',
    receives:
      'Step names, timings, error types and the account id. Never content.',
    location:
      'United States. Standard Contractual Clauses and the EU–US Data Privacy Framework.',
    retention: 'Up to 90 days.',
  },
  {
    name: 'Umami',
    purpose: 'Cookieless visit counts on the website and the app.',
    receives:
      'Page addresses, the referring page, browser, device type, language and country, and three named steps (account created, checkout started, purchase completed). No cookies, no account id, no email and no content.',
    location: 'United States.',
    retention: '6 months.',
  },
  {
    name: 'PayPal',
    purpose: 'Payments, as an independent controller of payment data.',
    receives:
      'The account id and what is being bought. The buyer gives PayPal their payment details directly.',
    location: 'Worldwide, under PayPal’s own privacy statement.',
    retention: 'Under PayPal’s own legal obligations.',
  },
] as const satisfies readonly Processor[];

/** The inventory entry for a store, or undefined when it is not declared. */
export function inventoryEntry(store: string): DataStore | undefined {
  return DATA_INVENTORY.find((s) => s.store === store);
}

/** When a record kept on legal hold from `from` may be deleted. */
export function legalHoldExpiry(from: Date, years: number): Date {
  const until = new Date(from.getTime());
  until.setUTCFullYear(until.getUTCFullYear() + years);
  return until;
}
