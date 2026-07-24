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

/** The structured job specification produced by `job_analyst`. */
export const JobSpecSchema = z.object({
  title: z.string().min(1).describe('The job title as posted.'),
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
});
export type JobSpec = z.infer<typeof JobSpecSchema>;
