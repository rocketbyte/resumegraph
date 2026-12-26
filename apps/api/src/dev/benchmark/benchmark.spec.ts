import {
  matchDeterministically,
  validatePlan,
  type LlmPort,
} from '@resumegraph/core';
import { oracleLlm } from '../../testing/benchmark-oracle.js';
import { BENCHMARK_CASES } from './cases/index.js';
import { gateFailures } from './gates.js';
import { billedCost } from './prices.js';
import { report, stepFigures } from './report.js';
import type { Results } from './results.js';
import { runBenchmark, type BenchmarkOptions, type Output } from './run.js';
import { SpendingLimit } from './spending.js';
import { PRODUCT_MODEL, STEPS } from './steps.js';

/** Remembers what was generated, and compares with what `earlier` generated. */
const outputs = (earlier?: Map<string, Output>) => {
  const saved = new Map<string, Output>();
  const key = (run: { step: string; case: string; repeat: number }) =>
    `${run.step}.${run.case}.${run.repeat}`;
  return {
    saved,
    save: (run: Parameters<typeof key>[0], output: Output) =>
      void saved.set(key(run), output),
    current: (run: Parameters<typeof key>[0]) => earlier?.get(key(run))?.result,
  };
};

const run = (options: Partial<BenchmarkOptions> = {}) =>
  runBenchmark({
    label: 'baseline',
    cases: BENCHMARK_CASES.slice(0, 2),
    steps: STEPS,
    models: PRODUCT_MODEL,
    repeats: 1,
    llm: oracleLlm(),
    judge: oracleLlm(),
    count: async (text) => Math.ceil(text.length / 4),
    limit: new SpendingLimit(100, 0),
    outputs: outputs(),
    ...options,
  });

const isWriter = (system: string) =>
  system.startsWith('You are an expert resume writer');

describe('the benchmark cases', () => {
  it('label what their own texts say', () => {
    for (const c of BENCHMARK_CASES) {
      const posting = c.posting.toLowerCase();
      for (const r of c.job.requirements) {
        expect(
          r.keywords.some((k) => posting.includes(k.toLowerCase())),
          `${c.id}: ${r.id} is in the posting`,
        ).toBe(true);
      }
      for (const a of c.answers) {
        expect(c.job.requirements.map((r) => r.id)).toContain(a.requirement_id);
      }
      for (const term of c.keep) expect(c.resume_text).toContain(term);

      // A merge the rules settle alone would call no model, and measure nothing.
      const rules = matchDeterministically(c.resume, c.incoming);
      expect(rules.residue, c.id).not.toHaveLength(0);
      expect(validatePlan(c.merge_plan, c.resume, c.incoming).ok).toBe(true);
      for (const settled of rules.plan.entries) {
        expect(c.merge_plan.entries, c.id).toContainEqual(settled);
      }
    }
  });

  it('are scored in full when every step is right', async () => {
    const all = { cases: BENCHMARK_CASES };
    const first = outputs();
    const { results: before } = await run({ ...all, outputs: first });
    const { results: after } = await run({
      ...all,
      outputs: outputs(first.saved),
    });
    expect(after.complete).toBe(true);
    for (const step of STEPS) {
      expect(gateFailures(step, before, after), step).toEqual([]);
    }
  });
});

