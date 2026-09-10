import { z } from 'zod';
import { AnswerAttributionSchema, RoleOptionSchema } from './attribution.js';
import { TailoredResumeSchema } from './tailoring.js';
import { ResumePresentationSchema, TemplateIdSchema } from './template.js';
import type { JobSpec } from './job.js';

/**
 * The HTTP contract for the runs API, shared by `apps/api` and `apps/web` (which
 * may import only `@cvgs/core`). Owned by the `runs-api` capability; kept here so
 * request/response shapes have one source across server and UI.
 */

/**
 * One gap question enriched with its requirement context, for the batched form.
 *
 * `role_options` are the roles the run is grounded in, so the form can ask where
 * the experience happened without the client having to hold the resume to build
 * the list. Costs bytes on the wire, not tokens: it is projected from the
 * grounding resume by a pure function and never enters a prompt.
 */
export const QuestionSchema = z.object({
  requirement_id: z.string(),
  requirement: z.string(),
  priority: z.enum(['must_have', 'nice_to_have']),
  evidence: z.enum(['strong', 'partial', 'none']),
  question: z.string(),
  role_options: z.array(RoleOptionSchema).default([]),
});
export type Question = z.infer<typeof QuestionSchema>;

/** `POST /runs` request. */
export const CreateRunRequestSchema = z.object({
  /**
   * The document to tailor from. **Omit it to tailor from the career record.**
   *
   * Optional rather than a discriminated source, so a client that predates the
   * record-first default keeps working unchanged: it always sends the text, and
   * a supplied document still wins. Absent means "use what you already know
   * about me", which is only answerable when the record has content — the
   * server refuses rather than guessing when it does not.
   */
  resume_text: z.string().min(1).optional(),
  job_text: z.string().min(1),
});
export type CreateRunRequest = z.infer<typeof CreateRunRequestSchema>;

/**
 * The target job, as the UI shows it during the interview. This is a PROJECTION
 * of the `JobSpec` the analyze segment already produced — it is NOT a model
 * output shape and MUST NOT be added to any prompt or structured-output schema.
 * Surfacing it costs bytes on the wire, not tokens. See `web-stitch-redesign`.
 */
export const JobSummarySchema = z.object({
  title: z.string(),
  company: z.string(),
  seniority: z.string(),
  keywords: z.array(z.string()),
});
export type JobSummary = z.infer<typeof JobSummarySchema>;

/** How many requirement keywords the interview panel shows before truncating. */
const MAX_SUMMARY_KEYWORDS = 8;

/**
 * Project a `JobSpec` down to what the client is allowed to see. Pure: no I/O,
 * no LLM. Keywords are the de-duplicated union across requirements (compared
 * case-insensitively, first spelling wins) capped at `MAX_SUMMARY_KEYWORDS`.
 */
export function summarizeJob(spec: JobSpec): JobSummary {
  const seen = new Set<string>();
  const keywords: string[] = [];
  for (const req of spec.requirements) {
    for (const kw of req.keywords) {
      const key = kw.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      keywords.push(kw.trim());
      if (keywords.length === MAX_SUMMARY_KEYWORDS)
        return { ...head(spec), keywords };
    }
  }
  return { ...head(spec), keywords };
}

function head(spec: JobSpec): Omit<JobSummary, 'keywords'> {
  return {
    title: spec.title,
    company: spec.company,
    seniority: spec.seniority,
  };
}

/**
 * `POST /runs` response (no resume text — that stays server-side).
 *
 * `job` is optional: runs created before the summary existed, and any older
 * client, still parse. The UI omits the target-job panel when it is absent
 * rather than rendering placeholders.
 */
export const CreateRunResponseSchema = z.object({
  run_id: z.string(),
  match_score: z.int().min(0).max(100),
  questions: z.array(QuestionSchema),
  job: JobSummarySchema.optional(),
});
export type CreateRunResponse = z.infer<typeof CreateRunResponseSchema>;

/**
 * One answer keyed to the requirement it addresses, and where it happened.
 *
 * `attribution` is optional on the wire so a tab open across the deploy finishes
 * its interview instead of failing at submit — the same deprecation window
 * `profile-first-tailoring` gives `POST /runs`. Optional does NOT mean it may be
 * skipped in the UI: an answer that arrives without one is treated as placed
 * nowhere, so it can strengthen the summary and the skills and can never become
 * a bullet under an employer. Absent is the safe reading, not the permissive one.
 */
export const AnswerSchema = z.object({
  requirement_id: z.string(),
  answer: z.string(),
  attribution: AnswerAttributionSchema.optional(),
});
export type Answer = z.infer<typeof AnswerSchema>;

/** `POST /runs/:id/answers` request. */
export const SubmitAnswersRequestSchema = z.object({
  answers: z.array(AnswerSchema),
});
export type SubmitAnswersRequest = z.infer<typeof SubmitAnswersRequestSchema>;

/**
 * How a document came to exist.
 *
 * `tailored` is a run against a posting: analyzed, interviewed, written.
 * `scratch` is a blank page the candidate started and fills in themselves —
 * no posting, so no job spec, no gap report and no match score.
 */
