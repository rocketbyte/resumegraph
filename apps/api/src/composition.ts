import {
  createPipeline,
  makeProfileMerger,
  makeProfileStructurer,
  makeResumeTranslator,
  type ModelRouting,
  type Pipeline,
} from '@resumegraph/agents';
import type { Context } from 'hono';
import { MANUAL_PROVIDER, MisconfiguredError } from '@resumegraph/core';
import type {
  CareerProfileStore,
  DeletionLedger,
  FinancialRecordHold,
  IdentityDirectory,
  GuestSessionStore,
  PersonalDataExport,
  ResumeVersionStore,
  ApplicationStore,
  InterviewRoundStore,
  CalendarConnectionStore,
  CalendarSuggestionStore,
  ReminderStore,
  SharedResumeStore,
  AssessmentProvider,
  AssessmentResultStore,
  CoverLetterStore,
  DocumentRenderer,
  PendingMergeStore,
  LlmPort,
  PaymentPort,
  ProfileStore,
  TemplateConfigStore,
  PurchaseStore,
  RateLimiter,
  ReferralStore,
  CouponStore,
  FailureLog,
  ResumeExtractor,
  ResumeFileStore,
  RunStore,
  SubscriptionStore,
  UsageMeter,
  UsageView,
} from '@resumegraph/core';
import { createAnthropicLlm } from './adapters/anthropic-llm.js';
import { createLoadTestLlm, readLoadTestLatency } from './dev/load-test-llm.js';
import { createFirestoreRunStore } from './adapters/firestore-run-store.js';
import { createFirestoreApplicationStore } from './adapters/firestore-application-store.js';
import { createFirestoreInterviewRoundStore } from './adapters/firestore-interview-round-store.js';
import { createFirestoreCalendarConnectionStore } from './adapters/firestore-calendar-connection-store.js';
import { createFirestoreCalendarSuggestionStore } from './adapters/firestore-calendar-suggestion-store.js';
import { createGoogleCalendar } from './adapters/google-calendar.js';
import { createSealer } from './calendar/seal.js';
import { makeCalendarSync, type CalendarSync } from './calendar/sync.js';
import { createFirestoreReminderStore } from './adapters/firestore-reminder-store.js';
import { createFirestoreCoverLetterStore } from './adapters/firestore-cover-letter-store.js';
import { createFirestoreProfileStore } from './adapters/firestore-profile-store.js';
import { createFirestoreCareerProfileStore } from './adapters/firestore-career-profile-store.js';
import { createFirestorePendingMergeStore } from './adapters/firestore-pending-merge-store.js';
import { createFirestoreTemplateConfigStore } from './adapters/firestore-template-config-store.js';
import { createCloudStorageFileStore } from './adapters/cloud-storage-file-store.js';
import {
  createGotenbergRenderer,
  readGotenbergConfig,
} from './adapters/gotenberg-renderer.js';
import { loadExportAssets } from './export/assets.js';
import { createResumeExtractor } from './adapters/resume-extractor.js';
import {
  createFirebaseCustomTokenMinter,
  createFirebaseIdentityResolver,
  createFirebaseTokenVerifier,
} from './adapters/firebase-auth.js';
import type { TokenVerifier } from './routes/guest.js';
import { makeGuestExpiry, type GuestExpiry } from './account/guest-expiry.js';
import { createFirestoreUsageCounters } from './metering/counters.js';
import { createMeter, makeUsageView } from './metering/policy.js';
import { createFirestoreSubscriptionStore } from './adapters/firestore-subscription-store.js';
import { createFirestorePurchaseStore } from './adapters/firestore-purchase-store.js';
import {
  createPayPalClient,
  readPayPalConfig,
  readPlanIdMap,
} from './adapters/paypal/client.js';
import { createPayPalPayments, PAYPAL } from './adapters/paypal/payments.js';
import { createFirestorePaymentState } from './payments/state.js';
import {
  makeStopRefundedBilling,
  stoppingRefundedBilling,
} from './payments/refund.js';
import {
  createReconciler,
  makeReconcileSweep,
  type ReconcileSweep,
} from './billing/reconcile.js';
import {
  makeApplyPaymentEvent,
  type ApplyPaymentEvent,
} from './payments/apply.js';
import {
  devIdentityResolver,
  requiringVerifiedEmail,
  guestGate,
  type CustomTokenMinter,
  type IdentityResolver,
  type OwnerResolver,
} from './auth.js';
import {
  createInMemoryCareerProfileStore,
  createInMemoryPendingMergeStore,
  createInMemoryApplicationStore,
  createInMemoryInterviewRoundStore,
  createInMemoryCalendarConnectionStore,
  createInMemoryCalendarSuggestionStore,
  type InMemoryCalendarJobs,
  createInMemoryReminderStore,
  createInMemoryCoverLetterStore,
  createInMemoryFileStore,
  createInMemoryPaymentState,
  createInMemoryProfileStore,
  createInMemoryPurchaseStore,
  createInMemoryRunStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
  createInMemoryRateLimiter,
  createInMemoryFailureLog,
  createInMemoryDeletionLedger,
  createInMemoryFinancialHold,
  createInMemoryIdentityDirectory,
  createInMemoryGuestSessionStore,
  createInMemoryResumeVersionStore,
  createInMemorySharedResumeStore,
  createInMemoryAssessmentResultStore,
  createInMemoryReferralStore,
  createInMemoryCouponStore,
  type InMemoryReferralData,
} from './dev/memory.js';
import { createFirestoreReferralStore } from './adapters/firestore-referral-store.js';
import { createFirestoreCouponStore } from './adapters/firestore-coupon-store.js';
import { createFirestoreRateLimiter } from './adapters/firestore-rate-limiter.js';
import { createFirebaseIdentityDirectory } from './adapters/firebase-identity-directory.js';
import { createFirestoreGuestSessionStore } from './adapters/firestore-guest-session-store.js';
import {
  makeGuestLimit,
  readGuestLimitConfig,
  type GuestLimit,
  type GuestLimitConfig,
} from './metering/guest-limit.js';
import { createFirestoreDeletionLedger } from './adapters/firestore-deletion-ledger.js';
import { createFirestoreFinancialHold } from './adapters/firestore-financial-hold.js';
import { createFirestoreResumeVersionStore } from './adapters/firestore-resume-version-store.js';
import { createFirestoreSharedResumeStore } from './adapters/firestore-shared-resume-store.js';
import { createFirestoreAssessmentResultStore } from './adapters/firestore-assessment-result-store.js';
import {
  createSynapsetAssessmentProvider,
  unavailableAssessmentProvider,
} from './adapters/synapset-assessments.js';
import {
  makePublicLimit,
  readPublicLimitConfig,
  type PublicLimit,
  type PublicLimitConfig,
} from './metering/public-limit.js';
import {
  makeAccountDeletion,
  type AccountDeletion,
  type Erasers,
} from './account/deletion.js';
import { buildPersonalDataExport } from './account/export.js';
import { readAppCheckMode, type AppCheckConfig } from './app-check.js';
import { getAppCheckAdmin } from './firebase.js';
import { createFirestoreFailureLog } from './adapters/firestore-failure-log.js';
import {
  makeReportFailure,
  makeResolveFailure,
  type ReportFailure,
  type ResolveFailure,
} from './failures.js';
import { makeRateLimit, type RateLimit } from './metering/rate-limit.js';
import { Sentry, sentryTracer, setOwner, traceStore } from './telemetry.js';

