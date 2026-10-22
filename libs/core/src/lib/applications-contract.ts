import { z } from 'zod';
import {
  APPLICATION_LIMITS,
  ActivityEntrySchema,
  ApplicationStageSchema,
  ApplicationSummarySchema,
  DocumentKindSchema,
  PayPeriodSchema,
} from './application.js';

/**
 * HTTP contract for the applications API (#122), shared by the API and the web
 * client — and, under `developer-api-v1` (#129), the published `/v1` surface.
 * Requests are strict: an unknown field is refused, never ignored.
 */

export const StageChangeRequestSchema = z
  .object({ stage: ApplicationStageSchema, at: z.iso.datetime().optional() })
  .strict();
export type StageChangeRequest = z.infer<typeof StageChangeRequestSchema>;

/** An opaque cursor: bounded so a forged one cannot be a large payload. */
const CursorSchema = z.string().min(1).max(512);

export const PageQuerySchema = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(APPLICATION_LIMITS.pageSize)
    .default(50),
  cursor: CursorSchema.optional(),
});

export const ApplicationListQuerySchema = PageQuerySchema.extend({
  archived: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});
export type ApplicationListQuery = z.infer<typeof ApplicationListQuerySchema>;

export const ApplicationPageSchema = z.object({
  items: z.array(ApplicationSummarySchema),
  next_cursor: CursorSchema.optional(),
});
export type ApplicationPage = z.infer<typeof ApplicationPageSchema>;

export const ActivityPageSchema = z.object({
  items: z.array(ActivityEntrySchema),
  next_cursor: CursorSchema.optional(),
});
export type ActivityPage = z.infer<typeof ActivityPageSchema>;

/** `412`: the edit was made against an older version. */
export const VersionConflictResponseSchema = z.object({
  error: z.literal('version_conflict'),
  version: z.number().int(),
});

/* ---- Documents and submission (#125) ------------------------------------- */

export const LinkDocumentRequestSchema = z
  .object({ kind: DocumentKindSchema, id: z.string().min(1).max(128) })
  .strict();
export type LinkDocumentRequest = z.infer<typeof LinkDocumentRequestSchema>;

/** `POST /applications` from a tailored run instead of typed details. */
export const FromRunRequestSchema = z
  .object({
    from_run_id: z.string().min(1).max(128),
    company: z.string().trim().min(1).max(200).optional(),
    stage: ApplicationStageSchema.optional(),
  })
  .strict();
export type FromRunRequest = z.infer<typeof FromRunRequestSchema>;

export const ImportRunsRequestSchema = z
  .object({
    runs: z
      .array(
        z.object({
          run_id: z.string().min(1).max(128),
          company: z.string().trim().min(1).max(200).optional(),
        }),
      )
      .min(1)
      .max(50),
    stage: ApplicationStageSchema.default('applied'),
  })
  .strict();
export type ImportRunsRequest = z.infer<typeof ImportRunsRequestSchema>;

export const ImportSkipReasonSchema = z.enum([
  'already_tracked',
  'not_found',
  'no_posting',
  'no_company',
  'limit',
]);
export const ImportRunsResultSchema = z.object({
  created: z.array(z.string()),
  skipped: z.array(
    z.object({ run_id: z.string(), reason: ImportSkipReasonSchema }),
  ),
});
export type ImportRunsResult = z.infer<typeof ImportRunsResultSchema>;

/** One row of the document-link index: which application holds a document. */
export const DocumentLinkIndexEntrySchema = z.object({
  kind: DocumentKindSchema,
  id: z.string(),
  application_id: z.string(),
  title: z.string(),
  company: z.string(),
  stage: ApplicationStageSchema,
});
export type DocumentLinkIndexEntry = z.infer<
  typeof DocumentLinkIndexEntrySchema
>;

export const SubmissionRequestSchema = z
  .object({
    run_id: z.string().min(1).max(128),
    cover_letter_id: z.string().min(1).max(128).optional(),
    at: z.iso.datetime().optional(),
    asked: z
      .object({
        amount: z.number().int().min(0).max(1_000_000_000),
        currency: z.string().regex(/^[A-Z]{3}$/),
        period: PayPeriodSchema,
      })
      .optional(),
  })
  .strict();
export type SubmissionRequest = z.infer<typeof SubmissionRequestSchema>;
