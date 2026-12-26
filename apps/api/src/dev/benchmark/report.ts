import { comparisonsLost, failedShare, GATES, gateFailures } from './gates.js';
import { PRICES } from './prices.js';
import type { AttemptRecord } from './recorder.js';
import {
  mean,
  median,
  providerFailed,
  type Results,
  type RunRecord,
} from './results.js';
import { STEPS, TAILORING, type Step } from './steps.js';

/** What one step takes on average, every attempt included. */
interface StepFigures {
  input: number;
  cache_read: number;
  cache_write: number;
  output: number;
  same_input: number;
  same_output: number;
  cold_usd: number;
  warm_usd: number;
  /** The typical run: one slow answer says nothing about the step. */
  time_ms: number;
}

const sum = (run: RunRecord, of: (a: AttemptRecord) => number): number =>
  run.attempts.reduce((total, attempt) => total + of(attempt), 0);

/**
 * Reasoning is output nobody sees, so only the provider can count it: an
 * attempt that reasoned counts what was billed, in its own model's tokens.
 */
const sameTokens = (a: AttemptRecord, of: 'input' | 'output'): number =>
  of === 'output' && a.thinking !== 'off'
    ? a.output
    : (a.same_tokenizer?.[of] ?? 0);

export function stepFigures(all: readonly RunRecord[]): StepFigures {
  const runs = all.filter((run) => !providerFailed(run));
  const average = (of: (a: AttemptRecord) => number) =>
    mean(runs.map((run) => sum(run, of)));
  const counted = runs.filter((run) =>
    run.attempts.every((a) => a.same_tokenizer),
  );
  const same = (of: 'input' | 'output') =>
    mean(counted.map((run) => sum(run, (a) => sameTokens(a, of))));
  return {
    input: average((a) => a.input),
    cache_read: average((a) => a.cache_read),
    cache_write: average((a) => a.cache_write),
    output: average((a) => a.output),
    same_input: same('input'),
    same_output: same('output'),
    cold_usd: average((a) => a.cold_usd),
    warm_usd: average((a) => a.warm_usd),
    time_ms: median(runs.map((run) => sum(run, (a) => a.total_ms))),
  };
}

function added(figures: readonly StepFigures[]): StepFigures {
  const total = { ...figures[0] };
  for (const next of figures.slice(1)) {
    for (const key of Object.keys(total) as (keyof StepFigures)[]) {
      total[key] += next[key];
    }
  }
  return total;
}

/**
 * How long after asking the candidate first sees part of the resume: its first
 * finished part when the product streams, the whole answer when it does not.
 */
function firstVisibleMs(results: Results): number {
  const runs = results.runs.filter((run) => run.step === 'writer');
  if (!results.streams) return stepFigures(runs).time_ms;
  return median(runs.flatMap((run) => run.attempts[0]?.first_part_ms ?? []));
}

const change = (before: number, after: number): number =>
  before === 0 ? 0 : ((after - before) / before) * 100;
const percent = (before: number, after: number): string => {
  if (before === 0) return after === 0 ? '0%' : 'new';
  const value = change(before, after);
  return `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(0)}%`;
};

const whole = (value: number) => Math.round(value).toLocaleString('en-US');
const dollars = (value: number) => `$${value.toFixed(4)}`;
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;
const score = (value: number) => String(Math.round(value * 100) / 100);

const COLUMNS: [
  name: string,
  key: keyof StepFigures,
  format: (value: number) => string,
][] = [
  ['Cost, cold cache', 'cold_usd', dollars],
  ['Cost, warm cache', 'warm_usd', dollars],
  ['Time (median)', 'time_ms', seconds],
  ['Input tokens, uncached', 'input', whole],
  ['Input tokens, cache read', 'cache_read', whole],
  ['Input tokens, cache write', 'cache_write', whole],
  ['Output tokens', 'output', whole],
  ['Input, one tokenizer', 'same_input', whole],
  ['Output, one tokenizer', 'same_output', whole],
];

function table(header: string[], rows: string[][]): string {
  const line = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return [
    line(header),
    line(header.map((_, i) => (i === 0 ? '---' : '---:'))),
    ...rows.map(line),
  ].join('\n');
}

const figuresTable = (before: StepFigures, after: StepFigures): string =>
  table(
    ['Measure', 'Before', 'After', 'Change'],
    COLUMNS.map(([name, key, format]) => [
      name,
      format(before[key]),
      format(after[key]),
      percent(before[key], after[key]),
    ]),
  );

