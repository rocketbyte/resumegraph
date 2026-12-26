import type { AiSteps } from '@resumegraph/agents';
import { ADAPTER_SETTINGS } from '../../adapters/anthropic-llm.js';
import type { LlmPort } from '@resumegraph/core';
import type { BenchmarkCase } from './cases/index.js';
import {
  JUDGES,
  checksInvention,
  compareBlind,
  comparesBlind,
  inventedDetails,
  readable,
  type Invented,
} from './judge.js';
import { PRICES_READ_ON } from './prices.js';
import { measureQuality } from './quality.js';
import { recordStep, type CountTokens } from './recorder.js';
import { providerFailed, type Results, type RunRecord } from './results.js';
import { SpendingLimitReachedError, type SpendingLimit } from './spending.js';
import { runStep, STEPS, type Step, type StepOutputs } from './steps.js';

/** The tokenizer every text is counted with, whatever model it was sent to. */
export const TOKENIZER = 'claude-haiku-5-5';

/** Steps running at once: quick enough to wait for, far below the rate limits. */
const CONCURRENCY = 4;

/** Where the generated text goes: read by a person, never committed. */
export interface OutputStore {
  save(run: Pick<RunRecord, 'step' | 'case' | 'repeat'>, output: Output): void;
  /** The same run of the results being compared with, when it succeeded. */
  current(
    run: Pick<RunRecord, 'step' | 'case' | 'repeat'>,
  ): StepOutputs[Step] | undefined;
}
export interface Output {
  result: StepOutputs[Step];
  invented?: Invented;
  comparison?: string;
}

export interface BenchmarkOptions {
  label: string;
  against?: string;
  cases: readonly BenchmarkCase[];
  steps: readonly Step[];
  /** What each step is told, and the model it runs on. */
  configuration: AiSteps;
  repeats: number;
  llm: LlmPort;
  /** Left out: nothing is judged, and no gate that needs a judge can pass. */
  judge?: LlmPort;
  count: CountTokens;
  limit: SpendingLimit;
  outputs: OutputStore;
  /** What an earlier, unfinished run of the same measured: kept, not paid again. */
  resume?: Results;
  /** Given the results after every run, so an interruption loses none. */
  save?: (results: Results) => void;
  progress?: (done: number, of: number) => void;
  now?: Date;
}

/** Whether no later call can succeed either: the limit, or a refused key. */
const endsTheRun = (error: unknown): boolean => {
  const status = (error as { status?: unknown } | null)?.status;
  return (
    error instanceof SpendingLimitReachedError ||
    status === 401 ||
    status === 403
  );
};

/** Runs in a row the provider may fail before the rest are not worth trying. */
const PROVIDER_FAILURES = 5;

/** Asks of the judge before giving up on one measurement. */
const JUDGE_ATTEMPTS = 2;

/**
 * Run every step on every case and measure it.
 *
 * Stops when the next call could pass the spending limit, or when the provider
 * refuses the key or fails several runs in a row, keeping what it has and saying so (`complete: false`). A step
 * that fails is a measurement, not an error: what it spent and that it failed
 * are part of the comparison.
 */
