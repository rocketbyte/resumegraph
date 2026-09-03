import {
  createPipeline,
  makeProfileMerger,
  makeProfileStructurer,
  type ModelRouting,
  type Pipeline,
} from '@cvgs/agents';
import type {
  CareerProfileStore,
  CoverLetterStore,
  DocumentRenderer,
  PendingMergeStore,
  LlmPort,
  PaymentPort,
  ProfileStore,
  TemplateConfigStore,
  PurchaseStore,
  ResumeExtractor,
  ResumeFileStore,
  RunStore,
  Subscription,
  SubscriptionStore,
  UsageMeter,
  UsageView,
} from '@cvgs/core';
import { createAnthropicLlm } from './adapters/anthropic-llm.js';
import { createFirestoreRunStore } from './adapters/firestore-run-store.js';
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
  createFirebaseIdentityResolver,
  createFirebaseOwnerResolver,
} from './adapters/firebase-auth.js';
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
  makeApplyPaymentEvent,
  type ApplyPaymentEvent,
} from './payments/apply.js';
import {
  devIdentityResolver,
  devOwnerResolver,
  type IdentityResolver,
  type OwnerResolver,
} from './auth.js';
import {
  createInMemoryCareerProfileStore,
  createInMemoryPendingMergeStore,
  createInMemoryCoverLetterStore,
  createInMemoryFileStore,
  createInMemoryPaymentState,
  createInMemoryProfileStore,
  createInMemoryPurchaseStore,
  createInMemoryRunStore,
  createInMemorySubscriptionStore,
  createInMemoryUsageCounters,
} from './dev/memory.js';
import { sentryTracer, setOwner, traceStore } from './telemetry.js';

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

