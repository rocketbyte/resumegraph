import {
  CoverLetterSchema,
  GUIDE,
  type CoverLetter,
  type JobSpec,
  type LlmMessage,
} from '@cvgs/core';
import { callWithRepair } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import { renderAttribution, type WriterAnswer } from './prompts.js';
import type { NodeUsage, PipelineDeps } from './state.js';

/** Usage for the cover-letter call (same shape as a node, without the node tag). */
export type CoverLetterUsage = Omit<NodeUsage, 'node'>;

export const COVER_LETTER_SYSTEM = `You write a concise, honest cover letter for a target role.\n\nUse ONLY what the candidate's resume states and what they confirmed in their answers. NEVER invent an employer, title, date, metric, or claim. Anything the posting wants that you cannot ground goes in still_missing — never in the letter.\n\nEach answer states the role the candidate says the experience happened at. NEVER attribute an answer's experience to an employer they did not name: if an answer is marked as not tied to one role, you may describe it, but not as something they did at any particular employer. Write in the candidate's voice, connect their real experience to the role's needs using the posting's keywords where honestly applicable, and keep it to a few tight paragraphs. Output a STRUCTURED cover letter object (recipient?, greeting, paragraphs, closing, signature, still_missing) — not a text blob.\n\n${GUIDE}`;

export interface CoverLetterInput {
  resume_text: string;
  job_spec: JobSpec;
  answers: WriterAnswer[];
}

export interface CoverLetterOutput {
  letter: CoverLetter;
  usage: CoverLetterUsage;
}

/**
 * Assemble the cover-letter messages. Same stable-prefix-first ordering as the
 * writer: the resume leads and carries the cache breakpoint (one candidate reuses
 * it across postings), and everything posting/answer-specific follows it.
 */
export function coverLetterMessages(
  jobSpec: JobSpec,
  answers: WriterAnswer[],
  resumeText: string,
): LlmMessage[] {
  const answerBlock =
    answers
      .map(
        (a) =>
          `[${a.requirement_id}] Q: ${a.question}\nA: ${a.answer}\n${renderAttribution(a)}`,
      )
      .join('\n\n') || '(none)';
  return [
    { role: 'system', content: COVER_LETTER_SYSTEM },
    {
      role: 'user',
      content: `CURRENT RESUME:\n${resumeText}`,
      cacheBreakpoint: true,
    },
    {
      role: 'user',
      content:
        `TARGET ROLE:\n${JSON.stringify(jobSpec)}\n\n` +
        `CANDIDATE ANSWERS:\n${answerBlock}`,
    },
  ];
}

/**
 * `cover_letter_writer`: a single grounded LLM call producing the structured
 * `CoverLetter`. Streams incremental text when `onDelta` is supplied.
 */
export function makeCoverLetterWriter(deps: PipelineDeps) {
  return async (
    input: CoverLetterInput,
    onDelta?: (text: string) => void,
  ): Promise<CoverLetterOutput> => {
    const model = deps.routing.writerModel;
    return nodeSpan(deps, 'cover_letter_writer', model, async (span) => {
      const { value, usage, attempts } = await callWithRepair(
        deps.llm,
        CoverLetterSchema,
        coverLetterMessages(input.job_spec, input.answers, input.resume_text),
        { model, stream: Boolean(onDelta), onDelta },
        deps.repairAttempts,
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
        'cvgs.paragraphs': value.paragraphs.length,
        'cvgs.still_missing': value.still_missing.length,
      });
      return { letter: value, usage };
    });
  };
}
