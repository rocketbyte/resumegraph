import { JobSpecSchema } from '@resumegraph/core';
import { callWithRepair } from '../structured.js';
import { aiStep, stepMessages } from '../ai-steps.js';
import { nodeSpan, usageAttributes } from '../node-span.js';
import type { AnalyzeStateType, PipelineDeps } from '../state.js';

/** `job_analyst`: split the posting into screenable, keyword-tagged requirements. */
export function makeJobAnalyst(deps: PipelineDeps) {
  return async (
    state: AnalyzeStateType,
  ): Promise<Partial<AnalyzeStateType>> => {
    const step = aiStep('job_analyst', deps.steps);
    return nodeSpan(deps, 'job_analyst', step.model, async (span) => {
      const { value, usage } = await callWithRepair(
        deps.llm,
        JobSpecSchema,
        stepMessages(step, { posting: state.job_text }),
        step,
        { maxRepairs: deps.repairAttempts },
      );
      span.setAttributes({
        ...usageAttributes(usage),
        'cvgs.requirements': value.requirements.length,
      });
      return {
        job_spec: value,
        usage: [{ node: 'job_analyst', ...usage }],
      };
    });
  };
}