/**
 * Per-node model routing from env (concrete ids resolved here, not in the graph).
 *
 * Defaults chosen from measurement, not habit — see `llm-cost-optimization`.
 * Output tokens are ~71% of a run's cost, so the tier per node dominates the
 * bill: `job_analyst` does mechanical extraction and runs on the cheapest tier,
 * `gap_analyst` makes the strong/partial/none judgement, and `writer` produces
 * the largest output. Every tier stays overridable per environment.
 */
export function routingFromEnv(): ModelRouting {
  return {
    writerModel: process.env['CVGS_WRITER_MODEL'] ?? 'claude-sonnet-5',
    analystModel: process.env['CVGS_ANALYST_MODEL'] ?? 'claude-sonnet-5',
    extractorModel: process.env['CVGS_EXTRACTOR_MODEL'] ?? 'claude-haiku-4-5',
    // Translation is transcription into another language: the cheapest tier.
    translatorModel: process.env['CVGS_TRANSLATOR_MODEL'] ?? 'claude-haiku-4-5',
  };
}

/**
 * The payment stack, or absent.
 *
 * Absent is a supported state, not a broken one: with no provider credentials
 * the API serves every other route normally and only the purchase routes report
 * themselves unavailable. Local dev, tests, and forks all run this way, so the
 * unconfigured path is the same code minus the provider rather than a second
 * untested one.
 */
export interface PaymentStack {
  port: PaymentPort;
  apply: ApplyPaymentEvent;
  returnUrl: string;
  cancelUrl: string;
}

/**
 * Everything the API's routes depend on, chosen once in the composition root.
 * Interfaces only — ports, decorated stores, and the reporting functions — so a
 * route never reaches an SDK. (Named `RunsDeps` until #156, from when it served
 * only the runs routes.)
 */
