import { GapReportSchema } from '@resumegraph/core';
import { callWithRepair } from '../structured.js';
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
    const model = deps.routing.analystModel;
    return nodeSpan(
      deps,
      'gap_analyst',
      model,
      async (span) => {
        const { value, usage } = await callWithRepair(
          deps.llm,
          GapReportSchema,
          gapAnalystMessages(jobSpec, state.resume_text),
          { model },
          deps.repairAttempts,
        );
        span.setAttributes({
          ...usageAttributes(usage),
          // The score, not the verdict: a number aggregates, and the verdict is
          // prose written about a named candidate.
          'cvgs.match_score': value.match_score,
        });
        return {
          gap_report: value,
          usage: [{ node: 'gap_analyst', ...usage }],
        };
      },
      state.usage,
    );
  };
}
