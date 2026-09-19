import { z } from 'zod';

/**
 * A cover letter as a STRUCTURED object (not a text blob), grounded only in the
 * source run's resume + confirmed answers. Anything that cannot be honestly
 * grounded goes in `still_missing`, never into the body. Owned by the
 * `cover-letter` capability (#18).
 */
export const CoverLetterSchema = z.object({
  recipient: z
    .string()
    .optional()
    .describe(
      'Addressee if known from the posting (e.g. "Hiring Team"); omit otherwise.',
    ),
  greeting: z.string().describe('Salutation line, e.g. "Dear Hiring Team,".'),
  paragraphs: z
    .array(z.string().min(1))
    .min(1)
    .describe(
      'Body paragraphs, grounded only in the resume and confirmed answers.',
    ),
  closing: z.string().describe('Closing line, e.g. "Sincerely,".'),
  signature: z.string().describe("The candidate's name."),
  still_missing: z
    .array(z.string())
    .describe(
      'Claims the posting wanted that could not be honestly grounded — excluded from the body.',
    ),
});
export type CoverLetter = z.infer<typeof CoverLetterSchema>;

/** Full view of a stored cover letter (owner-scoped read). */
export const CoverLetterViewSchema = z.object({
  id: z.string(),
  run_id: z.string(),
  created_at: z.string(),
  target_role: z.string().optional(),
  letter: CoverLetterSchema,
});
export type CoverLetterView = z.infer<typeof CoverLetterViewSchema>;

/**
 * List item — summary only. Carries NO letter body (or resume/answers), so
 * listing a user's cover letters never widens PII exposure.
 */
export const CoverLetterSummarySchema = z.object({
  id: z.string(),
  run_id: z.string(),
  created_at: z.string(),
  target_role: z.string().optional(),
  /** When its owner archived it (ISO-8601); absent while it is listed. */
  archived_at: z.string().optional(),
});
export type CoverLetterSummary = z.infer<typeof CoverLetterSummarySchema>;
