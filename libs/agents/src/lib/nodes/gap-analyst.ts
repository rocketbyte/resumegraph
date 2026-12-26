import {
  GapAnalysisSchema,
  GapAnalysisWithRolesSchema,
} from '@resumegraph/core';
import { callWithRepair } from '../structured.js';
import { aiStep } from '../ai-steps.js';
import { gapAnalystMessages } from '../prompts.js';
import { nodeSpan, usageAttributes } from '../node-span.js';
import type { AnalyzeStateType, PipelineDeps } from '../state.js';

/**
 * `gap_analyst`: score the resume against each requirement and draft exactly one
 * question per weak requirement (the schema refinement enforces one-question-if-
 * not-strong; the prompt enforces strictness and "never assume they lack it").
 */
export function makeGapAnalyst(deps: PipelineDeps) {
  return async (
    state: AnalyzeStateType,
  ): Promise<Partial<AnalyzeStateType>> => {
    const jobSpec = state.job_spec;
    if (!jobSpec) {
      throw new Error('gap_analyst requires job_spec from job_analyst');
    }
    const step = aiStep('gap_analyst', deps.steps);
    return nodeSpan(
      deps,
      'gap_analyst',
      step.model,
      async (span) => {
        const messages = gapAnalystMessages(
          jobSpec,
          state.resume_text,
          deps.steps,
        );
        const options = { maxRepairs: deps.repairAttempts };
        const { value, usage } = state.roles_known
          ? await callWithRepair(
              deps.llm,
              GapAnalysisSchema,
              messages,
              step,
              options,
            )
          : await callWithRepair(
              deps.llm,
              GapAnalysisWithRolesSchema,
              messages,
              step,
              options,
            );
        span.setAttributes({
          ...usageAttributes(usage),
          'cvgs.match_score': value.match_score,
        });
        return {
          gap_report: { roles: [], ...value },
          usage: [{ node: 'gap_analyst', ...usage }],
        };
      },
      state.usage,
    );
  };
}
