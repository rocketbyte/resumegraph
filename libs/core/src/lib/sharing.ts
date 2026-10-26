import { z } from 'zod';
import {
  ResumeObjectSchema,
  ResumePresentationSchema,
  type ResumeObject,
  type ResumePresentation,
} from '@resumekit/schema';

/**
 * Sharing a resume as a link (`public-resume-link`, #142).
 *
 * A share is a frozen copy, not a view of the run: later edits reach the link
 * only when the owner updates it, and the copy holds only what the owner chose
 * to publish. The public page reads the copy and nothing else.
 */

/** The contact fields a shared copy leaves out unless the owner shows them. */
export const PRIVATE_CONTACT_FIELDS = ['email', 'phone', 'location'] as const;

const PRIVATE_PATHS = new Set<string>(
  PRIVATE_CONTACT_FIELDS.map((field) => `contact.${field}`),
);

/**
 * The copy without the private contact details, when they are not shown.
 *
 * From BOTH places they can be: the written resume, and a `set` edit the owner
 * made in the editor — a phone number retyped there lives in the edits, not in
 * the resume object. Applied before the copy is stored, so a hidden detail is
 * never in the public store at all. Links stay: they are why a page is shared
 * instead of a PDF.
 */
export function redactContact(
  resume: ResumeObject,
  presentation: ResumePresentation | undefined,
  show: boolean,
): { resume: ResumeObject; presentation: ResumePresentation | undefined } {
  if (show) return { resume, presentation };
  return {
    resume: { ...resume, contact: {} },
    presentation: presentation && {
      ...presentation,
      edits: presentation.edits.filter(
        (edit) => !(edit.kind === 'set' && PRIVATE_PATHS.has(edit.path)),
      ),
    },
  };
}

/** A share link id: 22 base64url characters, 128 random bits. */
export const LinkIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);

/**
 * The stored copy (`shared_resumes/{link_id}`).
 *
 * @pii `resume` and `presentation.edits` are the resume the owner published,
 * contact details only when `show_contact`.
 */
export const SharedResumeSchema = z.object({
  link_id: LinkIdSchema,
  owner_id: z.string().min(1),
  run_id: z.string().min(1),
  resume: ResumeObjectSchema,
  presentation: ResumePresentationSchema.optional(),
  show_contact: z.boolean(),
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
  /** The run's `updated_at` when the copy was taken: newer means outdated. */
  source_updated_at: z.string().min(1),
  view_count: z.number().int().nonnegative(),
  last_viewed_at: z.string().optional(),
});
export type SharedResume = z.infer<typeof SharedResumeSchema>;

/** What the public page receives: the resume and its design, nothing else. */
export const PublicResumeViewSchema = z.object({
  resume: ResumeObjectSchema,
  presentation: ResumePresentationSchema.optional(),
});
export type PublicResumeView = z.infer<typeof PublicResumeViewSchema>;

/** `PUT /runs/:id/share`. */
export const ShareRequestSchema = z.object({ show_contact: z.boolean() });
export type ShareRequest = z.infer<typeof ShareRequestSchema>;

/** What the owner sees of a share: the link and its count. */
export const ShareStatusSchema = z.object({
  link_id: LinkIdSchema,
  show_contact: z.boolean(),
  view_count: z.number().int().nonnegative(),
  last_viewed_at: z.string().optional(),
  /** The resume changed after the copy was taken. */
  outdated: z.boolean(),
});
export type ShareStatus = z.infer<typeof ShareStatusSchema>;

/** One row of `GET /shares`, for the library's cards. */
export const ShareSummarySchema = z.object({
  run_id: z.string().min(1),
  link_id: LinkIdSchema,
  view_count: z.number().int().nonnegative(),
  last_viewed_at: z.string().optional(),
});
export type ShareSummary = z.infer<typeof ShareSummarySchema>;

export function toShareStatus(
  share: SharedResume,
  runUpdatedAt: string | undefined,
): ShareStatus {
  return {
    link_id: share.link_id,
    show_contact: share.show_contact,
    view_count: share.view_count,
    ...(share.last_viewed_at && { last_viewed_at: share.last_viewed_at }),
    outdated:
      runUpdatedAt !== undefined && runUpdatedAt > share.source_updated_at,
  };
}

export function toShareSummary(share: SharedResume): ShareSummary {
  return {
    run_id: share.run_id,
    link_id: share.link_id,
    view_count: share.view_count,
    ...(share.last_viewed_at && { last_viewed_at: share.last_viewed_at }),
  };
}
