import {
  TailoredResumeSchema,
  describeViolations,
  asResumeObject,
  placementViolations,
  type AnswerAttribution,
  type GapReport,
  type JobSpec,
  type ResumeObject,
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
  /**
   * The structured record the run is grounded in, when there is one.
   *
   * Only placement needs it: a role key means nothing without the resume it was
   * minted against. Absent means no answer could carry a role, so there is
   * nothing to check and the check is skipped rather than failed.
   */
  grounding?: ResumeObject;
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
 *
 * The placement check runs on the validated value, inside the repair budget this
 * node already has. A declared placement the candidate's attribution does not
 * support goes back rather than being persisted, because the tailored resume is
 * what `profile-ingestion` later folds into the career record — a bullet filed
 * under the wrong employer here becomes a fact about the candidate's life there,
 * and that record has no TTL.
 */
export function makeWriter(deps: PipelineDeps) {
  return async (
    input: WriterInput,
    onDelta?: (text: string) => void,
  ): Promise<WriterOutput> => {
    const model = deps.routing.writerModel;
    const grounding = input.grounding;
    const attributions = new Map<string, AnswerAttribution | undefined>(
      input.answers.map((a) => [a.requirement_id, a.attribution]),
    );

    return nodeSpan(deps, 'writer', model, async (span) => {
      let rejected = 0;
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
        grounding
          ? (tailored) => {
              const violations = placementViolations(
                /*
                 * Widened: the writer's schema omits `custom_sections` so the
                 * model cannot emit a section it did not ground, while every
                 * consumer takes the full résumé. A written résumé has none.
                 */
                asResumeObject(tailored.resume_object),
                tailored.answer_placements,
                attributions,
                grounding,
              );
              if (violations.length === 0) return null;
              rejected += violations.length;
              return describeViolations(violations);
            }
          : undefined,
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
        'cvgs.answers': input.answers.length,
        'cvgs.still_missing': value.still_missing.length,
        // Counts only — never an employer, a requirement, or a bullet.
        'cvgs.placements': value.answer_placements.length,
        'cvgs.placements_rejected': rejected,
      });
      return { result: value, usage: { node: 'writer', ...usage } };
    });
  };
}
