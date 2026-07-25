import { z } from 'zod';
import { SUPPORTED_RESUME_TYPES } from './intake.js';

/** Longest filename kept as a display label; anything longer is truncated on record. */
export const MAX_SOURCE_FILENAME_LENGTH = 120;

/** Most recent source resumes a list request may return, whatever it asks for. */
export const MAX_SOURCE_RESUME_LIST = 10;

/** Default list size — what the intake picker shows. */
export const DEFAULT_SOURCE_RESUME_LIST = 3;

/**
 * A resume the candidate has already provided, as offered back to them for
 * reuse. Summary only: it names the document and nothing else. There is
 * deliberately no storage key here — the key is a server-side detail, and
 * exposing it would invite clients to address blobs directly.
 *
 * @pii `filename` routinely carries the candidate's own name.
 */
export const SourceResumeSchema = z.object({
  id: z.string().min(1),
  /** @pii — absent when the resume was supplied as text rather than a file. */
  filename: z.string().optional(),
  content_type: z.enum(SUPPORTED_RESUME_TYPES),
  created_at: z.string(),
});
export type SourceResume = z.infer<typeof SourceResumeSchema>;

/** `GET /resumes/sources` response — newest first. */
export const SourceResumeListSchema = z.array(SourceResumeSchema);
export type SourceResumeList = z.infer<typeof SourceResumeListSchema>;

/**
 * Clamps a client-supplied list size to the server's range. Exported so the
 * cap is one rule rather than a number repeated at the route and in a test.
 */
export function clampSourceResumeLimit(requested: number | undefined): number {
  if (requested === undefined || Number.isNaN(requested)) {
    return DEFAULT_SOURCE_RESUME_LIST;
  }
  const whole = Math.floor(requested);
  if (whole < 1) return 1;
  return Math.min(whole, MAX_SOURCE_RESUME_LIST);
}
