/**
 * Print what every AI step sends, as it is sent: settings, system prompt with
 * the resume rules, message and output schema (`ai-cost-and-speed`, #180).
 *
 *   pnpm nx run api:ai-prompts                     all seven
 *   pnpm nx run api:ai-prompts -- writer           one
 *
 * Calls nothing and shows nobody's data: what a message would quote is shown as
 * its {name}. To change any of it, see `libs/agents/src/lib/ai-steps.ts`.
 */
import { aiStep, type AiStep, type ModelSettings } from '@resumegraph/agents';
import type { LlmPort } from '@resumegraph/core';
import { z } from 'zod';
import { BENCHMARK_CASES } from './benchmark/cases/index.js';
import { runStep, STEPS, type Step } from './benchmark/steps.js';

/** The schema a step asks for, caught on its way out by a model that answers nothing. */
async function schemaOf(step: Step): Promise<unknown> {
  let schema: unknown;
  const llm: LlmPort = {
    structured: async (asked) => {
      schema = z.toJSONSchema(asked, { io: 'input' });
      throw new Error('nothing is called');
    },
  };
  await runStep(step, BENCHMARK_CASES[0], llm).catch(() => undefined);
  return schema;
}

/** A step's message with every quoted part shown as its name. */
function template(step: AiStep<never>): string {
  const names = new Proxy({}, { get: (_, name) => `{${String(name)}}` });
  return step.message(names as never).join('\n\n');
}

const settings = ({ model, thinking, effort }: ModelSettings): string =>
  `${model}, reasoning ${thinking}${effort ? `, effort ${effort}` : ''}`;

async function main(asked: string[]): Promise<void> {
  const unknown = asked.filter((name) => !STEPS.includes(name as Step));
  if (unknown.length > 0) {
    console.error(
      `No such step: ${unknown.join(', ')}. Steps: ${STEPS.join(', ')}`,
    );
    process.exitCode = 1;
    return;
  }

  for (const name of asked.length > 0 ? (asked as Step[]) : STEPS) {
    const step = aiStep(name) as AiStep<never>;
    const schema = JSON.stringify(await schemaOf(name), null, 2);
    console.log(
      [
        `${'='.repeat(78)}\n${name}\n${'='.repeat(78)}`,
        `Model:         ${settings(step)}`,
        `Fallback:      ${step.fallback ? settings(step.fallback) : 'none'}`,
        `Output limit:  ${step.maxTokens} tokens`,
        `Cached:        system prompt and schema${step.cacheInput ? ', and the first part of the message' : ''}`,
        `Size:          system ${step.system.length} characters, schema ${JSON.stringify(JSON.parse(schema)).length}`,
        `\n--- System prompt ---\n${step.system}`,
        `\n--- Message ---\n${template(step)}`,
        `\n--- Output schema ---\n${schema}\n`,
      ].join('\n'),
    );
  }
  if (asked.length === 0 || asked.includes('gap_analyst')) {
    console.log(
      'gap_analyst is asked for `roles` only when the candidate has no career profile.',
    );
  }
}

void main(process.argv.slice(2));