describe('measuring a step', () => {
  it('counts both attempts of a corrected answer', async () => {
    let drafts = 0;
    const llm = oracleLlm((system, right) =>
      isWriter(system) && drafts++ === 0
        ? {
            ...(right as object),
            resume_object: {
              ...BENCHMARK_CASES[0].resume,
              summary: 'Saved the company $77 million.',
            },
            answer_placements: [],
          }
        : right,
    );
    const { results } = await run({
      llm,
      cases: [BENCHMARK_CASES[0]],
      steps: ['writer'],
    });

    const [{ attempts, quality }] = results.runs;
    expect(attempts.map((a) => a.outcome)).toEqual([
      'rejected_check',
      'accepted',
    ]);
    expect(quality?.['unsupported_claims']).toBe(0);
    const one = billedCost(PRODUCT_MODEL.writer, {
      input: 1000,
      cache_read: 0,
      cache_write: 0,
      output: 100,
    });
    expect(results.spent_usd.steps).toBeCloseTo(2 * one);
  });

  it('keeps a failed step as a measurement, with what it spent', async () => {
    const { results } = await run({
      llm: oracleLlm(() => ({})),
      cases: [BENCHMARK_CASES[0]],
      steps: ['gap_analyst'],
    });
    expect(results.complete).toBe(true);
    expect(results.runs[0].succeeded).toBe(false);
    expect(results.runs[0].attempts).toHaveLength(3);
    expect(results.spent_usd.steps).toBeGreaterThan(0);
  });

  it('stops before a call that could pass the limit, and keeps the rest', async () => {
    const limit = new SpendingLimit(0.2, 0);
    const { results } = await run({ limit, cases: BENCHMARK_CASES });
    expect(results.complete).toBe(false);
    expect(results.runs.length).toBeGreaterThan(0);
    expect(limit.spent).toBeLessThanOrEqual(0.2);
    expect(results.spent_usd.steps + results.spent_usd.judges).toBeCloseTo(
      limit.spent,
    );

    // The same run again: nothing left to spend loses nothing, and a higher
    // limit measures only what is missing.
    const again = { cases: BENCHMARK_CASES, resume: results };
    const refused = await run({ ...again, limit: new SpendingLimit(0.2, 0.2) });
    expect(refused.results.runs).toEqual(results.runs);
    const { results: finished } = await run(again);
    expect(finished.complete).toBe(true);
    expect(finished.runs).toHaveLength(STEPS.length * BENCHMARK_CASES.length);
    expect(finished.runs).toEqual(expect.arrayContaining(results.runs));
  });

  it('keeps a paid answer that could not be counted', async () => {
    let counts = 0;
    const { results } = await run({
      steps: ['job_analyst'],
      count: async () => {
        if (counts++ === 0) throw new Error('unreachable');
        return 10;
      },
    });
    expect(results.runs.map((r) => r.succeeded)).toEqual([true, true]);
    expect(
      results.runs.filter((r) => r.attempts[0].same_tokenizer === null),
    ).toHaveLength(1);
  });

  it('gives up when the provider keeps failing, and prices none of it as free', async () => {
    let calls = 0;
    const down: LlmPort = {
      structured: (...call) =>
        calls++ === 0
          ? oracleLlm().structured(...call)
          : Promise.reject(
              Object.assign(new Error('low credit'), { status: 400 }),
            ),
    };
    const { results, stopped } = await run({
      llm: down,
      cases: BENCHMARK_CASES,
      steps: ['job_analyst'],
    });
    expect(stopped).toBeDefined();
    expect(results.complete).toBe(false);
    expect(results.runs.length).toBeLessThan(BENCHMARK_CASES.length);
    const [paid] = results.runs.filter((r) => r.succeeded);
    expect(stepFigures(results.runs).cold_usd).toBe(paid.attempts[0].cold_usd);
  });

  it('puts no text of a person, a posting or a model in the results', async () => {
    const { results } = await run({ cases: BENCHMARK_CASES });
    const texts = new Set<string>();
    JSON.stringify(results.runs, (_key, value: unknown) => {
      if (typeof value === 'string') texts.add(value);
      return value;
    });
    const identifiers = [
      ...STEPS,
      ...BENCHMARK_CASES.map((c) => c.id),
      ...Object.values(PRODUCT_MODEL),
      'accepted',
      'off',
    ];
    expect([...texts].filter((text) => !identifiers.includes(text))).toEqual(
      [],
    );
  });
});

