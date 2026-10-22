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
  /**
   * The date the letter is printed with, when the candidate has set one.
   * Absent means the day it was written — see {@link letterPrintedDate}.
   */
  date: z.string().optional(),
  /** The tailored resume it was written from; absent for one written from a posting. */
  run_id: z.string().optional(),
  created_at: z.string(),
  target_role: z.string().optional(),
  letter: CoverLetterSchema,
});
export type CoverLetterView = z.infer<typeof CoverLetterViewSchema>;

/**
 * An edit to a stored letter: its text, and the date it is printed with.
 *
 * Editing is typing, so it is unmetered and costs nothing — the candidate may
 * revise a letter as often as they like before sending it.
 */
export const CoverLetterEditSchema = z.object({
  letter: CoverLetterSchema,
  date: z.string().optional(),
});
export type CoverLetterEdit = z.infer<typeof CoverLetterEditSchema>;

/** The date a letter is printed with: the one set, else the day it was written. */
export function letterPrintedDate(view: {
  date?: string;
  created_at: string;
}): string {
  return view.date ?? view.created_at;
}

/**
 * The letter's body as ONE editable block: greeting, paragraphs and sign-off,
 * separated by blank lines.
 *
 * One text area rather than a field per paragraph, because a letter is written
 * as prose — and a candidate rewriting theirs merges two paragraphs and splits
 * another, which a fixed set of fields cannot express.
 */
export function letterBodyText(letter: CoverLetter): string {
  return [letter.greeting, ...letter.paragraphs, letter.closing].join('\n\n');
}

/**
 * The edited block back into a letter: the first block is the greeting and the
 * last is the sign-off, which is how the letter reads on the page.
 *
 * `base` supplies what the block cannot say — the recipient, and whichever of
 * the greeting, body or sign-off the candidate has emptied. A letter with no
 * paragraphs is not a letter, so an empty body keeps the one it had rather
 * than being stored as nothing.
 */
export function letterFromBodyText(
  text: string,
  base: CoverLetter,
): CoverLetter {
  const blocks = text
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);
  if (blocks.length === 0) return base;

  const [greeting, ...rest] = blocks;
  const closing = rest.length > 1 ? (rest.pop() as string) : base.closing;
  return {
    ...base,
    greeting: greeting as string,
    paragraphs: rest.length > 0 ? rest : base.paragraphs,
    closing,
  };
}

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
