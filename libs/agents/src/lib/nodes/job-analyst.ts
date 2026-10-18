import { JobSpecSchema } from '@resumegraph/core';
import { callWithRepair } from '../structured.js';
import { jobAnalystMessages } from '../prompts.js';
import { nodeSpan, usageAttributes } from '../node-span.js';
import type { AnalyzeStateType, PipelineDeps } from '../state.js';

/** `job_analyst`: split the posting into screenable, keyword-tagged requirements. */
export function makeJobAnalyst(deps: PipelineDeps) {
  return async (
    state: AnalyzeStateType,
  ): Promise<Partial<AnalyzeStateType>> => {
    const model = deps.routing.extractorModel;
    return nodeSpan(deps, 'job_analyst', model, async (span) => {
      const { value, usage, attempts } = await callWithRepair(
        deps.llm,
        JobSpecSchema,
        jobAnalystMessages(state.job_text),
        { model },
        deps.repairAttempts,
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
        'cvgs.requirements': value.requirements.length,
      });
      return {
        job_spec: value,
        usage: [{ node: 'job_analyst', ...usage }],
      };
    });
  };
}
