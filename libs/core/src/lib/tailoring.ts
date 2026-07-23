import { z } from 'zod';
import { ResumeObjectSchema } from './resume.js';

/**
 * The `writer`'s output. Content that cannot be honestly grounded in the source
 * resume or the candidate's answers goes to `still_missing` — never fabricated
 * into `resume_object`.
 */
export const TailoredResumeSchema = z.object({
  resume_object: ResumeObjectSchema,
  /** what changed and which requirement each change targets */
  changes: z.array(z.string()).default([]),
  /** requirements that could not be honestly grounded */
  still_missing: z.array(z.string()).default([]),
});
export type TailoredResume = z.infer<typeof TailoredResumeSchema>;
