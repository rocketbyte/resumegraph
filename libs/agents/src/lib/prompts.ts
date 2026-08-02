import {
  GUIDE,
  type GapReport,
  type JobSpec,
  type LlmMessage,
} from '@cvgs/core';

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

/**
 * The resume goes FIRST, in its own message, with the cache breakpoint after it.
 *
 * Prompt caching is a prefix match, and the dominant usage pattern for this
 * product is one candidate tailoring ONE resume to MANY postings. Rendering the
 * resume before the posting-specific requirements makes
 * `tools + system + resume` a prefix that is byte-identical across every run for
 * that candidate, so the second and later runs read it at ~0.1x instead of
 * paying full price again. The prototype's order (requirements first) put the
 * volatile part in front and made the resume permanently uncacheable.
 */
export function gapAnalystMessages(
  jobSpec: JobSpec,
  resumeText: string,
): LlmMessage[] {
  return [
    { role: 'system', content: GAP_ANALYST_SYSTEM },
    {
      role: 'user',
      content: `RESUME:\n${resumeText}`,
      cacheBreakpoint: true,
    },
    { role: 'user', content: `REQUIREMENTS:\n${JSON.stringify(jobSpec)}` },
  ];
}

/**
 * The slice of the gap report the `writer` actually needs. `resume_proof` is
 * verbatim text from the resume the writer already receives in full, and
 * `question` is restated for every answered gap in the answers block — sending
 * either again is paying twice for the same tokens on the most expensive call in
 * the run. The `GapReport` returned by `analyze` is untouched; this projection is
 * prompt assembly only. See `llm-cost-optimization`.
 */
function projectGapReport(gapReport: GapReport) {
  return {
    match_score: gapReport.match_score,
    matches: gapReport.matches.map((m) => ({
      requirement_id: m.requirement_id,
      evidence: m.evidence,
    })),
  };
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
  // Same stable-prefix-first ordering as `gapAnalystMessages`: the resume is
  // the part one candidate reuses across postings, so it leads and carries the
  // cache breakpoint; everything posting- and answer-specific follows it.
  return [
    { role: 'system', content: WRITER_SYSTEM },
    {
      role: 'user',
      content: `CURRENT RESUME:\n${resumeText}`,
      cacheBreakpoint: true,
    },
    {
      role: 'user',
      content:
        `TARGET ROLE:\n${JSON.stringify(jobSpec)}\n\n` +
        `GAP AUDIT:\n${JSON.stringify(projectGapReport(gapReport))}\n\n` +
        `CANDIDATE ANSWERS:\n${answerBlock}`,
    },
  ];
}
