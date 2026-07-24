import { JobSpecSchema } from '@cvgs/core';
import { callWithRepair } from '../structured.js';
import { jobAnalystMessages } from '../prompts.js';
import type { AnalyzeStateType, PipelineDeps } from '../state.js';

/** `job_analyst`: split the posting into screenable, keyword-tagged requirements. */
export function makeJobAnalyst(deps: PipelineDeps) {
  return async (
    state: AnalyzeStateType,
  ): Promise<Partial<AnalyzeStateType>> => {
    const { value, usage } = await callWithRepair(
      deps.llm,
      JobSpecSchema,
      jobAnalystMessages(state.job_text),
      { model: deps.routing.extractorModel },
      deps.repairAttempts,
    );
    return {
      job_spec: value,
      usage: [{ node: 'job_analyst', ...usage }],
    };
  };
}
