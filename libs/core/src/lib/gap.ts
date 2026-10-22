import { z } from 'zod';
import { ExperienceSchema } from '@resumekit/schema';

/**
 * How the resume scores against one requirement. `gap_analyst` drafts exactly
 * one `question` per weak requirement and none when the evidence is `strong`.
 *
 * The `.refine()` below is a CROSS-FIELD rule, which JSON Schema cannot express
 * — `z.toJSONSchema` drops it silently, so the model would never see it. It is
 * therefore also stated in `question`'s description, which does survive the
 * conversion. The refinement stays as the server-side invariant; the description
 * is how the model is told. See `llm-cost-optimization`.
 */
export const MatchSchema = z
  .object({
    requirement_id: z
      .string()
      .min(1)
      .describe('The `id` of the requirement this match scores.'),
    evidence: z
      .enum(['strong', 'partial', 'none'])
      .describe(
        "'strong' requires explicit proof in the resume text, not an adjacent " +
          "skill. Use 'partial' when the resume hints at it, 'none' when it is absent.",
      ),
    resume_proof: z
      .string()
      .default('')
      .describe('Verbatim supporting text copied from the resume, or empty.'),
    question: z
      .string()
      .default('')
      .describe(
        'REQUIRED when evidence is partial or none: ONE direct question asking ' +
          'the candidate what real experience they have here — probe for scale, ' +
          'tools and numbers. MUST be empty when evidence is strong. Never assume ' +
          'the candidate lacks the experience; only that the resume did not prove it.',
      ),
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

/**
 * One role the audited résumé holds, as the résumé states it — the same four
 * fields, and the same date format, the writer uses for an experience entry, so
 * a role named here keys (`roleKey`) to the entry the writer later writes.
 */
export const SourceRoleSchema = ExperienceSchema.pick({
  company: true,
  title: true,
  start: true,
  end: true,
});
export type SourceRole = z.infer<typeof SourceRoleSchema>;

/** The gap audit produced by `gap_analyst` (score is BEFORE tailoring). */
export const GapReportSchema = z.object({
  match_score: z
    .int()
    .min(0)
    .max(100)
    .describe(
      'How well the resume matches the posting BEFORE tailoring, 0-100.',
    ),
  verdict: z
    .string()
    .describe('One or two sentences summarising the resume against this role.'),
  matches: z
    .array(MatchSchema)
    .describe('Exactly one entry per requirement in the job spec.'),
  /*
   * The places an interview answer can be attributed to, for a run that has no
   * career record behind it (#140). An uploaded résumé is a blob until the
   * writer structures it, and the interview comes before the writer — so the
   * analyst, which reads the résumé anyway, names its roles while it does.
   * Defaulted empty: every report stored before this parses unchanged.
   */
  roles: z
    .array(SourceRoleSchema)
    .default([])
    .describe(
      "Every role in the resume's work experience, most recent first: employer, " +
        'title and dates exactly as the resume states them. Empty if it lists none.',
    ),
});
export type GapReport = z.infer<typeof GapReportSchema>;