function qualityTable(
  was: readonly RunRecord[],
  is: readonly RunRecord[],
): string {
  const measures = [
    ...new Set(
      [...was, ...is].flatMap((run) => Object.keys(run.quality ?? {})),
    ),
  ];
  const average = (runs: readonly RunRecord[], measure: string) =>
    mean(runs.flatMap((run) => run.quality?.[measure] ?? []));
  const rows = measures.map((measure): [string, number, number] => [
    measure.replaceAll('_', ' '),
    average(was, measure),
    average(is, measure),
  ]);
  rows.push(['failed runs, %', failedShare(was), failedShare(is)]);
  return table(
    ['Quality', 'Before', 'After', 'Change'],
    rows.map(([name, before, after]) => [
      name,
      score(before),
      score(after),
      percent(before, after),
    ]),
  );
}

const models = (runs: readonly RunRecord[]): string =>
  [...new Set(runs.flatMap((run) => run.attempts.map((a) => a.model)))].join(
    ', ',
  );

interface Target {
  name: string;
  target: string;
  measured: string;
  met: boolean;
  why: string;
}

function targets(
  before: Results,
  after: Results,
  figures: (results: Results, step: Step) => StepFigures,
): Target[] {
  const tailoring = (results: Results) =>
    added(TAILORING.map((step) => figures(results, step)));
  const was = tailoring(before);
  const is = tailoring(after);

  /** The step that still takes most of a measure, which is where a miss is. */
  const largest = (of: (f: StepFigures) => number): string => {
    const shares = TAILORING.map((step) => ({
      step,
      value: of(figures(after, step)),
    })).sort((a, b) => b.value - a.value);
    const total = shares.reduce((t, s) => t + s.value, 0);
    return `${shares[0].step} takes ${Math.round((shares[0].value / total) * 100)}% of what is left`;
  };
  const reduction = (
    name: string,
    least: number,
    of: (f: StepFigures) => number,
  ): Target => ({
    name,
    target: `at least ${least}% less`,
    measured: percent(of(was), of(is)),
    met: change(of(was), of(is)) <= -least,
    why: largest(of),
  });

  const visible = firstVisibleMs(after);
  const worse = STEPS.flatMap((step) =>
    gateFailures(step, before, after).map(
      (f) =>
        `${step}: ${f.measure.replaceAll('_', ' ')} ${score(f.before)} → ${score(f.after)}`,
    ),
  );
  return [
    reduction('Cost of a tailoring', 60, (f) => f.cold_usd),
    reduction(
      'Input and output tokens of a tailoring, one tokenizer',
      25,
      (f) => f.same_input + f.same_output,
    ),
    reduction('Time to the finished resume', 40, (f) => f.time_ms),
    {
      name: 'Time to the first visible part of the resume',
      target: 'under 5 s',
      measured: `${seconds(firstVisibleMs(before))} → ${seconds(visible)}`,
      met: visible < 5000,
      why: after.streams
        ? 'the summary, which is the first part shown, is finished later than that'
        : 'the resume is shown only when it is finished',
    },
    {
      name: 'Quality',
      target: 'no worse on any step',
      measured: worse.length === 0 ? 'every gate passed' : 'a gate failed',
      met: worse.length === 0,
      why: worse.join('; '),
    },
  ];
}

