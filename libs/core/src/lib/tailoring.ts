import { z } from 'zod';
import { ResumeObjectSchema } from './resume.js';

/**
 * The `writer`'s output. Content that cannot be honestly grounded in the source
 * resume or the candidate's answers goes to `still_missing` — never fabricated
 * into `resume_object`.
 */
export const TailoredResumeSchema = z.object({
  resume_object: ResumeObjectSchema,
  changes: z
    .array(z.string())
    .default([])
    .describe(
      'What changed and which requirement id each change targets, one entry per change.',
    ),
  still_missing: z
    .array(z.string())
    .default([])
    .describe(
      'Requirements that could NOT be honestly covered from the resume or the ' +
        "candidate's answers. Put them here rather than writing them into the resume.",
    ),
});
export type TailoredResume = z.infer<typeof TailoredResumeSchema>;
