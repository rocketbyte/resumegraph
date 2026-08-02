import { z } from 'zod';
import { ResumeObjectSchema } from './resume.js';

/**
 * Which answers the writer drew on for one experience entry.
 *
 * A side-channel rather than a field on the bullet, for a boring but decisive
 * reason: `bullets` is `string[]`, and making it an array of objects would ripple
 * through every template, the paginator, the editor and the serializer to record
 * something none of them render. The entry index addresses the writer's OWN
 * output, so it needs no shared vocabulary and no bookkeeping across documents.
 *
 * `requirement_ids` is a closed set — the ids the writer was given in the gap
 * audit — so this field cannot carry prose, and a value that was not in the
 * input is rejected rather than believed. See `placement.ts` for what is checked
 * and, more importantly, for what this can and cannot guarantee.
 */
export const AnswerPlacementSchema = z.object({
  entry_index: z
    .int()
    .min(0)
    .describe(
      'Zero-based index into YOUR OWN experience array in resume_object.',
    ),
  requirement_ids: z
    .array(z.string().min(1))
    .default([])
    .describe(
      'The requirement ids whose answers you drew on for THIS entry. Use only ' +
        'ids from the gap audit. Every answer you use in an experience bullet ' +
        'MUST appear here.',
    ),
});
export type AnswerPlacement = z.infer<typeof AnswerPlacementSchema>;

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
  answer_placements: z
    .array(AnswerPlacementSchema)
    .default([])
    .describe(
      'For each experience entry you added answer-derived content to, which ' +
        'answers you used. Omit entries you drew no answer into.',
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
