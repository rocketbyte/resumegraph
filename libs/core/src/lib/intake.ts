import { z } from 'zod';

/** Content types the resume intake accepts. */
export const SUPPORTED_RESUME_TYPES = [
  'text/plain',
  'application/pdf',
] as const;

/** Paste path: raw resume text. @pii */
export const ResumePasteSchema = z.object({
  resume_text: z.string().min(1),
});

/** Upload path: a base64-encoded file. @pii (data is the resume) */
export const ResumeUploadSchema = z.object({
  content_type: z.enum(SUPPORTED_RESUME_TYPES),
  filename: z.string().optional(),
  /** base64-encoded bytes */
  data: z.string().min(1),
});

export const ResumeIntakeRequestSchema = z.union([
  ResumePasteSchema,
  ResumeUploadSchema,
]);
export type ResumeIntakeRequest = z.infer<typeof ResumeIntakeRequestSchema>;

/**
 * @pii resume_text is personal data. The uploaded bytes are not stored, so
 * there is no reference to return (`data-retention`, #28).
 */
export const ResumeIntakeResponseSchema = z.object({
  resume_text: z.string(),
});
export type ResumeIntakeResponse = z.infer<typeof ResumeIntakeResponseSchema>;

export const JobIntakeRequestSchema = z.object({
  job_text: z.string().min(1),
});
export type JobIntakeRequest = z.infer<typeof JobIntakeRequestSchema>;

export const JobIntakeResponseSchema = z.object({
  job_text: z.string(),
});
export type JobIntakeResponse = z.infer<typeof JobIntakeResponseSchema>;
