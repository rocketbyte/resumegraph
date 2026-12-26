import { z } from 'zod';
import { ExperienceSchema } from '@resumekit/schema';

/** What `gap_analyst` says about one requirement. */
const MATCH = {
  requirement_id: z
    .string()
    .min(1)
    .describe('The `id` of the requirement this match scores.'),
  evidence: z
    .enum(['strong', 'partial', 'none'])
    .describe(
      "'strong': the resume shows they have done this, in whatever words; work out " +
        'years from the dates of the roles, and count a named product as its kind ' +
        "of tool. 'partial': it shows part of it, or not the level or scale asked " +
        "for. 'none': nothing says they did it, only work next to it at most.",
    ),
  question: z
    .string()
    .default('')
    .describe(
      'REQUIRED when evidence is partial or none: the question for the ' +
        'candidate. MUST be empty when evidence is strong.',
    ),
};

/**
 * One question per weak requirement and none when the evidence is `strong`.
 *
 * A CROSS-FIELD rule, which JSON Schema cannot express — `z.toJSONSchema` drops
 * it silently, so the model would never see it. It is therefore also stated in
 * `question`'s description, which does survive the conversion. The refinement
 * stays as the server-side invariant; the description is how the model is told.
 * See `llm-cost-optimization`.
 */
const asksWhereWeak = (m: { evidence: string; question: string }): boolean =>
  m.evidence === 'strong'
    ? m.question.trim().length === 0
    : m.question.trim().length > 0;
const ASKS_WHERE_WEAK = {
  error:
    'question must be non-empty when evidence is partial/none and empty when strong',
  path: ['question'],
};

/** How the resume scores against one requirement, as a run stores it. */
export const MatchSchema = z
  .object({
    ...MATCH,
    /** Quoted resume text. No longer asked for (#180); on runs stored before. */
    resume_proof: z.string().optional(),
  })
  .refine(asksWhereWeak, ASKS_WHERE_WEAK);
export type Match = z.infer<typeof MatchSchema>;

/**
 * One role the audited resume holds, as the resume states it — the same four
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

const matchScore = z
  .int()
  .min(0)
  .max(100)
  .describe('How well the resume matches the posting BEFORE tailoring, 0-100.');

/** The gap audit produced by `gap_analyst` (score is BEFORE tailoring). */
export const GapReportSchema = z.object({
  match_score: matchScore,
  /** No longer asked for (#180); on runs stored before. */
  verdict: z.string().optional(),
  matches: z.array(MatchSchema),
  /*
   * The places an interview answer can be attributed to, for a run that has no
   * career record behind it (#140). An uploaded resume is a blob until the
   * writer structures it, and the interview comes before the writer — so the
   * analyst, which reads the resume anyway, names its roles while it does.
   * Empty when the record supplies them, and on every report stored before.
   */
  roles: z.array(SourceRoleSchema).default([]),
});
export type GapReport = z.infer<typeof GapReportSchema>;

/**
 * What `gap_analyst` is asked for when the candidate's career record already
 * names the roles.
 */
export const GapAnalysisSchema = z.object({
  match_score: matchScore,
  matches: z
    .array(z.object(MATCH).refine(asksWhereWeak, ASKS_WHERE_WEAK))
    .describe('Exactly one entry per requirement in the job spec.'),
});

/** The same, and the roles read from the resume, when there is no record. */
export const GapAnalysisWithRolesSchema = GapAnalysisSchema.extend({
  roles: z
    .array(SourceRoleSchema)
    .default([])
    .describe(
      "Every role in the resume's work experience, most recent first: employer, " +
        'title and dates exactly as the resume states them. Empty if it lists none.',
    ),
});