export interface ApiDeps {
  pipeline: Pipeline;
  runStore: RunStore;
  coverLetterStore: CoverLetterStore;
  /** The job applications the candidate tracks, and their logs (#122). */
  applicationStore: ApplicationStore;
  /** Interview rounds on those applications (#126). */
  interviewRoundStore: InterviewRoundStore;
  /** The connected Google calendars, and the changes waiting for them (#177). */
  calendarConnectionStore: CalendarConnectionStore;
  /** Google events the owner has not decided on (#177). */
  calendarSuggestionStore: CalendarSuggestionStore;
  /** Keeps both calendars in step. Absent when not configured: nothing of it is shown. */
  calendarSync?: CalendarSync;
  /** The owner's reminders (#127). */
  reminderStore: ReminderStore;
  profileStore: ProfileStore;
  /** The candidate's career record — NOT `profileStore`, which is the account. */
  careerProfileStore: CareerProfileStore;
  /** Merge proposals, held server-side and expiring (#41). */
  pendingMergeStore: PendingMergeStore;
  /** One document → a structured resume. Costs a model call. */
  profileStructurer: ReturnType<typeof makeProfileStructurer>;
  /** How an incoming resume relates to the record. May cost nothing. */
  profileMerger: ReturnType<typeof makeProfileMerger>;
  templateConfigStore: TemplateConfigStore;
  fileStore: ResumeFileStore;
  extractor: ResumeExtractor;
  meter: UsageMeter;
  usageView: (uid: string) => Promise<UsageView>;
  subscriptionStore: SubscriptionStore;
  purchaseStore: PurchaseStore;
  /** Referral codes, claims and commissions (#160). */
  referralStore: ReferralStore;
  /** One-use coupons for a complimentary plan (#164). */
  couponStore: CouponStore;
  payments?: PaymentStack;
  owner: OwnerResolver;
  /** Refuses an account's request over its hourly limit for costly unmetered work. */
  rateLimit: RateLimit;
  /** Guest limits: per network, and the day's guest import budget (#117). */
  guestLimit: GuestLimit;
  /** Limits on the public share endpoints, per network (#142). */
  publicLimit: PublicLimit;
  /** When each guest started; read by the guest expiry sweep (#117). */
  guestSessions: GuestSessionStore;
  /** The sign-in identities — whether one is still a guest (#117). */
  identityDirectory: IdentityDirectory;
  /** Verifies a guest's ID token presented to a claim (#117). */
  verifyGuestToken: TokenVerifier;
  /** Erases guests whose 7 days are up (#117). */
  guestExpiry: GuestExpiry;
  /** Failed processes, audited so they can be retried. */
  failureLog: FailureLog;
  /** Reports a failure a route handled itself, and audits it when it is retryable. */
  reportFailure: ReportFailure;
  /** Marks a process's open failures on a subject resolved once it succeeds. */
  resolveFailure: ResolveFailure;
  /** Owner id plus the token's email — used only by `/me`. */
  identity: IdentityResolver;
  /** Signs the browser extension in as the verified caller (#141). */
  mintCustomToken: CustomTokenMinter;
  /**
   * Producing the resume as a PDF, or absent when the renderer is not
   * configured. Absent is a supported state: the export route reports itself
   * unavailable and every other route is unaffected.
   */
  documentRenderer?: DocumentRenderer;
  /**
   * What the configured renderer would stamp on its output.
   *
   * Held beside the port because the CACHE needs it before a render happens —
   * a cache hit must be able to prove it was produced by the renderer running
   * now, and asking the renderer would mean starting the render the cache
   * exists to avoid.
   */
  rendererVersion?: string;
  /** Deleting the caller's account, and finishing deletions that failed (#28). */
  accountDeletion: AccountDeletion;
  /**
   * Re-reads every subscription the provider may still bill, and checks the
   * notification setup (`paymentReconcileSweep`). Absent without payments.
   */
  reconcileSweep?: ReconcileSweep;
  /** Everything held about the caller, as their copy (#28). */
  personalDataExport: (uid: string) => Promise<PersonalDataExport>;
  /** Whether requests must carry an App Check token, and how to verify one (#98). */
  appCheck: AppCheckConfig;
  /** Every language each resume has been in (#100). */
  resumeVersionStore: ResumeVersionStore;
  /** Resumes shared as links, and their counts (#142). */
  sharedResumeStore: SharedResumeStore;
  /** Assessment questions and grading (#146); unavailable when not configured. */
  assessmentProvider: AssessmentProvider;
  /** Each account's assessment scores, one per topic (#146). */
  assessmentResultStore: AssessmentResultStore;
  /** Translates a batch of resume strings. Costs a model call. */
  translator: ReturnType<typeof makeResumeTranslator>;
}

export interface DepOverrides {
  llm?: LlmPort;
  runStore?: RunStore;
  coverLetterStore?: CoverLetterStore;
  applicationStore?: ApplicationStore;
  interviewRoundStore?: InterviewRoundStore;
  calendarConnectionStore?: CalendarConnectionStore;
  calendarSuggestionStore?: CalendarSuggestionStore;
  /** Stands in for the settings, with a `fetch` that reaches no real Google. */
  googleCalendar?: GoogleCalendarSettings;
  reminderStore?: ReminderStore;
  profileStore?: ProfileStore;
  careerProfileStore?: CareerProfileStore;
  pendingMergeStore?: PendingMergeStore;
  templateConfigStore?: TemplateConfigStore;
  fileStore?: ResumeFileStore;
  extractor?: ResumeExtractor;
  meter?: UsageMeter;
  usageView?: (uid: string) => Promise<UsageView>;
  subscriptionStore?: SubscriptionStore;
  purchaseStore?: PurchaseStore;
  referralStore?: ReferralStore;
  couponStore?: CouponStore;
  payments?: PaymentStack;
  owner?: OwnerResolver;
  identity?: IdentityResolver;
  mintCustomToken?: CustomTokenMinter;
  rateLimiter?: RateLimiter;
  failureLog?: FailureLog;
  routing?: ModelRouting;
  documentRenderer?: DocumentRenderer;
  rendererVersion?: string;
  identityDirectory?: IdentityDirectory;
  deletionLedger?: DeletionLedger;
  financialHold?: FinancialRecordHold;
  appCheck?: AppCheckConfig;
  resumeVersionStore?: ResumeVersionStore;
  sharedResumeStore?: SharedResumeStore;
  assessmentProvider?: AssessmentProvider;
  assessmentResultStore?: AssessmentResultStore;
  guestSessionStore?: GuestSessionStore;
  guestLimitConfig?: GuestLimitConfig;
  publicLimitConfig?: PublicLimitConfig;
  verifyGuestToken?: TokenVerifier;
}

/**
 * Whether this process is the deployed Cloud Functions / Cloud Run runtime.
 * Deploy-time discovery loads the module without these variables, so it reads
 * as not deployed.
 */
export function isDeployedRuntime(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return Boolean(env['K_SERVICE'] ?? env['FUNCTION_TARGET']);
}

/**
 * The document renderer, or absent.
 *
 * Two things must both be present: the service's location, and the document
 * bundle in the deployed artifact. Either missing is a misconfiguration that is
 * reported at startup and answered as "export unavailable" — never as a failure
 * at the moment a candidate asks for their file.
 */