export const DocumentOriginSchema = z.enum(['tailored', 'scratch']);
export type DocumentOrigin = z.infer<typeof DocumentOriginSchema>;

export const RunStatusSchema = z.enum([
  'analyzing',
  'awaiting_answers',
  'writing',
  'done',
  'failed',
]);

/**
 * `GET /runs/:id` response — status + result, never resume text.
 *
 * `match_score` is the ORIGINAL resume's match, as `gap_analyst` judged it.
 * `match_score_after` is the TAILORED resume's, derived from the finished run
 * (`tailored-match-score`, #27) — optional because a run that has not produced a
 * tailored resume has no such score, and because an older client must keep
 * parsing this response unchanged.
 *
 * `presentation` is how the owner chose to present this resume — template plus
 * their own text corrections (`resume-template-editor`, #29). Optional for the
 * same two reasons: a run nobody has designed has none, and it must not break a
 * client that predates it. It sits BESIDE `result`, never over it: the tailored
 * resume stays exactly what the writer produced.
 */
export const RunViewSchema = z.object({
  run_id: z.string(),
  status: RunStatusSchema,
  match_score: z.number().optional(),
  match_score_after: z.number().optional(),
  result: TailoredResumeSchema.optional(),
  presentation: ResumePresentationSchema.optional(),
  /**
   * The interview, for a run that still has one waiting.
   *
   * Present only while `status` is `awaiting_answers`, and derived on read from
   * the gap report the run already stored — a pure projection, never a second
   * model call. Without it an abandoned interview is unreachable: the questions
   * lived only in the create-run response, so closing the tab lost them and the
   * run they belong to, along with the allowance it spent.
   *
   * Answers are NOT here, because none were ever stored. The interview posts one
   * batch at the end, so a run left mid-way has nothing saved to restore — the
   * questions come back, the answers start again.
   */
  questions: z.array(QuestionSchema).optional(),
  /**
   * What this resume was built against — the posting's role, company and (a
   * capped list of) keywords.
   *
   * Sent for ANY run whose posting was parsed, not only one with an interview
   * waiting. It used to be scoped to `awaiting_answers`, which meant the one
   * screen that most needs it — a finished resume among ten others — could
   * never show which job it was for. Not personal data: it describes the
   * posting, not the candidate.
   */
  job: JobSummarySchema.optional(),
  /**
   * Where this document came from: a posting, or a blank page.
   *
   * Stated rather than inferred. The absence of `job` says the same thing today
   * — a run tailored against a posting always parsed one — but it says it by
   * coincidence, and every screen that wanted to know had to re-derive it and
   * agree about what the coincidence meant. A document started from scratch was
   * being announced as "Tailored resume · Generated", and neither word was
   * true: nothing tailored it and nothing generated it.
   *
   * Optional, so a client that predates it keeps parsing this response
   * unchanged — and absent reads as `tailored`, which is what every document
   * was before the blank page existed.
   */
  origin: DocumentOriginSchema.optional(),
  /**
   * When the run last changed — created, tailored, or re-designed.
   *
   * Optional because the field is a projection of the stored record and an
   * older client must keep parsing this response unchanged. `updated`, never
   * `created`: what a candidate wants to know is when this document last moved.
   */
  updated_at: z.string().optional(),
  /**
   * How many of the posting's requirements the tailored resume evidences, and
   * how many there were (`requirementCoverage`).
   *
   * Both or neither. A count without its denominator is a number nobody can
   * read, and the pair is meaningless before there is a tailored resume.
   */
  requirements_total: z.int().min(0).optional(),
  requirements_evidenced: z.int().min(0).optional(),
});
export type RunView = z.infer<typeof RunViewSchema>;

/**
 * `GET /runs` list item — summary only. Deliberately carries NO resume text or
 * interview answers, so listing a user's runs never widens PII exposure. The
 * added score is one more integer, so that stays true.
 */
export const RunSummarySchema = z.object({
  run_id: z.string(),
  created_at: z.string(),
  target_role: z.string().optional(),
  /** Where this document came from — see {@link DocumentOriginSchema}. */
  origin: DocumentOriginSchema.optional(),
  match_score: z.number().optional(),
  match_score_after: z.number().optional(),
  /**
   * The template this resume is presented in, so a listing can draw each entry
   * as the document it actually is rather than as a generic placeholder
   * (`library-template-previews`).
   *
   * It carries no personal data and passes the same test the score above did.
   * It is one of four literal values from the fixed catalog, it describes the
   * PRESENTATION rather than the candidate, and two owners who picked the same
   * template share the value — nothing about either is learnable from it. The
   * resume itself stays where it was: this is an id, not a document.
   *
   * Optional for the usual two reasons, and a third that matters to the client:
   * a run whose owner never opened the designer has no presentation, an older
   * client must keep parsing this response unchanged, and absent must stay
   * distinguishable from a choice — the reader substitutes the DEFAULT
   * template, which is what such a resume already renders and exports as.
   */
  template_id: TemplateIdSchema.optional(),
  status: RunStatusSchema,
});
export type RunSummary = z.infer<typeof RunSummarySchema>;
