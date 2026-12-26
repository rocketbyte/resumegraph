/**
 * Measure what every AI step costs, how long it takes and how good its result
 * is, on made-up people (`ai-cost-and-speed`, #180). See
 * `docs/ai-benchmark/README.md`.
 *
 * A run CALLS PAID MODELS. It needs `--limit`, and the owner's approval of the
 * estimate `--dry-run` prints for free. It never runs in CI.
 */
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import {
  aiStep,
  aiStepsWith,
  type AiSteps,
  type ModelSettings,
} from '@resumegraph/agents';
import type { LlmPort } from '@resumegraph/core';
import {
  createAnthropicLlm,
  createTokenCounter,
} from '../adapters/anthropic-llm.js';
import { BENCHMARK_CASES } from './benchmark/cases/index.js';
import { estimate } from './benchmark/estimate.js';
import { gateFailures } from './benchmark/gates.js';
import { priceOf, PRICES_READ_ON } from './benchmark/prices.js';
import { measureQuality } from './benchmark/quality.js';
import { report, stepFigures } from './benchmark/report.js';
import type { Results, RunRecord } from './benchmark/results.js';
import { runBenchmark, TOKENIZER, type Output } from './benchmark/run.js';
import { SpendingLimit } from './benchmark/spending.js';
import { STEPS, type Step } from './benchmark/steps.js';

/** The two results the report compares; the only ones committed. */
const COMMITTED = ['baseline', 'final'];
const DOCS = 'docs/ai-benchmark';
/** Git-ignored: generated text, candidates' results and what was spent. */
const PRIVATE = 'tmp/ai-benchmark';
const LEDGER = join(PRIVATE, 'spent.json');
const LOCK = join(PRIVATE, 'running.lock');

const usage = `Usage: pnpm nx run api:ai-benchmark -- <options>

  --dry-run             print what the run would cost, and call nothing
  --label <name>        name the results: baseline, final, or a candidate's name
  --limit <dollars>     the most to spend, counting every run so far
  --steps <a,b>         only these steps
  --cases <a,b>         only these cases
  --repeats <n>         runs of each case (3)
  --candidate <step=model,…>  try another model for a step, not reasoning; with
                        :low, :medium or :high after it, reasoning at that effort
  --no-judges           skip the paid judges: a first look, which passes no gate
  --against <label>     check the gates against these results, and compare blind
  --overwrite           measure again from the start instead of going on
  --rescore <label>     measure its saved outputs again: free, keeps the judges' scores
  --report              write ${DOCS}/report.md from the baseline and the final run`;

class UsageError extends Error {}

const resultsPath = (label: string) =>
  join(COMMITTED.includes(label) ? DOCS : PRIVATE, `${label}.json`);

function readResults(label: string): Results {
  const path = resultsPath(label);
  if (!existsSync(path)) throw new UsageError(`there is no ${path} yet`);
  return JSON.parse(readFileSync(path, 'utf8')) as Results;
}

/** Whole or not at all: an interrupted write must not lose paid results. */
function write(path: string, content: string): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(`${path}.part`, content);
  renameSync(`${path}.part`, path);
}
const writeJson = (path: string, value: unknown) =>
  write(path, `${JSON.stringify(value, null, 2)}\n`);

/** The named items of a list, or all of them. */
function pick<T extends string>(
  value: string | undefined,
  all: readonly T[],
  what: string,
): T[] {
  if (value === undefined) return [...all];
  const names = value.split(',').map((name) => name.trim());
  const unknown = names.filter((name) => !all.includes(name as T));
  if (unknown.length > 0) {
    throw new UsageError(
      `unknown ${what}: ${unknown.join(', ')} (one of ${all.join(', ')})`,
    );
  }
  return all.filter((item) => names.includes(item));
}

function positive(value: string, what: string): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    throw new UsageError(`${what} must be a number above 0`);
  }
  return n;
}

/** The product's steps, with the candidates in place of their models. */
function configured(candidates: string | undefined): AiSteps {
  const changes: Partial<Record<Step, Partial<ModelSettings>>> = {};
  for (const pair of candidates?.split(',') ?? []) {
    const [step, setting] = pair.split('=').map((part) => part.trim());
    pick(step, STEPS, 'step');
    const [model, effort] = setting?.split(':') ?? [];
    if (!model) throw new UsageError(`--candidate ${pair}: name a model`);
    changes[step as Step] = {
      model,
      thinking: effort ? 'adaptive' : 'off',
      effort: effort as ModelSettings['effort'],
    };
  }
  try {
    Object.values(changes).forEach(({ model }) => priceOf(model as string));
    return aiStepsWith(changes);
  } catch (error) {
    throw new UsageError((error as Error).message);
  }
}

const outputPath = (
  label: string,
  run: Pick<RunRecord, 'step' | 'case' | 'repeat'>,
) =>
  join(PRIVATE, 'outputs', label, `${run.step}.${run.case}.${run.repeat}.json`);