function buildDocumentRenderer():
  { renderer: DocumentRenderer; version: string } | undefined {
  const config = readGotenbergConfig();
  if (!config) {
    const message =
      '[export] CVGS_RENDER_URL is not set; PDF export will report itself ' +
      'unavailable. See apps/api/.env.deploy.example.';
    /*
     * Reported where it is a misconfiguration: a deployed runtime. A local API
     * has no renderer by design, and reported this on every start (Sentry
     * RESUME-GRAPH-API-1D), which buried the one report that would matter.
     */
    if (isDeployedRuntime()) {
      console.error(message);
      Sentry.captureMessage(message, 'error');
    } else {
      console.warn(message);
    }
    return undefined;
  }
  const assets = loadExportAssets();
  if (!assets) {
    // `loadExportAssets` logged which file; the operator hears it here too.
    Sentry.captureMessage(
      '[export] the document bundle could not be read; PDF export is unavailable',
      'error',
    );
    return undefined;
  }

  const renderer = createGotenbergRenderer(config, assets);
  return { renderer, version: renderer.version };
}

/**
 * Why this deployment must not serve requests, or null.
 *
 * Dev auth takes the caller's identity from a request header, and the memory
 * store keeps every account's data in one process that forgets it on restart.
 * Either in a deployed runtime would serve real people on those terms. Checked
 * per request rather than at load: deploy-time discovery loads this module
 * without `K_SERVICE`/`FUNCTION_TARGET`, and throwing there breaks the deploy.
 */
export function deployedMisconfiguration(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  if (!isDeployedRuntime(env)) return null;
  if (env['CVGS_AUTH'] === 'dev') return 'CVGS_AUTH=dev in a deployed runtime';
  if (env['CVGS_STORE'] === 'memory') {
    return 'CVGS_STORE=memory in a deployed runtime';
  }
  // A canned model serving real users would hand them sample resumes.
  if (env['CVGS_LLM'] === 'fake' && env['CVGS_LOAD_TEST'] !== '1') {
    return 'CVGS_LLM=fake in a deployed runtime without CVGS_LOAD_TEST=1';
  }
  // The load-test meter never refuses; in front of the real model it would
  // hand out unlimited billable runs.
  if (env['CVGS_LOAD_TEST'] === '1' && env['CVGS_LLM'] !== 'fake') {
    return 'CVGS_LOAD_TEST=1 in a deployed runtime without CVGS_LLM=fake';
  }
  return null;
}

/** The Firebase projects that hold real users' data (`.firebaserc`: `prod`). */
export const PRODUCTION_PROJECTS: readonly string[] = ['resume-graph-stack'];

/**
 * The mirror of {@link deployedMisconfiguration}: a server running on a
 * developer's machine must never read or write production data. It may use the
 * in-memory stores, the emulators, or a named non-production project (staging);
 * an unset project is refused too, because the Admin SDK would fall back to
 * whatever project the machine's default credentials name.
 */
export function localProductionAccess(
  env: NodeJS.ProcessEnv = process.env,
): string | null {
  if (isDeployedRuntime(env)) return null;
  if (env['CVGS_STORE'] === 'memory' || env['FIRESTORE_EMULATOR_HOST']) {
    return null;
  }
  const project = env['GOOGLE_CLOUD_PROJECT'] ?? env['GCLOUD_PROJECT'];
  if (!project) {
    return 'a local server with real Firestore needs GOOGLE_CLOUD_PROJECT set to a non-production project';
  }
  if (PRODUCTION_PROJECTS.includes(project)) {
    return `a local server must not use the production project (${project}); use CVGS_STORE=memory, the emulators, or staging`;
  }
  return null;
}

/**
 * Dev claims: the body token IS a guest uid, issued now. Dev auth already
 * trusts a header for identity; a deployed runtime refuses dev auth entirely.
 */
const devTokenVerifier: TokenVerifier = async (token) => ({
  uid: token,
  sign_in_provider: 'anonymous',
  iat: Math.floor(Date.now() / 1000),
});

function defaultIdentityResolver(): IdentityResolver {
  return refusingWhenMisconfigured(
    process.env['CVGS_AUTH'] === 'dev'
      ? devIdentityResolver
      : requiringVerifiedEmail(createFirebaseIdentityResolver()),
  );
}

/** No request resolves an identity while the deployment is misconfigured. */
function refusingWhenMisconfigured<R extends (c: Context) => unknown>(
  resolver: R,
): R {
  return ((c: Context) => {
    const misconfigured = deployedMisconfiguration();
    if (misconfigured) throw new MisconfiguredError(misconfigured);
    return resolver(c);
  }) as R;
}

/**
 * Attribute the current trace to the account, by decorating the resolver rather
 * than adding a middleware.
 *
 * A middleware would have to resolve the owner a second time to know it, and
 * resolving means verifying a Firebase ID token — a real cost paid on every
 * request to learn something the request has already computed. The resolver is
 * the one place the uid becomes known, so it is the right place to record it.
 */
function withOwnerReporting(resolver: OwnerResolver): OwnerResolver {
  return async (c) => {
    const uid = await resolver(c);
    setOwner(uid);
    return uid;
  };
}

/**
 * Build the payment stack, or return undefined when it is not configured.
 *
 * Every credential is read HERE, at build time of the composition root, and the
 * adapter reads them again per call — `readPayPalConfig` is what runs during
 * deploy-time discovery, where nothing is bound, and it answers "not configured"
 * rather than capturing `undefined` into a client that then fails every request.
 */
