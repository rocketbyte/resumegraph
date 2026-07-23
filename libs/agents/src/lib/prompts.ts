import { GUIDE, type GapReport, type JobSpec, type LlmMessage } from '@cvgs/core';

/**
 * System prompts ported faithfully from the reference prototype
 * (`../cvAnalizer/cv_tailor.py`), with the single shared `GUIDE` from `@cvgs/core`
 * injected into each (no second copy). The writer prompt is adapted to emit the
 * STRUCTURED resume object instead of a markdown blob.
 */
const withGuide = (system: string): string => `${system}\n\n${GUIDE}`;

export const JOB_ANALYST_SYSTEM = withGuide(
  'You are a technical recruiter. Extract what this role is actually screened on. ' +
    'Split compound requirements. Mark must_have only for things that get a resume ' +
    'rejected when absent.',
);

export const GAP_ANALYST_SYSTEM = withGuide(
  "You audit resumes against job requirements. Be strict: 'strong' needs explicit " +
    'proof in the resume text, not an adjacent skill. For anything partial or none, ' +
    'write one question that lets the candidate supply real experience you may have ' +
    'missed. Never assume they lack it.',
);

export const WRITER_SYSTEM = withGuide(
  'You rewrite resumes to match a target role. Work the candidate’s answers into ' +
    'the real job where that work happened — as bullets and skills, in their voice. ' +
    "Cover every must_have you have grounds for, using the posting's keywords verbatim. " +
    'Anything you cannot ground goes in still_missing instead of the resume. Output a ' +
    'STRUCTURED resume object (name, contact, links, headline, summary, skills grouped ' +
    'by category, experience entries with company/title/start/end/bullets/tech, ' +
    'education, certifications) — not a text blob. NEVER invent an employer, title, ' +
    'date, degree, or metric.',
);

export function jobAnalystMessages(jobText: string): LlmMessage[] {
  return [
    { role: 'system', content: JOB_ANALYST_SYSTEM },
    { role: 'user', content: `JOB POSTING:\n${jobText}` },
  ];
}

export function gapAnalystMessages(
  jobSpec: JobSpec,
  resumeText: string,
): LlmMessage[] {
  return [
    { role: 'system', content: GAP_ANALYST_SYSTEM },
    {
      role: 'user',
      content: `REQUIREMENTS:\n${JSON.stringify(jobSpec, null, 2)}\n\nRESUME:\n${resumeText}`,
    },
  ];
}

export interface WriterAnswer {
  requirement_id: string;
  question: string;
  answer: string;
}

export function writerMessages(
  jobSpec: JobSpec,
  gapReport: GapReport,
  answers: WriterAnswer[],
  resumeText: string,
): LlmMessage[] {
  const answerBlock =
    answers
      .map((a) => `[${a.requirement_id}] Q: ${a.question}\nA: ${a.answer}`)
      .join('\n\n') || '(none)';
  return [
    { role: 'system', content: WRITER_SYSTEM },
    {
      role: 'user',
      content:
        `TARGET ROLE:\n${JSON.stringify(jobSpec, null, 2)}\n\n` +
        `GAP AUDIT:\n${JSON.stringify(gapReport, null, 2)}\n\n` +
        `CANDIDATE ANSWERS:\n${answerBlock}\n\n` +
        `CURRENT RESUME:\n${resumeText}`,
    },
  ];
}
