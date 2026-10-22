import { z } from 'zod';
import { CANDIDATE_ONLY_FIELDS, ResumeObjectSchema } from '@resumekit/schema';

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
  /**
   * Which bullet, so the sentence can be carried into the career record without
   * writing it a second time.
   *
   * Optional on read: runs recorded before this existed have no index and simply
   * yield nothing to harvest. It stays on the side-channel rather than becoming
   * a field of the bullet, because `bullets` is `string[]` and turning it into
   * objects would move every template, the paginator, the editor and the
   * serializer to record something none of them render.
   */
  bullet_index: z
    .int()
    .min(0)
    .optional()
    .describe(
      'Zero-based index into THIS entry’s bullets array — the bullet you wrote ' +
        'from these answers. Give one placement per such bullet.',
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
  /*
   * The resume the writer produces, WITHOUT the candidate-only fields.
   *
   * Omitted rather than merely undocumented: custom sections, achievements,
   * courses, passions and languages exist so a candidate can state history the
   * bounded interview never asked about, and a field the model cannot express
   * is a field the model cannot invent. This also keeps the JSON Schema sent to
   * the provider byte-identical to before those fields existed, so they cost no
   * tokens.
   *
   * Derived from `CANDIDATE_ONLY_FIELDS` rather than spelled out, so a field
   * added to that list is omitted here without anyone remembering to.
   *
   * Everything downstream reads the resume as a full `ResumeObject`, where each
   * of them defaults to empty — so a writer resume simply has none.
   */
  resume_object: ResumeObjectSchema.omit(
    Object.fromEntries(CANDIDATE_ONLY_FIELDS.map((f) => [f, true])) as {
      [K in (typeof CANDIDATE_ONLY_FIELDS)[number]]: true;
    },
  ),
  changes: z
    .array(z.string())
    .default([])
    .describe(
      'Shown to the candidate as their key improvements. At most 8 entries, ' +
        'each one short plain sentence to the candidate about what changed and ' +
        'why it helps for this job. Never mention requirement ids, field names, ' +
        'budgets or these instructions.',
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
        "candidate's answers. Put them here rather than writing them into the resume. " +
        "Each is shown to the candidate: name the requirement in the posting's " +
        'own words, in a few words, with no explanation.',
    ),
});
export type TailoredResume = z.infer<typeof TailoredResumeSchema>;

/**
 * A document the candidate is starting FROM SCRATCH.
 *
 * Everything the writer produces is either empty or absent: no experience, no
 * skills, no summary, and none of the three derived lists, because nothing has
 * been written and nothing has been judged. It is a valid `TailoredResume`
 * rather than a special shape, so every surface that already renders, edits,
 * paginates and exports one takes it unchanged — the editor is the same editor,
 * and the export is the same export.
 *
 * The NAME is the one field that cannot be blank: `ResumeObjectSchema` requires
 * it, correctly, since a resume addressed to nobody is not a document. It comes
 * from what the product already knows about the candidate — their career record
 * or their account — so starting from scratch does not begin by asking them to
 * retype their own name.
 *
 * There is no `job_text`, no `job_spec` and no `gap_report` behind a document
 * built this way, so there is no match score to show and no requirement audit
 * to run. Those are derived against a posting, and this one has none.
 */
/**
 * A document TRANSCRIBED from a resume the candidate already had.
 *
 * The three report fields are empty and that is the point. `changes` is the
 * writer's account of what it rewrote and `still_missing` is what it refused to
 * claim; an import runs no writer, so a populated one here would be the product
 * taking credit for transcription. `answer_placements` needs an interview,
 * which there also was not.
 *
 * Stated once, beside the blank shape, so a route cannot assemble a slightly
 * different one.
 */
export function importedTailoredResume(
  resume: TailoredResume['resume_object'],
): TailoredResume {
  return TailoredResumeSchema.parse({ resume_object: resume });
}

export function blankTailoredResume(name: string): TailoredResume {
  return TailoredResumeSchema.parse({
    resume_object: {
      name,
      contact: {},
      links: [],
      summary: '',
      skills: [],
      experience: [],
      education: [],
      certifications: [],
    },
  });
}