export interface RunsDeps {
  pipeline: Pipeline;
  runStore: RunStore;
  coverLetterStore: CoverLetterStore;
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
  payments?: PaymentStack;
  owner: OwnerResolver;
  /** Owner id plus the token's email — used only by `/me`. */
  identity: IdentityResolver;
  /**
   * Producing the résumé as a PDF, or absent when the renderer is not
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
}

export interface DepOverrides {
  llm?: LlmPort;
  runStore?: RunStore;
  coverLetterStore?: CoverLetterStore;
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
  payments?: PaymentStack;
  owner?: OwnerResolver;
  identity?: IdentityResolver;
  routing?: ModelRouting;
  documentRenderer?: DocumentRenderer;
  rendererVersion?: string;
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
  | { renderer: DocumentRenderer; version: string }
  | undefined {
  const config = readGotenbergConfig();
  if (!config) {
    console.error(
      '[export] CVGS_RENDER_URL is not set; PDF export will report itself ' +
        'unavailable. See apps/api/.env.deploy.example.',
    );
    return undefined;
  }
  const assets = loadExportAssets();
  if (!assets) return undefined;

  const renderer = createGotenbergRenderer(config, assets);
  return { renderer, version: renderer.version };
}

/** The production owner resolver: Firebase token verification unless dev-auth. */
function defaultOwnerResolver(): OwnerResolver {
  return process.env['CVGS_AUTH'] === 'dev'
    ? devOwnerResolver
    : createFirebaseOwnerResolver();
}

function defaultIdentityResolver(): IdentityResolver {
  return process.env['CVGS_AUTH'] === 'dev'
    ? devIdentityResolver
    : createFirebaseIdentityResolver();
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
): PaymentStack | undefined {
  const config = readPayPalConfig();
  if (!config) return undefined;

  const appUrl = (process.env['CVGS_APP_URL'] ?? '').replace(/\/$/, '');
  if (!appUrl) {
    console.error(
      '[payments] CVGS_APP_URL is not set; checkout has nowhere to return the ' +
        'buyer. Payment routes will report themselves unavailable.',
    );
    return undefined;
  }

  const state = memory
    ? createInMemoryPaymentState(subscriptions, purchases, counters)
    : createFirestorePaymentState();

  return {
    port: createPayPalPayments(createPayPalClient(config), readPlanIdMap()),
    apply: makeApplyPaymentEvent(state, PAYPAL),
    returnUrl: `${appUrl}/billing/return`,
    cancelUrl: `${appUrl}/settings?checkout=cancelled`,
  };
}

/**
 * How a missed provider notification stops being permanent: when the stored
 * subscription is past its period end, ask the provider. Undefined without a
 * payment stack, so the usage view simply reports what is stored.
 */
function reconcileWith(
  payments: PaymentStack | undefined,
  subscriptions: SubscriptionStore,
) {
  if (!payments) return undefined;
  return async (subscription: Subscription): Promise<Subscription | null> => {
    const event = await payments.port.confirm(
      subscription.provider_subscription_id,
    );
    if (!event) {
      // The provider no longer considers it active. Record that rather than keep
      // showing a plan whose period ended and never renewed.
      const ended: Subscription = {
        ...subscription,
        status: 'ended',
        cancel_at_period_end: false,
        updated_at: new Date().toISOString(),
      };
      await subscriptions.upsert(ended);
      return ended;
    }
    // Applying is idempotent and writes the store; re-read so the answer
    // reflects what was just written rather than what `confirm` happened to say.
    await payments.apply(event);
    return subscriptions.get(subscription.uid);
  };
}

/**
 * Composition root. Production wiring uses the Anthropic adapter + Firestore
 * store + allow-all meter (real metering lands in #8) + dev owner (real auth in
 * #7). Tests pass overrides (fake LLM + in-memory store) so the whole flow runs
 * offline. Adapters are constructed lazily; no network/key access happens here.
 */
export function buildDeps(overrides: DepOverrides = {}): RunsDeps {
  const llm = overrides.llm ?? createAnthropicLlm();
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

  const payments =
    overrides.payments ??
    buildPayments(subscriptionStore, purchaseStore, counters, memory);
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
  const profileDeps = {
    llm,
    routing: overrides.routing ?? routingFromEnv(),
    tracer: sentryTracer,
  };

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
    runStore: traceStore(
      'runs',
      overrides.runStore ??
        (memory ? createInMemoryRunStore() : createFirestoreRunStore()),
    ),
    coverLetterStore: traceStore(
      'cover_letters',
      overrides.coverLetterStore ??
        (memory
          ? createInMemoryCoverLetterStore()
          : createFirestoreCoverLetterStore()),
    ),
    profileStore: traceStore(
      'profiles',
      overrides.profileStore ??
        (memory ? createInMemoryProfileStore() : createFirestoreProfileStore()),
    ),
    /*
     * The career record. In memory in dev exactly like the others — but note
     * this is the one store whose contents a candidate expects to survive
     * indefinitely, so `CVGS_STORE=memory` losing it on restart is a dev-only
     * property worth remembering when testing the surface.
     */
    careerProfileStore: traceStore(
      'career_profiles',
      overrides.careerProfileStore ??
        (memory
          ? createInMemoryCareerProfileStore()
          : createFirestoreCareerProfileStore()),
    ),
    pendingMergeStore: traceStore(
      'pending_merges',
      overrides.pendingMergeStore ??
        (memory
          ? createInMemoryPendingMergeStore()
          : createFirestorePendingMergeStore()),
    ),
    /*
     * The two ingestion steps, built from the same injected LLM and routing the
     * pipeline uses — so a test that supplies a fake LLM gets a fake here too,
     * and the offline suite covers the cost-shaped decisions (no call for a run
     * source, no call when the rules settle everything) rather than mocking them.
     */
    profileStructurer: makeProfileStructurer(profileDeps),
    profileMerger: makeProfileMerger(profileDeps),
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
    fileStore: traceStore(
      'resume_files',
      overrides.fileStore ??
        (memory ? createInMemoryFileStore() : createCloudStorageFileStore()),
    ),
    extractor: overrides.extractor ?? createResumeExtractor(),
    // The reservation gates a billable call, so its latency is worth its own span.
    meter: traceStore(
      'usage',
      overrides.meter ?? createMeter(counters, subscriptionStore),
    ),
    usageView:
      overrides.usageView ??
      makeUsageView(
        counters,
        subscriptionStore,
        reconcileWith(payments, subscriptionStore),
      ),
    subscriptionStore: traceStore('subscriptions', subscriptionStore),
    purchaseStore: traceStore('purchases', purchaseStore),
    payments,
    owner: withOwnerReporting(overrides.owner ?? defaultOwnerResolver()),
    /*
     * An `owner` override alone (the common case in tests) also decides the
     * identity, so overriding auth still short-circuits token verification —
     * it just carries no email.
     */
    identity:
      overrides.identity ??
      (ownerOverride
        ? async (c) => ({ uid: await ownerOverride(c) })
        : defaultIdentityResolver()),
    documentRenderer: overrides.documentRenderer ?? rendering?.renderer,
    rendererVersion: overrides.rendererVersion ?? rendering?.version,
  };
}
