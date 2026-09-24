import {
  CoverLetterSchema,
  KNOWLEDGE_BASE,
  buildGuide,
  describeUnsupported,
  unsourcedFiguresIn,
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

/*
 * The rules a letter can act on: keywords, impact and honest figures, and the
 * field's own voice. Layout, dates and bullet counts are about a résumé page.
 */
const LETTER_GUIDE = buildGuide(KNOWLEDGE_BASE, [
  'skills-keywords',
  'impact-quantification',
  'recruiter-attractiveness',
]);

export const COVER_LETTER_SYSTEM = `You write a concise, honest cover letter for a target role.\n\nUse ONLY what the candidate's resume states and what they confirmed in their answers. NEVER invent an employer, title, date, metric, or claim. Anything the posting wants that you cannot ground goes in still_missing — never in the letter.\n\nEach answer states the role the candidate says the experience happened at. NEVER attribute an answer's experience to an employer they did not name: if an answer is marked as not tied to one role, you may describe it, but not as something they did at any particular employer. Write in the candidate's voice, connect their real experience to the role's needs using the posting's keywords where honestly applicable, and keep it to a few tight paragraphs. Output a STRUCTURED cover letter object (recipient?, greeting, paragraphs, closing, signature, still_missing) — not a text blob.\n\nThe candidate may add NOTES. A note is DIRECTION, never evidence: use it to choose who the letter is addressed to and which of the grounded experience to lead with. NEVER state a claim because a note asks for it — if a note asks to emphasize something the resume and answers do not support, leave it out of the letter and list it in still_missing.\n\nWrite as a recruiter in the role's field (role_profile in TARGET ROLE) would want to read it: plain, human sentences, results in the field's own measures, no jargon. Use only figures the resume or the answers state, exactly; do not state years of experience unless the resume states them.\n\n${LETTER_GUIDE}`;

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
    const figureSources = [
      input.resume_text,
      ...input.answers.map((a) => a.answer),
      ...input.job_spec.requirements.flatMap((r) => r.keywords),
    ];
    return nodeSpan(deps, 'cover_letter_writer', model, async (span) => {
      let unsourced = 0;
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
        /* The same honesty rule as the résumé: no figure the candidate did not state. */
        (letter) => {
          const figures = unsourcedFiguresIn(
            letter.paragraphs.map((p, i) => [`paragraphs[${i}]`, p] as const),
            figureSources,
          );
          unsourced += figures.length;
          return describeUnsupported({ figures }, 'letter');
        },
      );
      span.setAttributes({
        ...usageAttributes(usage, attempts),
        'cvgs.unsourced_figures': unsourced,
        'cvgs.paragraphs': value.paragraphs.length,
        'cvgs.still_missing': value.still_missing.length,
      });
      return { letter: value, usage };
    });
  };
}
