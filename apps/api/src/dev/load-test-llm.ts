import type { LlmPort } from '@resumegraph/core';
import {
  sampleCoverLetter,
  sampleGapReport,
  sampleJobSpec,
  sampleTailored,
} from './samples.js';

/** Every schema the product asks the model for in the flows a load test drives. */
const SAMPLES: unknown[] = [
  sampleJobSpec,
  sampleGapReport,
  sampleTailored,
  sampleCoverLetter,
  /* The structurer's answer — an imported résumé (`POST /runs/import`). Last,
     so a schema the others satisfy is never answered with it. */
  sampleTailored.resume_object,
];

export interface LoadTestLlmOptions {
  /** How long a streamed (writer) call takes; other calls take a third. */
  latencyMs?: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** ±25%, so a ramp does not march in lockstep. */
const jittered = (ms: number) => ms * (0.75 + Math.random() * 0.5);

/**
 * A stand-in model for load testing a staging deployment
 * (`production-capacity`, #98): every call answers with the canned sample that
 * fits its schema, after a realistic wait, streaming a delta every second like
 * the writer does. It exercises instances, concurrency, Firestore and the
 * stream — everything but the provider's bill.
 *
 * Selected by `CVGS_LLM=fake`, which a deployed runtime refuses unless
 * `CVGS_LOAD_TEST=1` is also set (`deployedMisconfiguration`).
 */
export function createLoadTestLlm(options: LoadTestLlmOptions = {}): LlmPort {
  const writerMs = options.latencyMs ?? 8000;
  return {
    async structured(schema, _messages, opts) {
      const total = jittered(opts.stream ? writerMs : writerMs / 3);
      const started = Date.now();
      while (Date.now() - started < total) {
        await sleep(Math.min(1000, total - (Date.now() - started)));
        if (opts.stream) opts.onDelta?.('…');
      }
      for (const sample of SAMPLES) {
        const parsed = schema.safeParse(sample);
        if (parsed.success) {
          return {
            value: parsed.data,
            usage: {
              inputTokens: 4000,
              outputTokens: opts.stream ? 2500 : 800,
            },
          };
        }
      }
      throw new Error('the load-test model has no sample for this schema');
    },
  };
}

export function readLoadTestLatency(
  env: NodeJS.ProcessEnv = process.env,
): number | undefined {
  const ms = Number(env['CVGS_FAKE_LLM_LATENCY_MS']);
  return Number.isFinite(ms) && ms >= 0 ? ms : undefined;
}