function buildPayments(
  subscriptions: SubscriptionStore,
  purchases: PurchaseStore,
  counters: ReturnType<typeof createFirestoreUsageCounters>,
  memory: boolean,
  /** The in-memory referral data, so a dev payment can earn a commission. */
  referralData?: InMemoryReferralData,
): PaymentStack | undefined {
  const config = readPayPalConfig();
  if (!config) return undefined;

  const appUrl = (process.env['CVGS_APP_URL'] ?? '').replace(/\/$/, '');
  if (!appUrl) {
    const message =
      '[payments] CVGS_APP_URL is not set; checkout has nowhere to return the ' +
      'buyer. Payment routes will report themselves unavailable.';
    console.error(message);
    Sentry.captureMessage(message, 'error');
    return undefined;
  }

  const state = memory
    ? createInMemoryPaymentState(
        subscriptions,
        purchases,
        counters,
        undefined,
        referralData,
      )
    : createFirestorePaymentState();

  const port = createPayPalPayments(
    createPayPalClient(config),
    readPlanIdMap(),
  );
  return {
    port,
    // A refund that ends a subscription also stops the provider billing it.
    apply: stoppingRefundedBilling(
      makeApplyPaymentEvent(state, PAYPAL),
      makeStopRefundedBilling(port, subscriptions),
    ),
    returnUrl: `${appUrl}/billing/return`,
    cancelUrl: `${appUrl}/settings?checkout=cancelled`,
  };
}

export interface GoogleCalendarSettings {
  clientId: string;
  clientSecret: string;
  tokenKey: string;
  appUrl: string;
  webhookUrl?: string;
  fetch?: typeof fetch;
}

/**
 * The Google Calendar connection's settings, or absent (#177). An empty client
 * id is how the feature is kept off, so it says nothing; a client id with
 * something else missing is a mistake, and is reported.
 */
export function readGoogleCalendarSettings(
  env: NodeJS.ProcessEnv = process.env,
): GoogleCalendarSettings | undefined {
  const clientId = env['GOOGLE_CALENDAR_CLIENT_ID']?.trim();
  if (!clientId) return undefined;
  const clientSecret = env['GOOGLE_CALENDAR_CLIENT_SECRET']?.trim();
  const tokenKey = env['CALENDAR_TOKEN_KEY']?.trim();
  const appUrl = (env['CVGS_APP_URL'] ?? '').replace(/\/$/, '');
  if (!clientSecret || !tokenKey || !appUrl) {
    /* Deploy-time discovery binds no secret; only a running service can judge. */
    if (isDeployedRuntime(env)) {
      const message =
        '[calendar] GOOGLE_CALENDAR_CLIENT_ID is set, but the client secret, ' +
        'CALENDAR_TOKEN_KEY or CVGS_APP_URL is missing; Google Calendar is off.';
      console.error(message);
      Sentry.captureMessage(message, 'error');
    }
    return undefined;
  }
  const webhookUrl = env['GOOGLE_CALENDAR_WEBHOOK_URL']?.trim();
  return {
    clientId,
    clientSecret,
    tokenKey,
    appUrl,
    ...(webhookUrl && { webhookUrl }),
  };
}

/**
 * The same async function, reporting what it throws before re-throwing it — for
 * a dependency whose caller deliberately degrades on failure (the usage view
 * keeps the stored subscription when the provider is down), so the degradation
 * is visible instead of silent.
 */
function reportingFailures<A extends unknown[], R>(
  fn: (...args: A) => Promise<R>,
  report: (error: unknown) => void,
): (...args: A) => Promise<R> {
  return (...args) =>
    fn(...args).catch((error: unknown) => {
      report(error);
      throw error;
    });
}

/**
 * The real meter, which a load test still exercises — the same transaction per
 * reservation — but which never refuses, so one synthetic account can run more
 * than its plan's allowance. Only with `CVGS_LOAD_TEST=1`, which
 * `deployedMisconfiguration` allows only alongside the fake model: an
 * unrefusing meter in front of a real model would be the costly failure.
 */
function neverRefusing(meter: UsageMeter): UsageMeter {
  return {
    async reserve(owner_id, operation = 'run') {
      return (
        (await meter.reserve(owner_id, operation)) ?? {
          id: 'load-test',
          owner_id,
          operation,
          source: 'allowance',
        }
      );
    },
    async release(reservation) {
      if (reservation.id !== 'load-test') await meter.release(reservation);
    },
  };
}

/**
 * Composition root. Production wiring uses the Anthropic adapter + Firestore
 * store + allow-all meter (real metering lands in #8) + dev owner (real auth in
 * #7). Tests pass overrides (fake LLM + in-memory store) so the whole flow runs
 * offline. Adapters are constructed lazily; no network/key access happens here.
 */