export async function runBenchmark(
  options: BenchmarkOptions,
): Promise<{ results: Results; stopped?: unknown }> {
  const { cases, steps, repeats, limit, outputs, count, judge } = options;
  const earlier = options.resume?.runs ?? [];
  const runs: RunRecord[] = earlier.filter(
    (run) => !run.unjudged && !providerFailed(run),
  );
  const queue = Array.from({ length: repeats }, (_, repeat) =>
    cases.flatMap((c) => steps.map((step) => ({ step, c, repeat }))),
  )
    .flat()
    .filter(
      ({ step, c, repeat }) =>
        !runs.some(
          (r) => r.step === step && r.case === c.id && r.repeat === repeat,
        ),
    );
  const total = runs.length + queue.length;
  let judges = options.resume?.spent_usd.judges ?? 0;
  let steps_usd = options.resume?.spent_usd.steps ?? 0;
  let failuresInARow = 0;
  let stopped: unknown;

  const order = (run: RunRecord) =>
    STEPS.indexOf(run.step) * 1e6 +
    cases.findIndex((c) => c.id === run.case) * 1e3 +
    run.repeat;
  /** Earlier runs being measured again stay until their replacement is here. */
  const replaced = (old: RunRecord) =>
    runs.some(
      (r) =>
        r.step === old.step && r.case === old.case && r.repeat === old.repeat,
    );
  const soFar = (): Results => ({
    label: options.label,
    complete: runs.length === total && !runs.some((run) => run.unjudged),
    measured_on: (options.now ?? new Date()).toISOString().slice(0, 10),
    prices_read_on: PRICES_READ_ON,
    tokenizer: TOKENIZER,
    judges: JUDGES,
    streams: ADAPTER_SETTINGS.streams,
    ...(options.against && { against: options.against }),
    cases: cases.map((c) => c.id),
    repeats,
    spent_usd: { steps: steps_usd, judges },
    runs: [...runs, ...earlier.filter((old) => !replaced(old))].sort(
      (a, b) => order(a) - order(b),
    ),
  });

  /** One question to the judge, paid for under the same limit. */
  async function judged<T>(
    judge: LlmPort,
    ask: (llm: LlmPort) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; ; attempt++) {
      const recorder = recordStep(judge, limit, async () => 1);
      try {
        return await ask(recorder.llm);
      } catch (error) {
        if (endsTheRun(error) || attempt === JUDGE_ATTEMPTS) throw error;
      } finally {
        for (const a of recorder.finish(true)) judges += a.billed_usd;
      }
    }
  }

  async function measure(
    step: Step,
    c: BenchmarkCase,
    repeat: number,
  ): Promise<void> {
    const recorder = recordStep(options.llm, limit, count);
    const run = { step, case: c.id, repeat };
    let result: StepOutputs[Step];
    try {
      result = await runStep(step, c, recorder.llm, options.configuration);
    } catch (error) {
      const attempts = recorder.finish(false);
      for (const a of attempts) steps_usd += a.billed_usd;
      if (endsTheRun(error)) throw error;
      const failed: RunRecord = { ...run, succeeded: false, attempts };
      runs.push(failed);
      failuresInARow = providerFailed(failed) ? failuresInARow + 1 : 0;
      if (failuresInARow >= PROVIDER_FAILURES) throw error;
      return;
    }
    failuresInARow = 0;
    const attempts = recorder.finish(true);
    for (const a of attempts) steps_usd += a.billed_usd;

    const quality = measureQuality(step, c, result);
    const record: RunRecord = { ...run, succeeded: true, attempts, quality };
    const output: Output = { result };
    // Saved first: a limit reached while judging must not lose a paid result.
    outputs.save(run, output);

    let judging: unknown;
    try {
      if (judge && checksInvention(step)) {
        const invented = await judged(judge, (llm) =>
          inventedDetails(llm, c, readable(step, c, result)),
        );
        quality['invented_details'] = invented.length;
        output.invented = invented;
      }
      const current =
        judge && comparesBlind(step, repeat) ? outputs.current(run) : undefined;
      if (judge && current) {
        const { preferred, reason } = await judged(judge, (llm) =>
          compareBlind(
            llm,
            step,
            c,
            {
              current: readable(step, c, current),
              candidate: readable(step, c, result),
            },
            Math.random() < 0.5,
          ),
        );
        record.preferred = preferred;
        output.comparison = `${preferred}: ${reason}`;
      }
    } catch (error) {
      // The step was paid for and measured: keep it, and say what is missing.
      record.unjudged = true;
      judging = error;
    }
    outputs.save(run, output);
    runs.push(record);
    if (endsTheRun(judging)) throw judging;
  }

  async function worker(): Promise<void> {
    while (!stopped) {
      const next = queue.shift();
      if (!next) return;
      try {
        await measure(next.step, next.c, next.repeat);
        options.progress?.(runs.length, total);
      } catch (error) {
        stopped ??= error;
      }
      options.save?.(soFar());
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));

  const results = soFar();
  return stopped ? { results, stopped } : { results };
}
