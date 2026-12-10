import { z } from 'zod';
import {
  ResumeObjectSchema,
  ResumePresentationSchema,
  WatermarksSchema,
  type ResumeObject,
  type ResumePresentation,
} from '@resumekit/schema';
import { PublishedScoreSchema } from './assessment.js';
import { ReservationSourceSchema } from './plans.js';
import { shownResume } from './finished-resume.js';
import type { TailoredResume } from './tailoring.js';

/**
 * Sharing a resume as a link (`public-resume-link`, #142).
 *
 * A share is a frozen copy, not a view of the run: later edits reach the link
 * only when the owner updates it, and the copy holds only what the owner chose
 * to publish. The public page reads the copy and nothing else.
 */

/**
 * What the viewer of a link may see beyond the resume itself. Each is the
 * owner's choice; the defaults are the recommended ones: no way to reach the
 * owner that they did not choose to publish, and the links a recruiter came
 * for.
 */
export const ShareVisibilitySchema = z.object({
  email: z.boolean(),
  phone: z.boolean(),
  location: z.boolean(),
  links: z.boolean(),
  /**
   * The resume's photo (`resume-photo`). A face identifies a person more
   * surely than an email does, so it is off until the owner chooses it, and
   * DEFAULTED rather than required: every share stored before the photo
   * existed parses as not showing one.
   */
  photo: z.boolean().default(false),
});
export type ShareVisibility = z.infer<typeof ShareVisibilitySchema>;

export const DEFAULT_SHARE_VISIBILITY: ShareVisibility = {
  email: false,
  phone: false,
  location: false,
  links: true,
  photo: false,
};

/**
 * The copy a link publishes: the resume exactly as its owner sees it, minus
 * what the owner chose not to show.
 *
 * The FINISHED resume, not the writer's draft plus the owner's edits. A draft
 * with edits beside it would hand anyone reading the response what the owner
 * removed: a hidden role, a deleted entry, the original wording of every
 * bullet they rewrote. So the edits are applied here (`shownResume`) and the
 * copy carries none; only the design travels with it. Applied before the copy
 * is stored, so nothing withheld is ever in the public store.
 *
 * @throws when the owner's edits do not produce a resume.
 */
export function publicCopy(
  result: TailoredResume,
  presentation: ResumePresentation | undefined,
  visibility: ShareVisibility,
): { resume: ResumeObject; presentation: ResumePresentation | undefined } {
  const shown = shownResume(result, presentation);
  const contact = { ...shown.contact };
  if (!visibility.email) delete contact.email;
  if (!visibility.phone) delete contact.phone;
  if (!visibility.location) delete contact.location;
  return {
    resume: {
      ...shown,
      contact,
      ...(visibility.links ? {} : { links: [] }),
    },
    presentation:
      presentation &&
      withoutWithheldPhoto({ ...presentation, edits: [] }, visibility),
  };
}

function withoutWithheldPhoto(
  presentation: ResumePresentation,
  visibility: ShareVisibility,
): ResumePresentation {
  if (visibility.photo) return presentation;
  const { photo: _withheld, ...rest } = presentation;
  return rest;
}

/** A share link id: 22 base64url characters, 128 random bits. */
export const LinkIdSchema = z.string().regex(/^[A-Za-z0-9_-]{22}$/);

/**
 * The stored copy (`shared_resumes/{link_id}`).
 *
 * @pii `resume` is the resume the owner published, with the contact details
 * and links `visibility` allows.
 */
export const SharedResumeSchema = z.object({
  link_id: LinkIdSchema,
  owner_id: z.string().min(1),
  run_id: z.string().min(1),
  resume: ResumeObjectSchema,
  presentation: ResumePresentationSchema.optional(),
  visibility: ShareVisibilitySchema,
  created_at: z.string().min(1),
  updated_at: z.string().min(1),
  /** The run's `updated_at` when the copy was taken: newer means outdated. */
  source_updated_at: z.string().min(1),
  view_count: z.number().int().nonnegative(),
  last_viewed_at: z.string().optional(),
  /**
   * The run's `funded_by`, copied when the link is made (#169), so a public
   * view decides the brand mark without reading the run. Absent: a run with
   * none, which follows the owner's plan.
   */
  funded_by: ReservationSourceSchema.optional(),
});
export type SharedResume = z.infer<typeof SharedResumeSchema>;

/** What the public page receives: the resume and its design, nothing else. */
export const PublicResumeViewSchema = z.object({
  resume: ResumeObjectSchema,
  presentation: ResumePresentationSchema.optional(),
  /**
   * Marks the page draws over the resume: the brand mark when the owner's plan
   * does not grant `template_export`, decided when the page is served (#169).
   */
  watermarks: WatermarksSchema.default([]),
  /**
   * The owner's published assessment scores (#146), read when the link is
   * opened rather than frozen with the copy: withdrawing one takes it off
   * every link at once.
   */
  assessments: z.array(PublishedScoreSchema).default([]),
});
export type PublicResumeView = z.infer<typeof PublicResumeViewSchema>;

/** `PUT /runs/:id/share`. */
export const ShareRequestSchema = z.object({
  visibility: ShareVisibilitySchema,
});
export type ShareRequest = z.infer<typeof ShareRequestSchema>;

/** What the owner sees of a share: the link and its count. */
export const ShareStatusSchema = z.object({
  link_id: LinkIdSchema,
  visibility: ShareVisibilitySchema,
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
    visibility: share.visibility,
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
