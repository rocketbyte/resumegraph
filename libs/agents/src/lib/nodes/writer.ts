import {
  TailoredResumeSchema,
  type GapReport,
  type JobSpec,
  type TailoredResume,
} from '@cvgs/core';
import { callWithRepair } from '../structured.js';
import { writerMessages, type WriterAnswer } from '../prompts.js';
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
 */
export function makeWriter(deps: PipelineDeps) {
  return async (
    input: WriterInput,
    onDelta?: (text: string) => void,
  ): Promise<WriterOutput> => {
    const { value, usage } = await callWithRepair(
      deps.llm,
      TailoredResumeSchema,
      writerMessages(
        input.job_spec,
        input.gap_report,
        input.answers,
        input.resume_text,
      ),
      { model: deps.routing.writerModel, stream: Boolean(onDelta), onDelta },
      deps.repairAttempts,
    );
    return { result: value, usage: { node: 'writer', ...usage } };
  };
}
