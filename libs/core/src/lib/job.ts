import { z } from 'zod';

/** kebab-case identifier, e.g. `terraform-iac`. */
const kebabId = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be kebab-case');

/**
 * A single screenable requirement extracted from a job posting. `job_analyst`
 * splits compound requirements into one `Requirement` each.
 */
export const RequirementSchema = z.object({
  /** short kebab-case id, e.g. `terraform-iac` */
  id: kebabId,
  /** the requirement as a recruiter screens for it */
  text: z.string().min(1),
  priority: z.enum(['must_have', 'nice_to_have']),
  /** exact ATS strings a parser greps for; never empty */
  keywords: z.array(z.string().min(1)).min(1),
});
export type Requirement = z.infer<typeof RequirementSchema>;

/** The structured job specification produced by `job_analyst`. */
export const JobSpecSchema = z.object({
  title: z.string().min(1),
  company: z.string().default(''),
  seniority: z.string().default(''),
  requirements: z.array(RequirementSchema),
});
export type JobSpec = z.infer<typeof JobSpecSchema>;
