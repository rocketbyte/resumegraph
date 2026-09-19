import {
  CoverLetterSchema,
  GUIDE,
  type CoverLetter,
  type JobSpec,
  type LetterNotes,
  type LlmMessage,
} from '@cvgs/core';
import { callWithRepair } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import { renderAttribution, type WriterAnswer } from './prompts.js';
import type { NodeUsage, PipelineDeps } from './state.js';

/** Usage for the cover-letter call (same shape as a node, without the node tag). */
export type CoverLetterUsage = Omit<NodeUsage, 'node'>;

export const COVER_LETTER_SYSTEM = `You write a concise, honest cover letter for a target role.\n\nUse ONLY what the candidate's resume states and what they confirmed in their answers. NEVER invent an employer, title, date, metric, or claim. Anything the posting wants that you cannot ground goes in still_missing — never in the letter.\n\nEach answer states the role the candidate says the experience happened at. NEVER attribute an answer's experience to an employer they did not name: if an answer is marked as not tied to one role, you may describe it, but not as something they did at any particular employer. Write in the candidate's voice, connect their real experience to the role's needs using the posting's keywords where honestly applicable, and keep it to a few tight paragraphs. Output a STRUCTURED cover letter object (recipient?, greeting, paragraphs, closing, signature, still_missing) — not a text blob.\n\nThe candidate may add NOTES. A note is DIRECTION, never evidence: use it to choose who the letter is addressed to and which of the grounded experience to lead with. NEVER state a claim because a note asks for it — if a note asks to emphasize something the resume and answers do not support, leave it out of the letter and list it in still_missing.\n\n${GUIDE}`;

export interface CoverLetterInput {
  resume_text: string;
  job_spec: JobSpec;
  answers: WriterAnswer[];
  /** The candidate's direction — see the system prompt on why it is not evidence. */
  notes?: LetterNotes;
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
/** The notes as their own block, or nothing when the candidate gave none. */
function notesBlock(notes: LetterNotes | undefined): string {
  const lines = [
    notes?.recipient && `Address it to: ${notes.recipient}`,
    notes?.emphasis && `Lead with: ${notes.emphasis}`,
  ].filter(Boolean);
  return lines.length > 0
    ? `\n\nCANDIDATE NOTES (direction only, not evidence):\n${lines.join('\n')}`
    : '';
}

export function coverLetterMessages(
  jobSpec: JobSpec,
  answers: WriterAnswer[],
  resumeText: string,
  notes?: LetterNotes,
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
        `CANDIDATE ANSWERS:\n${answerBlock}` +
        notesBlock(notes),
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
        coverLetterMessages(
          input.job_spec,
          input.answers,
          input.resume_text,
          input.notes,
        ),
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