/** Keep each answer that was sent back, and why: a failed run saves no output. */
const withCorrections = (llm: LlmPort, path: string): LlmPort => ({
  structured: (schema, messages, opts) => {
    if (messages.at(-2)?.role === 'assistant') {
      mkdirSync(dirname(path), { recursive: true });
      const [answer, correction] = messages.slice(-2).map((m) => m.content);
      appendFileSync(path, `${JSON.stringify({ correction, answer })}\n`);
    }
    return llm.structured(schema, messages, opts);
  },
});

/**
 * One run at a time: two would each spend what is left of the same limit.
 * Released however the process ends, short of being killed outright.
 */
function lock(): void {
  mkdirSync(PRIVATE, { recursive: true });
  try {
    writeFileSync(LOCK, String(process.pid), { flag: 'wx' });
  } catch {
    throw new UsageError(
      `another run is in progress; if there is none, delete ${LOCK}`,
    );
  }
  process.once('exit', () => rmSync(LOCK, { force: true }));
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => process.exit(130));
  }
}

/** The unfinished results of the same measurement, to go on from. */
function unfinished(
  path: string,
  asked: {
    cases: string[];
    repeats: number;
    against?: string;
    configuration: AiSteps;
  },
): Results | undefined {
  if (!existsSync(path)) return undefined;
  const found = JSON.parse(readFileSync(path, 'utf8')) as Results;
  if (found.complete) {
    throw new UsageError(`${path} is complete; --overwrite replaces it`);
  }
  const same =
    found.cases.join() === asked.cases.join() &&
    found.repeats === asked.repeats &&
    found.against === asked.against &&
    found.prices_read_on === PRICES_READ_ON &&
    found.runs.every(({ step, attempts: [first] }) => {
      const { model, thinking, effort } = aiStep(step, asked.configuration);
      return (
        !first ||
        (first.model === model &&
          first.thinking === thinking &&
          first.effort === effort)
      );
    });
  if (!same) {
    throw new UsageError(
      `${path} is unfinished and measured something else (cases, repeats, models, prices or --against); --overwrite starts again`,
    );
  }
  return found;
}

/**
 * Measure what an earlier run generated again, for a measure it did not have.
 * Calls no model: what the judges found stays as it was.
 */
function rescore(label: string): void {
  const results = readResults(label);
  const changed = new Map<string, number>();
  let missing = 0;
  for (const run of results.runs.filter((r) => r.succeeded)) {
    const c = BENCHMARK_CASES.find(({ id }) => id === run.case);
    const file = outputPath(label, run);
    if (!c || !existsSync(file)) {
      missing++;
      continue;
    }
    const { result } = JSON.parse(readFileSync(file, 'utf8')) as Output;
    const measured = measureQuality(run.step, c, result);
    for (const [measure, value] of Object.entries(measured)) {
      const before = run.quality?.[measure];
      if (before === undefined || Math.abs(before - value) > 1e-9) {
        const name = `${run.step}.${measure} ${before === undefined ? 'added' : 'CHANGED'}`;
        changed.set(name, (changed.get(name) ?? 0) + 1);
      }
    }
    run.quality = { ...run.quality, ...measured };
  }
  writeJson(resultsPath(label), results);
  console.info(
    `Scored “${label}” again; ${missing} runs have no saved output.`,
  );
  for (const [name, runs] of changed) console.info(`  ${name}: ${runs} runs`);
}

/** Each measured step against the results it has to beat. */
function printGates(before: Results, after: Results, steps: Step[]): void {
  for (const step of steps) {
    const failures = gateFailures(step, before, after);
    const [was, is] = [before, after].map((r) =>
      stepFigures(r.runs.filter((run) => run.step === step)),
    );
    console.info(
      `${step}: ${failures.length === 0 ? 'passes its gate' : 'FAILS its gate'}; ` +
        `$${was.cold_usd.toFixed(4)} → $${is.cold_usd.toFixed(4)}, ` +
        `${(was.time_ms / 1000).toFixed(1)} s → ${(is.time_ms / 1000).toFixed(1)} s`,
    );
    for (const f of failures) {
      console.info(
        `  ${f.measure}: ${f.before.toFixed(2)} → ${f.after.toFixed(2)}`,
      );
    }
  }
}

