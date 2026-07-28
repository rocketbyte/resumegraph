import {
  TailoredResumeSchema,
  type GapReport,
  type JobSpec,
  type TailoredResume,
} from '@cvgs/core';
import { callWithRepair } from '../structured.js';
import { writerMessages, type WriterAnswer } from '../prompts.js';
import { nodeSpan, usageAttributes } from '../node-span.js';
import type { NodeUsage, PipelineDeps } from '../state.js';

export interface WriterInput {
  resume_text: string;
  job_spec: JobSpec;
  gap_report: GapReport;
  answers: WriterAnswer[];
}

export interface WriterOutput {
  result: TailoredResume;
  usage: NodeUsage;
}

/**
 * `writer`: rewrite grounded only in the resume + answers, emitting the structured
 * `TailoredResume`. When `onDelta` is supplied it streams incremental text during
 * the 60-120s rewrite (the final validated value is still returned).
 *
 * The reported unit of work encloses the WHOLE call, not just its start. This is
 * the longest and most expensive step in the product, and a span that ended when
 * streaming began would report the one number nobody needs.
 */
export function makeWriter(deps: PipelineDeps) {
  return async (
    input: WriterInput,
    onDelta?: (text: string) => void,
  ): Promise<WriterOutput> => {
    const model = deps.routing.writerModel;
    return nodeSpan(deps, 'writer', model, async (span) => {
      const { value, usage, attempts } = await callWithRepair(
        deps.llm,
        TailoredResumeSchema,
        writerMessages(
          input.job_spec,
          input.gap_report,
          input.answers,
          input.resume_text,
        ),
        { model, stream: Boolean(onDelta), onDelta },
        deps.repairAttempts,
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
        'cvgs.answers': input.answers.length,
        'cvgs.still_missing': value.still_missing.length,
      });
      return { result: value, usage: { node: 'writer', ...usage } };
    });
  };
}
