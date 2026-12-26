import {
  CoverLetterSchema,
  unsourcedFiguresIn,
  type CoverLetter,
  type JobSpec,
  type LetterNotes,
  type LlmMessage,
} from '@resumegraph/core';
import { callWithRepair, type DraftEvent } from './structured.js';
import { nodeSpan, usageAttributes } from './node-span.js';
import { aiStep, CORRECTIONS, stepMessages, type AiSteps } from './ai-steps.js';
import { renderAnswers, renderJobSpec, type WriterAnswer } from './prompts.js';
import type { PipelineDeps } from './state.js';
import type { StepUsage } from './step-usage.js';

export interface CoverLetterInput {
  resume_text: string;
  job_spec: JobSpec;
  answers: WriterAnswer[];
  /** The candidate's direction — see the system prompt on why it is not evidence. */
  notes?: LetterNotes;
}

export interface CoverLetterOutput {
  letter: CoverLetter;
  usage: StepUsage;
}

/** The candidate's direction, a line each. Empty when they gave none. */
function renderNotes(notes: LetterNotes | undefined): string {
  return [
    notes?.recipient && `Address it to: ${notes.recipient}`,
    notes?.emphasis && `Lead with: ${notes.emphasis}`,
  ]
    .filter(Boolean)
    .join('\n');
}

export function coverLetterMessages(
  jobSpec: JobSpec,
  answers: WriterAnswer[],
  resumeText: string,
  notes?: LetterNotes,
  steps?: AiSteps,
): LlmMessage[] {
  return stepMessages(aiStep('cover_letter_writer', steps), {
    resume: resumeText,
    role: renderJobSpec(jobSpec),
    answers: renderAnswers(answers),
    notes: renderNotes(notes),
  });
}

/**
 * `cover_letter_writer`: a single grounded LLM call producing the structured
 * `CoverLetter`. Streams incremental text when `onDraft` is supplied.
 */
export function makeCoverLetterWriter(deps: PipelineDeps) {
  return async (
    input: CoverLetterInput,
    onDraft?: (event: DraftEvent) => void,
  ): Promise<CoverLetterOutput> => {
    const step = aiStep('cover_letter_writer', deps.steps);
    const figureSources = [
      input.resume_text,
      ...input.answers.map((a) => a.answer),
      ...input.job_spec.requirements.flatMap((r) => r.keywords),
    ];
    return nodeSpan(deps, 'cover_letter_writer', step.model, async (span) => {
      let unsourced = 0;
      const { value, usage } = await callWithRepair(
        deps.llm,
        CoverLetterSchema,
        coverLetterMessages(
          input.job_spec,
          input.answers,
          input.resume_text,
          input.notes,
          deps.steps,
        ),
        step,
        {
          maxRepairs: deps.repairAttempts,
          onDraft,
          verify:
            /* The same honesty rule as the resume: no figure the candidate did not state. */
            (letter) => {
              const figures = unsourcedFiguresIn(
                letter.paragraphs.map(
                  (p, i) => [`paragraphs[${i}]`, p] as const,
                ),
                figureSources,
              );
              unsourced += figures.length;
              return CORRECTIONS.unsupported({ figures }, 'letter');
            },
        },
      );
      span.setAttributes({
        ...usageAttributes(usage),
        'cvgs.unsourced_figures': unsourced,
        'cvgs.paragraphs': value.paragraphs.length,
        'cvgs.still_missing': value.still_missing.length,
      });
      return { letter: value, usage };
    });
  };
}
