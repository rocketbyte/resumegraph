import { createPipeline, type ModelRouting, type Pipeline } from '@cvgs/agents';
import type {
  CoverLetterStore,
  LlmPort,
  ProfileStore,
  ResumeExtractor,
  ResumeFileStore,
  RunStore,
  SourceResumeStore,
  UsageMeter,
  UsageView,
} from '@cvgs/core';
import { createAnthropicLlm } from './adapters/anthropic-llm.js';
import { createFirestoreRunStore } from './adapters/firestore-run-store.js';
import { createFirestoreCoverLetterStore } from './adapters/firestore-cover-letter-store.js';
import { createFirestoreProfileStore } from './adapters/firestore-profile-store.js';
import { createFirestoreSourceResumeStore } from './adapters/firestore-source-resume-store.js';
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
  createInMemorySourceResumeStore,
  createInMemoryUsageCounters,
} from './dev/memory.js';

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
  sourceResumeStore: SourceResumeStore;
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
  sourceResumeStore?: SourceResumeStore;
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
  return {
    pipeline: createPipeline({
      llm,
      routing: overrides.routing ?? routingFromEnv(),
    }),
    runStore:
      overrides.runStore ??
      (memory ? createInMemoryRunStore() : createFirestoreRunStore()),
    coverLetterStore:
      overrides.coverLetterStore ??
      (memory
        ? createInMemoryCoverLetterStore()
        : createFirestoreCoverLetterStore()),
    profileStore:
      overrides.profileStore ??
      (memory ? createInMemoryProfileStore() : createFirestoreProfileStore()),
    sourceResumeStore:
      overrides.sourceResumeStore ??
      (memory
        ? createInMemorySourceResumeStore()
        : createFirestoreSourceResumeStore()),
    fileStore:
      overrides.fileStore ??
      (memory ? createInMemoryFileStore() : createCloudStorageFileStore()),
    extractor: overrides.extractor ?? createResumeExtractor(),
    meter: overrides.meter ?? createMeter(counters, billing),
    usageView: overrides.usageView ?? makeUsageView(counters),
    owner: overrides.owner ?? defaultOwnerResolver(),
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
