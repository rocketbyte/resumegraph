import { z } from 'zod';
import { ResumeObjectSchema } from '@resumekit/schema';
import {
  ConflictResolutionSchema,
  MergeConflictSchema,
  MergePlanSchema,
} from './merge.js';
import { ProfileSourceSchema } from './career-profile.js';

/**
 * A merge that has been worked out but not applied (`profile-ingestion`, #41).
 *
 * Held **server-side** rather than returned to the client, on the principle
 * already recorded for run state: state between two calls is a server-side row,
 * never round-tripped through the client, because it holds the full resume. A
 * merge proposal holds two.
 *
 * It is also the one record in this feature with a **TTL**. Unlike the career
 * profile — which is the thing the product exists to maintain and so is kept
 * until deleted — a proposal has no reason to outlive the decision it exists for.
 * The TTL is designed in here rather than retrofitted, per the project's PII rule.
 *
 * @pii `existing` and `incoming` are full resumes; `conflicts` carry the field
 * values in dispute. None of it reaches a span, a log line, or an API response.
 */
export const PendingMergeSchema = z.object({
  id: z.string().min(1),
  owner_id: z.string().min(1),
  /** The profile version this was worked out against. */
  base_version: z.int().min(0),
  /** The record as it stood, and the document being folded in. */
  existing: ResumeObjectSchema,
  incoming: ResumeObjectSchema,
  plan: MergePlanSchema,
  conflicts: z.array(MergeConflictSchema).default([]),
  /** The source to record on the profile once this is applied. */
  source: ProfileSourceSchema,
  created_at: z.string().min(1),
  expires_at: z.string().min(1),
});
export type PendingMerge = z.infer<typeof PendingMergeSchema>;

/** How long a proposal outlives the decision it exists for. */
export const PENDING_MERGE_TTL_HOURS = 24;

export function pendingMergeExpiry(now: Date): string {
  return new Date(
    now.getTime() + PENDING_MERGE_TTL_HOURS * 60 * 60 * 1000,
  ).toISOString();
}

/** What the API returns: counts and the conflicts, never the resumes. */
export const MergeSummarySchema = z.object({
  new_entries: z.int().min(0),
  matched_entries: z.int().min(0),
  duplicate_bullets: z.int().min(0),
  new_bullets: z.int().min(0),
  new_details: z.int().min(0).default(0),
  conflicts: z.int().min(0),
});

/**
 * The proposal, as the candidate sees it.
 *
 * Carries the summary and the conflicts — the candidate cannot choose between
 * values they cannot see — and **not** the two resumes. The conflicting values
 * are resume text, which is why they are the only resume text here and why they
 * arrive scoped to a decision the candidate is being asked to make.
 */
export const MergeProposalSchema = z.object({
  merge_id: z.string().min(1),
  summary: MergeSummarySchema,
  conflicts: z.array(MergeConflictSchema),
  source_label: z.string().min(1),
  expires_at: z.string().min(1),
});
export type MergeProposal = z.infer<typeof MergeProposalSchema>;

/** `POST /career-profile/sources` — a document, or a run the caller owns. */
export const AddSourceRequestSchema = z.union([
  z.object({ run_id: z.string().min(1) }),
  z.object({
    content_type: z.enum(['text/plain', 'application/pdf']),
    filename: z.string().optional(),
    /** base64-encoded bytes */
    data: z.string().min(1),
  }),
  z.object({ resume_text: z.string().min(1) }),
]);
export type AddSourceRequest = z.infer<typeof AddSourceRequestSchema>;

/** `POST /career-profile/merges/:id/apply`. */
export const ApplyMergeRequestSchema = z.object({
  resolutions: z.array(ConflictResolutionSchema).default([]),
});
export type ApplyMergeRequest = z.infer<typeof ApplyMergeRequestSchema>;
