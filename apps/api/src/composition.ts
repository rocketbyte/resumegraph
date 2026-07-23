import { createPipeline, type ModelRouting, type Pipeline } from '@cvgs/agents';
import type { LlmPort, ProfileStore, RunStore, UsageMeter } from '@cvgs/core';
import { createAnthropicLlm } from './adapters/anthropic-llm.js';
import { createFirestoreRunStore } from './adapters/firestore-run-store.js';
import { createFirestoreProfileStore } from './adapters/firestore-profile-store.js';
import { createAllowAllMeter } from './adapters/allow-all-meter.js';
import { createFirebaseOwnerResolver } from './adapters/firebase-auth.js';
import { devOwnerResolver, type OwnerResolver } from './auth.js';

/** Per-node model routing from env (concrete ids resolved here, not in the graph). */
export function routingFromEnv(): ModelRouting {
  return {
    writerModel: process.env['CVGS_WRITER_MODEL'] ?? 'claude-opus-4-8',
    analystModel: process.env['CVGS_ANALYST_MODEL'] ?? 'claude-sonnet-5',
  };
}

export interface RunsDeps {
  pipeline: Pipeline;
  runStore: RunStore;
  profileStore: ProfileStore;
  meter: UsageMeter;
  owner: OwnerResolver;
}

export interface DepOverrides {
  llm?: LlmPort;
  runStore?: RunStore;
  profileStore?: ProfileStore;
  meter?: UsageMeter;
  owner?: OwnerResolver;
  routing?: ModelRouting;
}

/** The production owner resolver: Firebase token verification unless dev-auth. */
function defaultOwnerResolver(): OwnerResolver {
  return process.env['CVGS_AUTH'] === 'dev'
    ? devOwnerResolver
    : createFirebaseOwnerResolver();
}

/**
 * Composition root. Production wiring uses the Anthropic adapter + Firestore
 * store + allow-all meter (real metering lands in #8) + dev owner (real auth in
 * #7). Tests pass overrides (fake LLM + in-memory store) so the whole flow runs
 * offline. Adapters are constructed lazily; no network/key access happens here.
 */
export function buildDeps(overrides: DepOverrides = {}): RunsDeps {
  const llm = overrides.llm ?? createAnthropicLlm();
  return {
    pipeline: createPipeline({
      llm,
      routing: overrides.routing ?? routingFromEnv(),
    }),
    runStore: overrides.runStore ?? createFirestoreRunStore(),
    profileStore: overrides.profileStore ?? createFirestoreProfileStore(),
    meter: overrides.meter ?? createAllowAllMeter(),
    owner: overrides.owner ?? defaultOwnerResolver(),
  };
}
