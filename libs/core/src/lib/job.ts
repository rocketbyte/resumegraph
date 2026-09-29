import { z } from 'zod';

/**
 * kebab-case identifier, e.g. `terraform-iac`.
 *
 * The regex converts to a JSON-Schema `pattern`, which the provider does NOT
 * enforce during generation — so the rule is ALSO stated in `.describe()` below.
 * An unstated constraint is a repair retry, and a repair retry is a full-price
 * call. See `llm-cost-optimization`.
 */
const kebabId = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case');

/**
 * A single screenable requirement extracted from a job posting. `job_analyst`
 * splits compound requirements into one `Requirement` each.
 */
export const RequirementSchema = z.object({
  id: kebabId.describe(
    'Short kebab-case id: lowercase letters, digits and single hyphens only, ' +
      "e.g. 'terraform-iac'. No spaces, underscores or capitals.",
  ),
  text: z
    .string()
    .min(1)
    .describe('The requirement as the recruiter screens for it.'),
  priority: z
    .enum(['must_have', 'nice_to_have'])
    .describe(
      "Use 'must_have' only when the resume gets rejected if this is absent.",
    ),
  keywords: z
    .array(z.string().min(1))
    .min(1)
    .describe(
      'Exact strings an ATS greps for, as they appear in the posting. At least one.',
    ),
});
export type Requirement = z.infer<typeof RequirementSchema>;

/**
 * What the role IS, beyond its checklist: the profession, and how a recruiter
 * in that profession judges results.
 *
 * Produced by `job_analyst` in the same call as the requirements, and read by
 * `gap_analyst` (to ask what a recruiter in the field would ask) and the writer
 * (to state results in the field's own measures). It describes the posting,
 * never the candidate.
 *
 * Defaulted empty, so a job spec stored before it existed parses unchanged —
 * and empty is a valid answer that degrades to generic questions, not an error.
 * The cap of five is stated in the description rather than as `.max()`: the
 * provider does not enforce `maxItems`, and a rejected sixth item is a repair.
 */
export const RoleProfileSchema = z.object({
  field: z
    .string()
    .default('')
    .describe(
      "The profession and specialty in a few words, e.g. 'Accounting — financial reporting', " +
        "'Backend engineering — payments', 'B2B sales — mid-market SaaS'.",
    ),
  success_measures: z
    .array(z.string().min(1))
    .default([])
    .describe(
      'At most 5 short noun phrases: how a recruiter in this field judges results in this role, ' +
        "e.g. 'month-end close time', 'audit findings', 'quota attainment', 'p99 latency'.",
    ),
});
export type RoleProfile = z.infer<typeof RoleProfileSchema>;

/** The structured job specification produced by `job_analyst`. */
export const JobSpecSchema = z.object({
  title: z
    .string()
    .min(1)
    .describe(
      'The job title as posted. If the posting names none, the role it ' +
        'describes in a few words. Never a placeholder such as "Unknown".',
    ),
  company: z
    .string()
    .default('')
    .describe('The hiring company, or empty if the posting does not name one.'),
  seniority: z
    .string()
    .default('')
    .describe("Seniority as posted, e.g. 'senior', or empty if unstated."),
  requirements: z
    .array(RequirementSchema)
    .describe(
      'One entry per individually screenable requirement. Split compound ' +
        'requirements into separate entries.',
    ),
  role_profile: RoleProfileSchema.default({
    field: '',
    success_measures: [],
  }).describe(
    'The profession behind the posting and how results are judged in it.',
  ),
});
export type JobSpec = z.infer<typeof JobSpecSchema>;

const PLACEHOLDER_TITLE =
  /^[<[(]?\s*(unknown|n\/?a|none|null|untitled|not specified)\s*[>\])]?$/i;

/**
 * The posted title fit to name a document, or undefined. `title` is required,
 * so a posting without one has come back as "<UNKNOWN>" — a stored placeholder
 * that would otherwise become the document's name in every list.
 */
export function postedTitle(title: string | undefined): string | undefined {
  const t = title?.trim();
  return t && !PLACEHOLDER_TITLE.test(t) ? t : undefined;
}
