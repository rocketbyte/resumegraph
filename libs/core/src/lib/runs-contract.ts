import { z } from 'zod';
import { TailoredResumeSchema } from './tailoring.js';

/**
 * The HTTP contract for the runs API, shared by `apps/api` and `apps/web` (which
 * may import only `@cvgs/core`). Owned by the `runs-api` capability; kept here so
 * request/response shapes have one source across server and UI.
 */

/** One gap question enriched with its requirement context, for the batched form. */
export const QuestionSchema = z.object({
  requirement_id: z.string(),
  requirement: z.string(),
  priority: z.enum(['must_have', 'nice_to_have']),
  evidence: z.enum(['strong', 'partial', 'none']),
  question: z.string(),
});
export type Question = z.infer<typeof QuestionSchema>;

/** `POST /runs` request. */
export const CreateRunRequestSchema = z.object({
  resume_text: z.string().min(1),
  job_text: z.string().min(1),
});
export type CreateRunRequest = z.infer<typeof CreateRunRequestSchema>;

/** `POST /runs` response (no resume text — that stays server-side). */
export const CreateRunResponseSchema = z.object({
  run_id: z.string(),
  match_score: z.int().min(0).max(100),
  questions: z.array(QuestionSchema),
});
export type CreateRunResponse = z.infer<typeof CreateRunResponseSchema>;

/** One answer keyed to the requirement it addresses. */
export const AnswerSchema = z.object({
  requirement_id: z.string(),
  answer: z.string(),
});
export type Answer = z.infer<typeof AnswerSchema>;

/** `POST /runs/:id/answers` request. */
export const SubmitAnswersRequestSchema = z.object({
  answers: z.array(AnswerSchema),
});
export type SubmitAnswersRequest = z.infer<typeof SubmitAnswersRequestSchema>;

export const RunStatusSchema = z.enum([
  'analyzing',
  'awaiting_answers',
  'writing',
  'done',
  'failed',
]);

/** `GET /runs/:id` response — status + result, never resume text. */
export const RunViewSchema = z.object({
  run_id: z.string(),
  status: RunStatusSchema,
  match_score: z.number().optional(),
  result: TailoredResumeSchema.optional(),
});
export type RunView = z.infer<typeof RunViewSchema>;

/**
 * `GET /runs` list item — summary only. Deliberately carries NO resume text or
 * interview answers, so listing a user's runs never widens PII exposure.
 */
export const RunSummarySchema = z.object({
  run_id: z.string(),
  created_at: z.string(),
  target_role: z.string().optional(),
  match_score: z.number().optional(),
  status: RunStatusSchema,
});
export type RunSummary = z.infer<typeof RunSummarySchema>;
