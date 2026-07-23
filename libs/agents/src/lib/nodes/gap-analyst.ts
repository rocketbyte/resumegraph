import { GapReportSchema } from '@cvgs/core';
import { callWithRepair } from '../structured.js';
import { gapAnalystMessages } from '../prompts.js';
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
    if (!state.job_spec) {
      throw new Error('gap_analyst requires job_spec from job_analyst');
    }
    const { value, usage } = await callWithRepair(
      deps.llm,
      GapReportSchema,
      gapAnalystMessages(state.job_spec, state.resume_text),
      { model: deps.routing.analystModel },
      deps.repairAttempts,
    );
    return {
      gap_report: value,
      usage: [{ node: 'gap_analyst', ...usage }],
    };
  };
}
