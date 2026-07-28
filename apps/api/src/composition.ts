import { createPipeline, type ModelRouting, type Pipeline } from '@cvgs/agents';
import type {
  CoverLetterStore,
  LlmPort,
  ProfileStore,
  ResumeExtractor,
  ResumeFileStore,
  RunStore,
  UsageMeter,
  UsageView,
} from '@cvgs/core';
import { createAnthropicLlm } from './adapters/anthropic-llm.js';
import { createFirestoreRunStore } from './adapters/firestore-run-store.js';
import { createFirestoreCoverLetterStore } from './adapters/firestore-cover-letter-store.js';
import { createFirestoreProfileStore } from './adapters/firestore-profile-store.js';
import { createCloudStorageFileStore } from './adapters/cloud-storage-file-store.js';
import { createResumeExtractor } from './adapters/resume-extractor.js';
import {
  createFirebaseIdentityResolver,
  createFirebaseOwnerResolver,
} from './adapters/firebase-auth.js';
import { createFirestoreUsageCounters } from './metering/counters.js';
import { createMeter, makeUsageView } from './metering/policy.js';
import { createStripeBilling, noopBilling } from './adapters/stripe-billing.js';
import {
  devIdentityResolver,
  devOwnerResolver,
  type IdentityResolver,
  type OwnerResolver,
} from './auth.js';
import {
  createInMemoryCoverLetterStore,
  createInMemoryFileStore,
  createInMemoryProfileStore,
  createInMemoryRunStore,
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

export interface RunsDeps {
  pipeline: Pipeline;
  runStore: RunStore;
  coverLetterStore: CoverLetterStore;
  profileStore: ProfileStore;
  fileStore: ResumeFileStore;
  extractor: ResumeExtractor;
  meter: UsageMeter;
  usageView: (uid: string) => Promise<UsageView>;
  owner: OwnerResolver;
  /** Owner id plus the token's email — used only by `/me`. */
  identity: IdentityResolver;
}

export interface DepOverrides {
  llm?: LlmPort;
  runStore?: RunStore;
  coverLetterStore?: CoverLetterStore;
  profileStore?: ProfileStore;
  fileStore?: ResumeFileStore;
  extractor?: ResumeExtractor;
  meter?: UsageMeter;
  usageView?: (uid: string) => Promise<UsageView>;
  owner?: OwnerResolver;
  identity?: IdentityResolver;
  routing?: ModelRouting;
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
 * Composition root. Production wiring uses the Anthropic adapter + Firestore
 * store + allow-all meter (real metering lands in #8) + dev owner (real auth in
 * #7). Tests pass overrides (fake LLM + in-memory store) so the whole flow runs
 * offline. Adapters are constructed lazily; no network/key access happens here.
 */
export function buildDeps(overrides: DepOverrides = {}): RunsDeps {
  const llm = overrides.llm ?? createAnthropicLlm();
  const ownerOverride = overrides.owner;
  // `CVGS_STORE=memory` runs the whole stack with in-process stores — no Firebase
  // (dev only). Otherwise the launch gate uses the capped Firestore meter.
  const memory = process.env['CVGS_STORE'] === 'memory';
  const counters = memory
    ? createInMemoryUsageCounters()
    : createFirestoreUsageCounters();
  const billing =
    !memory && process.env['STRIPE_SECRET_KEY']
      ? createStripeBilling()
      : noopBilling;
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
    fileStore: traceStore(
      'resume_files',
      overrides.fileStore ??
        (memory ? createInMemoryFileStore() : createCloudStorageFileStore()),
    ),
    extractor: overrides.extractor ?? createResumeExtractor(),
    // The reservation gates a billable call, so its latency is worth its own span.
    meter: traceStore(
      'usage',
      overrides.meter ?? createMeter(counters, billing),
    ),
    usageView: overrides.usageView ?? makeUsageView(counters),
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
  };
}