async function main(): Promise<void> {
  const { values: args } = parseArgs({
    allowPositionals: false,
    options: {
      help: { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      report: { type: 'boolean' },
      rescore: { type: 'string' },
      overwrite: { type: 'boolean' },
      label: { type: 'string' },
      limit: { type: 'string' },
      steps: { type: 'string' },
      cases: { type: 'string' },
      repeats: { type: 'string' },
      candidate: { type: 'string', multiple: true },
      against: { type: 'string' },
      'no-judges': { type: 'boolean' },
    },
  });
  if (args.help) return console.info(usage);

  if (args.report) {
    const path = join(DOCS, 'report.md');
    write(path, report(readResults('baseline'), readResults('final')));
    return console.info(`Wrote ${path}.`);
  }

  if (args.rescore) return rescore(args.rescore);

  const steps = pick(args.steps, STEPS, 'step');
  const ids = pick(
    args.cases,
    BENCHMARK_CASES.map((c) => c.id),
    'case',
  );
  const cases = BENCHMARK_CASES.filter((c) => ids.includes(c.id));
  const repeats = Math.ceil(positive(args.repeats ?? '3', '--repeats'));
  const configuration = configured(args.candidate?.join(','));
  const judging = !args['no-judges'];

  const expected = await estimate({
    cases,
    steps,
    configuration,
    repeats,
    comparing: Boolean(args.against),
    judging,
  });
  for (const s of expected.steps) {
    console.info(
      `${s.step.padEnd(20)} ${s.model.padEnd(18)} ${String(s.calls).padStart(4)} runs  $${s.usd.toFixed(2)}`,
    );
  }
  console.info(
    `${'judge'.padEnd(39)} ${String(expected.judges.calls).padStart(4)} asks  $${expected.judges.usd.toFixed(2)}`,
  );
  console.info(`Estimate: $${expected.total.toFixed(2)}`);
  if (args['dry-run']) return console.info('Dry run: no model was called.');

  if (process.env['CI']) throw new UsageError('it never runs in CI');
  const label = args.label;
  if (!label || !/^[a-z0-9-]+$/.test(label)) {
    throw new UsageError(
      '--label is needed: lowercase letters, digits, hyphens',
    );
  }
  if (args.limit === undefined) {
    throw new UsageError('--limit is needed: this run calls paid models');
  }
  const limit = positive(args.limit, '--limit');
  if (COMMITTED.includes(label) && (args.candidate || !judging)) {
    throw new UsageError(`${label} measures the product as it is`);
  }
  if (!process.env['ANTHROPIC_API_KEY']) {
    throw new UsageError('ANTHROPIC_API_KEY is not set');
  }
  const path = resultsPath(label);
  const against = args.against ? readResults(args.against) : undefined;
  const resume = args.overwrite
    ? undefined
    : unfinished(path, {
        cases: ids,
        repeats,
        ...(against && { against: against.label }),
        configuration,
      });
  lock();

  const spent = existsSync(LEDGER)
    ? (JSON.parse(readFileSync(LEDGER, 'utf8')) as { usd: number }).usd
    : 0;
  console.info(
    `Spent so far: $${spent.toFixed(2)} of $${limit.toFixed(2)}. Running “${label}”…`,
  );

  if (resume) console.info(`Going on from ${resume.runs.length} saved runs.`);
  const { results, stopped } = await runBenchmark({
    label,
    ...(resume && { resume }),
    save: (soFar) => writeJson(path, soFar),
    ...(against && { against: against.label }),
    cases,
    steps,
    configuration,
    repeats,
    llm: withCorrections(
      createAnthropicLlm(undefined, { timeFirstToken: true }),
      join(PRIVATE, 'outputs', label, 'corrections.jsonl'),
    ),
    ...(judging && { judge: createAnthropicLlm() }),
    count: remembered(createTokenCounter(TOKENIZER)),
    limit: new SpendingLimit(limit, spent, (usd) => writeJson(LEDGER, { usd })),
    outputs: {
      save: (run, output) => writeJson(outputPath(label, run), output),
      current: (run) => {
        if (!against) return undefined;
        const file = outputPath(against.label, run);
        return existsSync(file)
          ? (JSON.parse(readFileSync(file, 'utf8')) as Output).result
          : undefined;
      },
    },
    progress: (done, of) => {
      if (done % 20 === 0 || done === of) console.info(`${done} of ${of} runs`);
    },
  });

  const cost = results.spent_usd.steps + results.spent_usd.judges;
  console.info(
    `Wrote ${path}: ${results.runs.length} runs for $${cost.toFixed(2)}. ` +
      `What was generated is in ${PRIVATE}/outputs/${label}.`,
  );
  if (against) printGates(against, results, steps);
  if (!results.complete) {
    const why = stopped
      ? (stopped as Error).message
      : `${results.runs.filter((run) => run.unjudged).length} runs could not be judged`;
    console.error(`INCOMPLETE: ${why}\nThe same command goes on from here.`);
    process.exitCode = 1;
  }
}

/** The system prompt and schema repeat on every call: count each text once. */
function remembered(
  count: (text: string) => Promise<number>,
): (text: string) => Promise<number> {
  const known = new Map<string, Promise<number>>();
  return (text) => {
    const counting = known.get(text) ?? count(text);
    known.set(text, counting);
    // A failure is not remembered: the next run of the step asks again.
    counting.catch(() => known.delete(text));
    return counting;
  };
}

main().catch((error: unknown) => {
  const wrongUse =
    error instanceof UsageError ||
    (error as { code?: string }).code?.startsWith('ERR_PARSE_ARGS');
  console.error(
    '[ai-benchmark]',
    wrongUse ? `${(error as Error).message}\n\n${usage}` : error,
  );
  process.exitCode = 1;
});
