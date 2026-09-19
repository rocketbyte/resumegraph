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
  /** The tailored résumé it was written from; absent for one written from a posting. */
  run_id: z.string().optional(),
  created_at: z.string(),
  target_role: z.string().optional(),
  letter: CoverLetterSchema,
});
export type CoverLetterView = z.infer<typeof CoverLetterViewSchema>;

/**
 * A letter's date line, as printed: "September 19, 2026".
 *
 * One rule for the page on screen and the exported file. English, because the
 * letter is written in English, and in UTC, because a render must not depend
 * on where it runs.
 */
export function letterDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * List item — summary only. Carries NO letter body (or resume/answers), so
 * listing a user's cover letters never widens PII exposure.
 */
export const CoverLetterSummarySchema = z.object({
  id: z.string(),
  run_id: z.string().optional(),
  created_at: z.string(),
  target_role: z.string().optional(),
  /** When its owner archived it (ISO-8601); absent while it is listed. */
  archived_at: z.string().optional(),
});
export type CoverLetterSummary = z.infer<typeof CoverLetterSummarySchema>;

/**
 * The candidate's direction for a letter: who it is for, and what to lead
 * with. DIRECTION, never evidence — the writer may choose the addressee and the
 * emphasis from these, and may not take a claim from them.
 */
export const LetterNotesSchema = z
  .object({
    recipient: z.string().trim().max(120).optional(),
    emphasis: z.string().trim().max(600).optional(),
  })
  .strict();
export type LetterNotes = z.infer<typeof LetterNotesSchema>;

/** `POST /runs/:id/cover-letter` — optional, so an empty body still writes one. */
export const GenerateLetterRequestSchema = z
  .object({ notes: LetterNotesSchema.optional() })
  .strict();

/** A very long posting is ~8k characters; this bounds what reaches the model. */
export const MAX_POSTING_CHARS = 20_000;

/** `POST /cover-letters` — a letter for a pasted posting. */
export const LetterFromPostingRequestSchema = z
  .object({
    job_text: z.string().trim().min(1).max(MAX_POSTING_CHARS),
    notes: LetterNotesSchema.optional(),
  })
  .strict();
export type LetterFromPostingRequest = z.infer<
  typeof LetterFromPostingRequestSchema
>;