/** The before, the after and the percentage of every step, as Markdown. */
export function report(before: Results, after: Results): string {
  const missing = STEPS.filter((step) =>
    [before, after].some(
      (r) => !r.runs.some((run) => run.step === step && !providerFailed(run)),
    ),
  );
  if (missing.length > 0) {
    throw new Error(
      `both results must have measured every step; missing: ${missing.join(', ')}`,
    );
  }
  const runsOf = (results: Results, step: Step) =>
    results.runs.filter((run) => run.step === step);
  const figures = (results: Results, step: Step) =>
    stepFigures(runsOf(results, step));
  const tailoring = (results: Results) =>
    added(TAILORING.map((step) => figures(results, step)));

  const goals = targets(before, after, figures);
  const missed = goals.filter((goal) => !goal.met);
  const used = [
    ...new Set(
      [before, after].flatMap((r) =>
        r.runs.flatMap((run) => run.attempts.map((a) => a.model)),
      ),
    ),
  ].sort();

  const caveats: string[] = [];
  for (const results of [before, after]) {
    if (!results.complete) {
      caveats.push(
        `**“${results.label}” is incomplete**: it stopped after ${results.runs.length} runs, so its averages do not cover every case equally.`,
      );
    }
    const unanswered = results.runs.filter(providerFailed).length;
    if (unanswered > 0) {
      caveats.push(
        `${unanswered} runs of “${results.label}” failed at the provider. They count as failed runs, and are left out of tokens, cost and time.`,
      );
    }
    const uncounted = results.runs.filter((run) =>
      run.attempts.some((a) => !a.same_tokenizer),
    ).length;
    if (uncounted > 0) {
      caveats.push(
        `${uncounted} runs of “${results.label}” could not be counted with one tokenizer and are left out of those rows.`,
      );
    }
    const unjudged = results.runs.filter((run) => run.unjudged).length;
    if (unjudged > 0) {
      caveats.push(
        `${unjudged} runs of “${results.label}” could not be judged and are left out of the judged measures.`,
      );
    }
  }
  if (
    before.cases.join() !== after.cases.join() ||
    before.repeats !== after.repeats
  ) {
    caveats.push('**The two did not run the same cases and repeats.**');
  }
  if (before.prices_read_on !== after.prices_read_on) {
    caveats.push('**The two were priced on different days.**');
  }

  const section = (step: Step): string => {
    const was = runsOf(before, step);
    const is = runsOf(after, step);
    const attempts = (runs: readonly RunRecord[]) =>
      mean(runs.map((run) => run.attempts.length)).toFixed(2);
    const lost = comparisonsLost(is);
    return [
      `### \`${step}\``,
      '',
      `Model: ${models(was)} → ${models(is)}. Calls per run: ${attempts(was)} → ${attempts(is)}.` +
        (lost === null
          ? ''
          : ` Read blind, the earlier version was preferred in ${Math.round(lost)}% of the pairs with a winner.`),
      '',
      figuresTable(figures(before, step), figures(after, step)),
      '',
      qualityTable(was, is),
    ].join('\n');
  };

  return `${[
    '# What each AI step costs, before and after',
    '',
    'Generated by `pnpm nx run api:ai-benchmark --report`. Do not edit: run it again.',
    '',
    `“${before.label}” was measured on ${before.measured_on} and “${after.label}” on ${after.measured_on}, on ${after.cases.length} made-up cases with ${after.repeats} repeats each. Every figure is the average of one run of a step with all its attempts; times are medians.`,
    '',
    ...caveats.flatMap((caveat) => [caveat, '']),
    '## Targets',
    '',
    table(
      ['Target', 'Wanted', 'Measured', 'Met'],
      goals.map((g) => [
        g.name,
        g.target,
        g.measured,
        g.met ? 'yes' : '**no**',
      ]),
    ),
    '',
    ...(missed.length === 0
      ? ['Every target was met.']
      : missed.map((goal) => `- **Missed: ${goal.name}.** ${goal.why}.`)),
    '',
    `## A whole tailoring (${TAILORING.map((step) => `\`${step}\``).join(', ')})`,
    '',
    figuresTable(tailoring(before), tailoring(after)),
    '',
    '## Each step',
    '',
    STEPS.map(section).join('\n\n'),
    '',
    '## How to read this',
    '',
    `- **Prices** are in dollars per million tokens, read on ${after.prices_read_on}: ${used
      .map(
        (model) =>
          `${model} $${PRICES[model].input} in, $${PRICES[model].output} out, $${PRICES[model].cacheRead} cache read`,
      )
      .join('; ')}. A cache write costs 1.25 times the input price.`,
    '- **Cold** is a first request; **warm** is one whose system prompt and schema another request had just cached. Both are worked out from the token counts, so they do not depend on what was cached during the run.',
    `- **One tokenizer**: models count the same words differently, so the same text was also counted with ${after.tokenizer}. A step that reasons counts its output as billed, because the reasoning is not shown.`,
    `- **Quality** shares are out of 100; the rest are counts per run. ${after.judges.invention} looked for invented details in every run; ${after.judges.comparison} compared the first repeat of each case with the earlier version, without knowing which was which. What must hold for a change to be adopted is in \`apps/api/src/dev/benchmark/gates.ts\` (${Object.values(GATES).reduce((n, g) => n + Object.keys(g).length, 0)} rules).`,
    `- **Spent** on these two runs: $${[before, after].reduce((t, r) => t + r.spent_usd.steps + r.spent_usd.judges, 0).toFixed(2)}.`,
  ].join('\n')}\n`;
}
