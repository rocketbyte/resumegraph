import { z } from 'zod';

/**
 * How the resume scores against one requirement. `gap_analyst` drafts exactly
 * one `question` per weak requirement and none when the evidence is `strong`.
 */
export const MatchSchema = z
  .object({
    requirement_id: z.string().min(1),
    evidence: z.enum(['strong', 'partial', 'none']),
    /** verbatim supporting resume text, or empty */
    resume_proof: z.string().default(''),
    /** one question to close the gap; empty iff evidence is `strong` */
    question: z.string().default(''),
  })
  .refine(
    (m) =>
      m.evidence === 'strong'
        ? m.question.trim().length === 0
        : m.question.trim().length > 0,
    {
      error:
        'question must be non-empty when evidence is partial/none and empty when strong',
      path: ['question'],
    },
  );
export type Match = z.infer<typeof MatchSchema>;

/** The gap audit produced by `gap_analyst` (score is BEFORE tailoring). */
export const GapReportSchema = z.object({
  match_score: z.int().min(0).max(100),
  verdict: z.string(),
  matches: z.array(MatchSchema),
});
export type GapReport = z.infer<typeof GapReportSchema>;
