import { aiStep, type AiSteps } from '@resumegraph/agents';
import type { LlmPort } from '@resumegraph/core';
import type { BenchmarkCase } from './cases/index.js';
import { JUDGES, checksInvention, comparesBlind } from './judge.js';
import { modelledCost } from './prices.js';
import { requestText } from './recorder.js';
import { runStep, translationTexts, type Step } from './steps.js';

/**
 * Characters per token of the newer models' tokenizer on this kind of text, on
 * the low side: an estimate that turns out too high is the safe mistake.
 */
const CHARS_PER_TOKEN = 3;
/** Extra calls for corrections, as a share of the first ones. */
const CORRECTIONS = 1.15;
/** What the judge writes, its reasoning included. */
const JUDGE_OUTPUT_TOKENS = 1200;

const tokens = (text: string) => Math.ceil(text.length / CHARS_PER_TOKEN);

/** What a good answer looks like, to size the output by. */
function expectedOutput(step: Step, c: BenchmarkCase): string {
  const resume = JSON.stringify(c.resume);
  switch (step) {
    case 'job_analyst':
      return JSON.stringify(c.job);
    case 'gap_analyst':
      // The reasoning, which is billed as output and the labels do not show.
      return JSON.stringify(c.gap) + 'x'.repeat(300 * c.gap.matches.length);
    case 'writer':
      return resume + 'x'.repeat(1500);
    case 'cover_letter_writer':
      return 'x'.repeat(2400);
    case 'profile_structurer':
      return resume;
    case 'profile_merger':
      return JSON.stringify(c.merge_plan);
    case 'resume_translator':
      return JSON.stringify(translationTexts(c));
  }
}

/** The request a step sends first, taken before any provider sees it. */
async function firstRequest(
  step: Step,
  c: BenchmarkCase,
  configuration: AiSteps,
): Promise<string> {
  let request = '';
  const stop = new Error('estimate only');
  const llm: LlmPort = {
    async structured(schema, messages) {
      request = requestText(schema, messages).whole;
      throw stop;
    },
  };
  await runStep(step, c, llm, configuration).catch((error: unknown) => {
    if (error !== stop) throw error;
  });
  return request;
}

export interface Estimate {
  steps: { step: Step; model: string; calls: number; usd: number }[];
  judges: { calls: number; usd: number };
  total: number;
}

/** What a run should cost, with a cold cache. Calls no model. */
export async function estimate(options: {
  cases: readonly BenchmarkCase[];
  steps: readonly Step[];
  configuration: AiSteps;
  repeats: number;
  comparing: boolean;
  judging: boolean;
}): Promise<Estimate> {
  const { cases, repeats, comparing, judging } = options;
  const judges = { calls: 0, usd: 0 };
  const steps: Estimate['steps'] = [];
  for (const step of options.steps) {
    const { model } = aiStep(step, options.configuration);
    let usd = 0;
    for (const c of cases) {
      const output = tokens(expectedOutput(step, c));
      const prompt = tokens(await firstRequest(step, c, options.configuration));
      usd +=
        modelledCost(model, { prompt, marked: prompt, cached: 0, output }) *
        CORRECTIONS *
        repeats;

      const ask = (judge: string, documents: number, times: number) => {
        judges.calls += times;
        judges.usd +=
          times *
          modelledCost(judge, {
            prompt:
              tokens(c.resume_text + c.posting) + output * documents + 800,
            marked: 0,
            cached: 0,
            output: JUDGE_OUTPUT_TOKENS,
          });
      };
      if (judging && checksInvention(step)) ask(JUDGES.invention, 1, repeats);
      if (judging && comparing && comparesBlind(step, 0))
        ask(JUDGES.comparison, 2, 1);
    }
    steps.push({ step, model, calls: cases.length * repeats, usd });
  }
  return {
    steps,
    judges,
    total: steps.reduce((sum, s) => sum + s.usd, 0) + judges.usd,
  };
}