export function buildDeps(overrides: DepOverrides = {}): ApiDeps {
  const llm =
    overrides.llm ??
    (process.env['CVGS_LLM'] === 'fake'
      ? createLoadTestLlm({ latencyMs: readLoadTestLatency() })
      : createAnthropicLlm());
  /*
   * Built once per instance, not per request: reading the bundle off disk and
   * hashing 1.4MB is startup work, and doing it per export would add it to every
   * cold render for no benefit.
   */
  const rendering = overrides.documentRenderer
    ? undefined
    : buildDocumentRenderer();
  const ownerOverride = overrides.owner;
  // `CVGS_STORE=memory` runs the whole stack with in-process stores — no Firebase
  // (dev only). Otherwise the launch gate uses the capped Firestore meter.
  const memory = process.env['CVGS_STORE'] === 'memory';
  const counters = memory
    ? createInMemoryUsageCounters()
    : createFirestoreUsageCounters();

  const subscriptionStore =
    overrides.subscriptionStore ??
    (memory
      ? createInMemorySubscriptionStore()
      : createFirestoreSubscriptionStore());
  const purchaseStore =
    overrides.purchaseStore ??
    (memory ? createInMemoryPurchaseStore() : createFirestorePurchaseStore());

  const memoryReferrals = memory ? createInMemoryReferralStore() : undefined;
  const referralStore = traceStore(
    'referrals',
    overrides.referralStore ??
      memoryReferrals ??
      createFirestoreReferralStore(),
  );

  const couponStore = traceStore(
    'coupons',
    overrides.couponStore ??
      (memory
        ? createInMemoryCouponStore(subscriptionStore)
        : createFirestoreCouponStore()),
  );

  const payments =
    overrides.payments ??
    buildPayments(
      subscriptionStore,
      purchaseStore,
      counters,
      memory,
      memoryReferrals?.data,
    );
  /*
   * Observability is applied HERE, as a decorator around a dependency at the one
   * place that dependency is already being chosen — not written into the
   * adapters. Five adapters stay unedited, `libs/core` and `libs/agents` gain no
   * dependency, and there is one place to look for what is instrumented.
   *
   * Every wrapper is transparent: it returns what the wrapped call returned and
   * re-raises what it threw, and it degrades to a plain call when Sentry is not
   * initialized. The in-memory dev stores are wrapped by the same code, so a
   * trace has the same shape locally as in production.
   */
  const failureLog = traceStore(
    'process_failures',
    overrides.failureLog ??
      (memory ? createInMemoryFailureLog() : createFirestoreFailureLog()),
  );
  const reportFailure = makeReportFailure(failureLog);

  /*
   * One reconciler for the meter and the usage view, so its per-account
   * throttle bounds provider calls across both. A stale record (past its
   * period end) is re-read before it is enforced or shown.
   */
  const reconcile =
    payments &&
    reportingFailures(
      createReconciler(payments.port, payments.apply, subscriptionStore),
      (error) =>
        void reportFailure(error, {
          process: 'store.read',
          step: 'subscription_reconcile',
        }),
    );

  const runStore = traceStore(
    'runs',
    overrides.runStore ??
      (memory ? createInMemoryRunStore() : createFirestoreRunStore()),
  );
  const coverLetterStore = traceStore(
    'cover_letters',
    overrides.coverLetterStore ??
      (memory
        ? createInMemoryCoverLetterStore()
        : createFirestoreCoverLetterStore()),
  );
  const applicationStore = traceStore(
    'applications',
    overrides.applicationStore ??
      (memory
        ? createInMemoryApplicationStore()
        : createFirestoreApplicationStore()),
  );
  /* Shared, because a round and its waiting change are written together (#177). */
  const memoryCalendarJobs: InMemoryCalendarJobs = new Map();
  const interviewRoundStore = traceStore(
    'interview_rounds',
    overrides.interviewRoundStore ??
      (memory
        ? createInMemoryInterviewRoundStore(memoryCalendarJobs)
        : createFirestoreInterviewRoundStore()),
  );
  const calendarConnectionStore = traceStore(
    'calendar_connections',
    overrides.calendarConnectionStore ??
      (memory
        ? createInMemoryCalendarConnectionStore(memoryCalendarJobs)
        : createFirestoreCalendarConnectionStore()),
  );
  const calendarSuggestionStore = traceStore(
    'calendar_suggestions',
    overrides.calendarSuggestionStore ??
      (memory
        ? createInMemoryCalendarSuggestionStore()
        : createFirestoreCalendarSuggestionStore()),
  );
  const reminderStore = traceStore(
    'reminders',
    overrides.reminderStore ??
      (memory ? createInMemoryReminderStore() : createFirestoreReminderStore()),
  );
  const profileStore = traceStore(
    'profiles',
    overrides.profileStore ??
      (memory ? createInMemoryProfileStore() : createFirestoreProfileStore()),
  );
  /*
   * The career record. In memory in dev exactly like the others — but note
   * this is the one store whose contents a candidate expects to survive
   * indefinitely, so `CVGS_STORE=memory` losing it on restart is a dev-only
   * property worth remembering when testing the surface.
   */
  const careerProfileStore = traceStore(
    'career_profiles',
    overrides.careerProfileStore ??
      (memory
        ? createInMemoryCareerProfileStore()
        : createFirestoreCareerProfileStore()),
  );
  const pendingMergeStore = traceStore(
    'pending_merges',
    overrides.pendingMergeStore ??
      (memory
        ? createInMemoryPendingMergeStore()
        : createFirestorePendingMergeStore()),
  );
  const fileStore = traceStore(
    'resume_files',
    overrides.fileStore ??
      (memory ? createInMemoryFileStore() : createCloudStorageFileStore()),
  );
  const resumeVersionStore = traceStore(
    'resume_versions',
    overrides.resumeVersionStore ??
      (memory
        ? createInMemoryResumeVersionStore()
        : createFirestoreResumeVersionStore()),
  );
  const sharedResumeStore = traceStore(
    'shared_resumes',
    overrides.sharedResumeStore ??
      (memory
        ? createInMemorySharedResumeStore()
        : createFirestoreSharedResumeStore()),
  );
  const assessmentResultStore = traceStore(
    'assessment_results',
    overrides.assessmentResultStore ??
      (memory
        ? createInMemoryAssessmentResultStore()
        : createFirestoreAssessmentResultStore()),
  );
  /*
   * Synapset, when both its URL and key are set; otherwise the section says it
   * is unavailable and nothing else changes (#146). The key is a runtime secret
   * (Secret Manager in a deployment), the URL plain config.
   */
  const synapsetUrl = process.env['SYNAPSET_URL']?.trim();
  const synapsetKey = process.env['SYNAPSET_API_KEY']?.trim();
  const assessmentProvider =
    overrides.assessmentProvider ??
    (synapsetUrl && synapsetKey
      ? createSynapsetAssessmentProvider({
          url: synapsetUrl,
          apiKey: synapsetKey,
        })
      : unavailableAssessmentProvider);
  const rateLimiter = traceStore(
    'rate_limits',
    overrides.rateLimiter ??
      (memory ? createInMemoryRateLimiter() : createFirestoreRateLimiter()),
  );

  const guestSessions = traceStore(
    'guest_sessions',
    overrides.guestSessionStore ??
      (memory
        ? createInMemoryGuestSessionStore()
        : createFirestoreGuestSessionStore()),
  );
  const identityDirectory =
    overrides.identityDirectory ??
    (memory
      ? createInMemoryIdentityDirectory()
      : createFirebaseIdentityDirectory());

  const calendarSettings =
    overrides.googleCalendar ?? readGoogleCalendarSettings();
  const calendarSync =
    calendarSettings &&
    makeCalendarSync({
      google: createGoogleCalendar({
        ...calendarSettings,
        redirectUrl: `${calendarSettings.appUrl}/calendar/google/return`,
      }),
      sealer: createSealer(calendarSettings.tokenKey),
      connections: calendarConnectionStore,
      suggestions: calendarSuggestionStore,
      rounds: interviewRoundStore,
      applications: applicationStore,
      appUrl: calendarSettings.appUrl,
      notifications: Boolean(calendarSettings.webhookUrl),
      reportFailure,
      resolveFailure: makeResolveFailure(failureLog, reportFailure),
    });

  /*
   * Account deletion erases through the same stores every route uses, so what
   * it deletes is what the product wrote — there is no second map of where
   * data lives to drift from the first. The inventory in `libs/core` names the
   * stores; this table says how to erase each, and must name every one.
   */
  const erasers: Erasers = {
    runs: (uid) => runStore.removeAllForOwner(uid),
    cover_letters: (uid) => coverLetterStore.removeAllForOwner(uid),
    applications: (uid) => applicationStore.removeAllForOwner(uid),
    application_activity: (uid) =>
      applicationStore.removeAllActivityForOwner(uid),
    interview_rounds: (uid) => interviewRoundStore.removeAllForOwner(uid),
    /* Disconnecting withdraws the access at Google too (#177). With the feature
       off there is no client to do it with, and the record still goes. */
    calendar_connections: async (uid) =>
      (await (calendarSync
        ? calendarSync.disconnect(uid)
        : calendarConnectionStore.remove(uid)))
        ? 1
        : 0,
    calendar_suggestions: (uid) =>
      calendarSuggestionStore.removeAllForOwner(uid),
    calendar_sync_jobs: (uid) => calendarConnectionStore.removeJobs(uid),
    reminders: (uid) => reminderStore.removeAllForOwner(uid),
    career_profiles: async (uid) => {
      const existed = (await careerProfileStore.get(uid)) !== null;
      await careerProfileStore.remove(uid);
      return existed ? 1 : 0;
    },
    pending_merges: (uid) => pendingMergeStore.removeAllForOwner(uid),
    resume_versions: (uid) => resumeVersionStore.removeAllForOwner(uid),
    shared_resumes: (uid) => sharedResumeStore.removeAllForOwner(uid),
    assessment_results: (uid) => assessmentResultStore.removeAllForOwner(uid),
    'storage:exports/': (uid) => fileStore.deletePrefix(`exports/${uid}/`),
    'storage:resumes/': (uid) => fileStore.deletePrefix(`resumes/${uid}/`),
    process_failures: (uid) => failureLog.removeAllForOwner(uid),
    rate_limits: (uid) => rateLimiter.forget(`${uid}:`),
    usage: async (uid) => ((await counters.remove(uid)) ? 1 : 0),
    users: async (uid) => ((await profileStore.remove(uid)) ? 1 : 0),
    guest_sessions: async (uid) => ((await guestSessions.remove(uid)) ? 1 : 0),
    referral_codes: (uid) => referralStore.removeCodes(uid),
    referrals: (uid) => referralStore.removeReferral(uid),
    coupons: (uid) => couponStore.removeRedeemedBy(uid),
  };

  const accountDeletion = makeAccountDeletion({
    ledger: traceStore(
      'account_deletions',
      overrides.deletionLedger ??
        (memory
          ? createInMemoryDeletionLedger()
          : createFirestoreDeletionLedger()),
    ),
    identity: identityDirectory,
    erasers,
    financialHold:
      overrides.financialHold ??
      (memory ? createInMemoryFinancialHold() : createFirestoreFinancialHold()),
    cancelSubscription: async (uid) => {
      const subscription = await subscriptionStore.get(uid);
      /* Nothing to stop: none, over, already ending, or granted by hand. */
      if (
        !subscription ||
        subscription.status === 'ended' ||
        subscription.cancel_at_period_end ||
        subscription.provider === MANUAL_PROVIDER
      ) {
        return;
      }
      /* A live billing agreement with no provider configured cannot be
         stopped here — so the deletion waits rather than erasing an account
         that would go on being charged. */
      if (!payments) {
        throw new MisconfiguredError(
          'a live subscription cannot be cancelled: payments are not configured',
        );
      }
      const event = await payments.port.cancelSubscription(
        subscription.provider_subscription_id,
      );
      if (event) await payments.apply(event);
    },
    reportFailure,
  });

  const profileDeps = {
    llm,
    routing: overrides.routing ?? routingFromEnv(),
    tracer: sentryTracer,
  };

  const appCheck: AppCheckConfig = overrides.appCheck ?? {
    mode: readAppCheckMode(),
    verify: async (token) => {
      await getAppCheckAdmin().verifyToken(token);
      return true;
    },
  };

  /*
   * The caller's identity, behind the guest gate (#117): a guest — an anonymous
   * account — reaches only the guest routes. Every route resolves its owner
   * through this, so one wrapper covers them all.
   *
   * An `owner` override alone (the common case in tests) also decides the
   * identity, so overriding auth still short-circuits token verification —
   * it just carries no email, and so is never a guest.
   */
  const guestsRecorded = new Set<string>();
  const identity = guestGate(
    overrides.identity ??
      (ownerOverride
        ? async (c) => ({ uid: await ownerOverride(c) })
        : defaultIdentityResolver()),
    {
      appCheckMode: () => appCheck.mode,
      // Once per guest per instance: the record is create-if-absent anyway.
      onGuest: async (uid) => {
        if (guestsRecorded.has(uid)) return;
        await guestSessions.touch(uid, new Date());
        if (guestsRecorded.size > 10_000) guestsRecorded.clear();
        guestsRecorded.add(uid);
      },
    },
  );

  return {
    pipeline: createPipeline({
      llm,
      routing: overrides.routing ?? routingFromEnv(),
      // Reports LangGraph node boundaries. The SDK's own LangGraph
      // instrumentation traces the compiled graph as a single span and cannot
      // see `writer` at all, since it is called directly so its output can
      // stream — so the nodes report themselves.
      tracer: sentryTracer,
    }),
    runStore,
    coverLetterStore,
    applicationStore,
    interviewRoundStore,
    calendarConnectionStore,
    calendarSuggestionStore,
    ...(calendarSync && { calendarSync }),
    reminderStore,
    profileStore,
    careerProfileStore,
    pendingMergeStore,
    /*
     * The two ingestion steps, built from the same injected LLM and routing the
     * pipeline uses — so a test that supplies a fake LLM gets a fake here too,
     * and the offline suite covers the cost-shaped decisions (no call for a run
     * source, no call when the rules settle everything) rather than mocking them.
     */
    profileStructurer: makeProfileStructurer(profileDeps),
    profileMerger: makeProfileMerger(profileDeps),
    translator: makeResumeTranslator(profileDeps),
    resumeVersionStore,
    sharedResumeStore,
    assessmentProvider,
    assessmentResultStore,
    /*
     * Product configuration, not user data. In memory it is simply empty, which
     * is the same thing an unseeded collection means: no overrides, catalog
     * defaults, editor opens.
     */
    templateConfigStore: traceStore(
      'templates',
      overrides.templateConfigStore ??
        (memory
          ? { list: async () => [] }
          : createFirestoreTemplateConfigStore()),
    ),
    fileStore,
    extractor: overrides.extractor ?? createResumeExtractor(),
    // The reservation gates a billable call, so its latency is worth its own span.
    meter: traceStore(
      'usage',
      overrides.meter ??
        (process.env['CVGS_LOAD_TEST'] === '1'
          ? neverRefusing(
              createMeter(counters, subscriptionStore, undefined, reconcile),
            )
          : createMeter(counters, subscriptionStore, undefined, reconcile)),
    ),
    usageView:
      overrides.usageView ??
      makeUsageView(counters, subscriptionStore, reconcile),
    subscriptionStore: traceStore('subscriptions', subscriptionStore),
    referralStore,
    couponStore,
    purchaseStore: traceStore('purchases', purchaseStore),
    payments,
    owner: withOwnerReporting(
      ownerOverride ?? (async (c) => (await identity(c)).uid),
    ),
    rateLimit: makeRateLimit(
      rateLimiter,
      (error) => void reportFailure(error, { process: 'rate_limit' }),
    ),
    guestLimit: makeGuestLimit(
      rateLimiter,
      overrides.guestLimitConfig ?? readGuestLimitConfig(),
      (error) => void reportFailure(error, { process: 'guest_limit' }),
    ),
    publicLimit: makePublicLimit(
      rateLimiter,
      overrides.publicLimitConfig ?? readPublicLimitConfig(),
      (error) => void reportFailure(error, { process: 'public_limit' }),
    ),
    guestSessions,
    identityDirectory,
    verifyGuestToken:
      overrides.verifyGuestToken ??
      (process.env['CVGS_AUTH'] === 'dev'
        ? devTokenVerifier
        : createFirebaseTokenVerifier()),
    guestExpiry: makeGuestExpiry({
      sessions: guestSessions,
      identity: identityDirectory,
      accountDeletion,
      reportFailure,
      resolveFailure: makeResolveFailure(failureLog, reportFailure),
    }),
    failureLog,
    reportFailure,
    resolveFailure: makeResolveFailure(failureLog, reportFailure),
    identity,
    mintCustomToken:
      overrides.mintCustomToken ??
      (process.env['CVGS_AUTH'] === 'dev'
        ? /* Dev auth has no Firebase account to sign in as. */
          async () => {
            throw new MisconfiguredError(
              'the browser extension needs CVGS_AUTH=firebase',
            );
          }
        : createFirebaseCustomTokenMinter()),
    documentRenderer: overrides.documentRenderer ?? rendering?.renderer,
    rendererVersion: overrides.rendererVersion ?? rendering?.version,
    accountDeletion,
    ...(payments && {
      reconcileSweep: makeReconcileSweep({
        port: payments.port,
        apply: payments.apply,
        stopBilling: makeStopRefundedBilling(payments.port, subscriptionStore),
        subscriptions: subscriptionStore,
        reportFailure,
        resolveFailure: makeResolveFailure(failureLog, reportFailure),
      }),
    }),
    appCheck,
    personalDataExport: (uid) =>
      buildPersonalDataExport(
        {
          profileStore,
          runStore,
          coverLetterStore,
          applicationStore,
          interviewRoundStore,
          reminderStore,
          careerProfileStore,
          subscriptionStore,
          purchaseStore,
          resumeVersionStore,
          sharedResumeStore,
          assessmentResultStore,
          calendarConnectionStore,
          calendarSuggestionStore,
          readUsage: (owner) => counters.read(owner),
        },
        uid,
      ),
  };
}