describe('adopting a candidate', () => {
  it('refuses a writer that adds a detail nobody stated, however cheap', async () => {
    const first = outputs();
    const { results: baseline } = await run({
      steps: ['writer'],
      outputs: first,
    });
    const { results: candidate } = await run({
      label: 'cheap-writer',
      steps: ['writer'],
      outputs: outputs(first.saved),
      models: { ...PRODUCT_MODEL, writer: 'claude-haiku-5-5' },
      judge: oracleLlm((system, right) =>
        system.startsWith('You check')
          ? {
              unsupported: [
                { sentence: 'Checked entries.', detail: 'checking' },
              ],
            }
          : right,
      ),
    });
    // Every check in code passes: only the judge sees it.
    expect(candidate.runs[0].quality?.['unsupported_claims']).toBe(0);
    expect(gateFailures('writer', baseline, candidate)).toEqual([
      { measure: 'invented_details', before: 0, after: 1 },
    ]);
  });

  it('refuses a gap analysis that finds proof that is not there', async () => {
    const steps = ['gap_analyst'] as const;
    const { results: baseline } = await run({ steps });
    const { results: candidate } = await run({
      steps,
      llm: oracleLlm((_system, right) => {
        const report = right as (typeof BENCHMARK_CASES)[number]['gap'];
        return {
          ...report,
          matches: report.matches.map((m) => ({
            ...m,
            evidence: 'strong',
            question: '',
          })),
        };
      }),
    });
    expect(
      gateFailures('gap_analyst', baseline, candidate).map((f) => f.measure),
    ).toContain('wrong_strong');
  });

  it('refuses a writer nobody judged or compared', async () => {
    const steps = ['writer'] as const;
    const { results: baseline } = await run({ steps });
    const { results: candidate } = await run({
      steps,
      judge: oracleLlm(() => ({})),
    });
    expect(candidate.complete).toBe(false);
    expect(
      gateFailures('writer', baseline, candidate).map((f) => f.measure),
    ).toEqual(['runs_missing', 'comparisons_missing', 'invented_details']);
  });

  it('refuses a version readers like less, told blind', async () => {
    const steps = ['writer'] as const;
    const first = outputs();
    const { results: baseline } = await run({ steps, outputs: first });
    const mine = 'I am the version in use.';
    const { results: candidate } = await run({
      steps,
      against: 'baseline',
      outputs: {
        save: () => undefined,
        current: (r) => {
          const saved = first.saved.get(`${r.step}.${r.case}.${r.repeat}`);
          const result = structuredClone(saved?.result) as {
            resume_object: { summary: string };
          };
          result.resume_object.summary = mine;
          return result as never;
        },
      },
      // Prefers the version in use wherever it is shown.
      judge: oracleLlm((system, right, messages) => {
        if (!system.startsWith('Two ')) return right;
        const [, shown] = messages;
        const isFirst =
          shown.content.indexOf(mine) <
          shown.content.indexOf('SECOND VERSION:');
        return { reason: '', better: isFirst ? 'first' : 'second' };
      }),
    });
    expect(candidate.runs.map((r) => r.preferred)).toEqual([
      'current',
      'current',
    ]);
    expect(
      gateFailures('writer', baseline, candidate).map((f) => f.measure),
    ).toEqual(['comparisons_lost']);
  });
});

describe('the report', () => {
  it('gives every step its before, after and percentage, and names a missed target', async () => {
    const { results: before } = await run();
    const { results: measured } = await run({
      label: 'final',
      models: { ...PRODUCT_MODEL, writer: 'claude-haiku-5-5' },
    });
    // A cheaper writer, and the same text at six seconds a call.
    const after: Results = {
      ...measured,
      runs: measured.runs.map((r) => ({
        ...r,
        attempts: r.attempts.map((a) => ({ ...a, total_ms: 6000 })),
      })),
    };
    const text = report(before, after);

    for (const step of STEPS) expect(text).toContain(`### \`${step}\``);
    const writer = text.slice(text.indexOf('### `writer`'));
    expect(writer).toMatch(
      /\| Cost, cold cache\s*\| \$0\.0030 \| \$0\.0002 \| −94% \|/,
    );
    expect(text).toContain(
      '**Missed: Input and output tokens of a tailoring, one tokenizer.**',
    );
    expect(text).toContain('**Missed: Time to the first visible part');
    expect(text).toContain('2 made-up cases with 1 repeats');
    expect(text).toContain('read on 2026-12-25');
  });
});
