import { z } from 'zod';
import { AnswerAttributionSchema, RoleOptionSchema } from './attribution.js';
import { TailoredResumeSchema } from './tailoring.js';
import { ReservationSourceSchema } from './plans.js';
import { ResumePresentationSchema, TemplateIdSchema } from '@resumekit/schema';
import type { GapReport } from './gap.js';
import type { JobSpec } from './job.js';

/**
 * The HTTP contract for the runs API, shared by `apps/api` and `apps/web` (which
 * may import only `@resumegraph/core`). Owned by the `runs-api` capability; kept here so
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
  /**
   * The posting. Optional only when `application_id` names an application
   * whose saved posting the server uses instead (#125); refused otherwise.
   */
  job_text: z.string().min(1).optional(),
  /** Tailor for this tracked application, and link the run to it. */
  application_id: z.string().min(1).max(128).optional(),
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
 * One requirement of the analyzed posting and how far the resume proves it, as
 * the client may see it (#139). The posting's words and the gap report's
 * verdict only: the report's quoted `resume_proof` is resume text and never
 * leaves the server.
 */
export const RequirementViewSchema = z.object({
  id: z.string(),
  text: z.string(),
  priority: z.enum(['must_have', 'nice_to_have']),
  evidence: z.enum(['strong', 'partial', 'none']),
});
export type RequirementView = z.infer<typeof RequirementViewSchema>;

/**
 * Every requirement of the spec, in its order, with the evidence the gap report
 * gave it. Pure: no I/O, no LLM. A requirement the report did not score reads as
 * `none` — unproven, which is what an absent verdict means.
 */
export function requirementsOf(
  spec: JobSpec,
  gap: GapReport,
): RequirementView[] {
  const evidence = new Map(
    gap.matches.map((m) => [m.requirement_id, m.evidence] as const),
  );
  return spec.requirements.map((req) => ({
    id: req.id,
    text: req.text,
    priority: req.priority,
    evidence: evidence.get(req.id) ?? 'none',
  }));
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
  /** Every requirement with its evidence, for showing the analysis (#139). */
  requirements: z.array(RequirementViewSchema).optional(),
});
export type CreateRunResponse = z.infer<typeof CreateRunResponseSchema>;

/**
 * `POST /runs/import` request — a document built from a resume the candidate
 * already has.
 *
 * TEXT, not a file. Extracting a PDF is `POST /intake/resume`'s job and it
 * already does it, including recovering the hyperlinks a PDF's text content
 * does not carry; a second upload path here would be a second place deciding
 * what a resume file is and where the original gets stored.
 *
 * @pii The text IS the candidate's resume.
 */
export const ImportRunRequestSchema = z.object({
  resume_text: z.string().min(1),
});
export type ImportRunRequest = z.infer<typeof ImportRunRequestSchema>;

/** `POST /runs/import` response — the document it made, and nothing else. */
export const ImportRunResponseSchema = z.object({
  run_id: z.string(),
});
export type ImportRunResponse = z.infer<typeof ImportRunResponseSchema>;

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
/**
 * `POST /runs/unattended` (#171): tailor a resume to an application's saved
 * posting from the career record, analyzed and written in one request with no
 * interview — the browser extension's one-click path. Only the application is
 * named; the posting and the record are read server-side.
 */
export const UnattendedRunRequestSchema = z.object({
  application_id: z.string().min(1).max(128),
});
export type UnattendedRunRequest = z.infer<typeof UnattendedRunRequestSchema>;

/** Its answer: the run, written, or already being written for this job. */
export const UnattendedRunResponseSchema = z.object({
  run_id: z.string(),
  status: z.enum(['analyzing', 'writing', 'done']),
  match_score: z.number().optional(),
});
export type UnattendedRunResponse = z.infer<typeof UnattendedRunResponseSchema>;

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

/** The longest name a document may carry. */
export const DOCUMENT_NAME_MAX = 80;

/**
 * The name a candidate gave one of their documents.
 *
 * TRIMMED on the way in, so a name that is only spaces cannot be stored and
 * then render as a title that looks blank — the trim is part of the schema
 * rather than a caller's courtesy, because every caller would have to remember
 * it and one of them would not.
 *
 * BOUNDED at {@link DOCUMENT_NAME_MAX}. The title renders in a fixed card, in
 * an editor header, and in a screen reader's announcement of what pressing the
 * card does; none of the three has room for an essay, and a listing that
 * carries free text should carry a bounded amount of it.
 *
 * NO CONTROL OR BIDI CHARACTERS. A name is one line of text, and what is
 * excluded is what would make it more than that: a newline or tab that breaks a
 * card's layout, and the bidi overrides that would let a title reorder the text
 * printed around it. Zero-width joiners are NOT excluded — they are how a great
 * many ordinary emoji are spelled, and a candidate naming a document with one
 * is not attacking anything.
 *
 * Clearing a name is the empty string, which this schema REFUSES: emptiness is
 * the absence of a name, not a name, and the route that accepts it says so by
 * removing the stored field rather than storing `''`. See
 * `RenameRunRequestSchema`.
 */
export const DocumentNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(DOCUMENT_NAME_MAX)
  .refine((v) => !/[\p{Cc}\u200E\u200F\u202A-\u202E\u2066-\u2069]/u.test(v), {
    message: 'A name is a single line of plain text.',
  });
export type DocumentName = z.infer<typeof DocumentNameSchema>;

/**
 * `PUT /runs/:id/name` request.
 *
 * An empty name is the CLEAR, and it is expressed here rather than as a second
 * endpoint: renaming to nothing is the same intention as renaming, and a
 * `DELETE` beside a `PUT` would be two verbs for one control that is a text
 * field with a Save on it.
 *
 * The empty branch is tried FIRST and trims before it measures, so a field the
 * candidate cleared down to a stray space is a clear rather than a validation
 * error. Reaching `DocumentNameSchema` with `'   '` would fail its `min(1)` and
 * report an invalid name for what is plainly an erasure.
 */
export const RenameRunRequestSchema = z.object({
  name: z.union([z.string().trim().length(0), DocumentNameSchema]),
});
export type RenameRunRequest = z.infer<typeof RenameRunRequestSchema>;

/** Put a document or a letter away, or bring it back. */
export const ArchiveRequestSchema = z
  .object({ archived: z.boolean() })
  .strict();
export type ArchiveRunRequest = z.infer<typeof ArchiveRequestSchema>;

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
/**
 * Where a failed run stopped, and the error report's reference.
 *
 * `step` decides what "Try again" does: `analyze` analyzes again, `write`
 * rewrites from the answers the run holds. `reference` is what a candidate
 * quotes to support.
 */
export const RunFailureSchema = z.object({
  step: z.enum(['analyze', 'write']),
  reference: z.string().optional(),
});
export type RunFailure = z.infer<typeof RunFailureSchema>;

export const RunViewSchema = z.object({
  run_id: z.string(),
  status: RunStatusSchema,
  /** Present only while `status` is `failed`. */
  failure: RunFailureSchema.optional(),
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
   * Which bucket paid for this resume (#169) — see `RunRecord.funded_by`. The
   * editor asks `exportWatermarks` with it, so its preview shows the mark the
   * file will carry. A preview only: the export decides from the stored run,
   * never from anything a client sends back.
   */
  funded_by: ReservationSourceSchema.optional(),
  /**
   * Written in the background from the career record, with no interview
   * (`POST /runs/unattended`). Absent for every other run, so a screen that
   * speaks of "your interview answers" can say something true instead.
   */
  unattended: z.literal(true).optional(),
  /**
   * The name the candidate gave this document, if they gave it one.
   *
   * OPTIONAL, and optional in the strong sense: absent does not mean "untitled
   * data", it means the document is titled by what its origin already implies —
   * the posting's role for a tailored run, its creation date for one started
   * from a blank page. `documentTitle` in `run-summary.ts` is the one place that
   * decides which, so a card, an editor header and a search box cannot disagree
   * about what a document is called.
   *
   * It OVERRIDES that derived title rather than replacing what it derives from.
   * `target_role` and `job` keep describing the posting after a rename, so a
   * candidate who calls a document "Acme, second attempt" has not lost which
   * job it was written against.
   *
   * Candidate-authored free text, and the only such field in a summary — see
   * the note on {@link DocumentNameSchema} for what bounds it, and
   * `resume-library` for why a listing may carry it at all.
   */
  name: DocumentNameSchema.optional(),
  /**
   * When this document was created.
   *
   * Optional like the rest of this projection, and here for one reason: an
   * unnamed document started from a blank page is TITLED by its creation date,
   * and a screen that had only `updated_at` to work with would retitle it every
   * time the candidate edited it — the library card and the editor would then
   * disagree about what the same document is called.
   */
  created_at: z.string().optional(),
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
 * One of the posting's requirements, as the owner is allowed to see it.
 *
 * A PROJECTION of the stored `JobSpec` requirement plus the run's own audit —
 * NOT a model output shape, and it MUST NOT be added to any prompt or
 * structured-output schema. `evidence` is what `gap_analyst` found in the
 * resume the candidate UPLOADED; `covered` is the conclusion about the TAILORED
 * one, by the single rule `requirementOutcomes` owns. Both are here because
 * they answer different questions and a reader deserves to know which is which.
 *
 * Carries no personal data: ids, two enums, a boolean, and the analyst's
 * description of the POSTING.
 */
export const RequirementOutcomeViewSchema = z.object({
  requirement_id: z.string(),
  /** The requirement as the recruiter screens for it. Empty when the audit
      scored an id the spec does not carry — the outcome still counts. */
  text: z.string(),
  priority: z.enum(['must_have', 'nice_to_have']),
  /** The exact strings an ATS greps for, which is what gets marked in the text. */
  keywords: z.array(z.string()),
  evidence: z.enum(['strong', 'partial', 'none']),
  covered: z.boolean(),
});
export type RequirementOutcomeView = z.infer<
  typeof RequirementOutcomeViewSchema
>;

/**
 * `GET /runs/:id/job` response — the posting a run was tailored against.
 *
 * DELIBERATELY SEPARATE from {@link RunViewSchema}. The preview, the editor and
 * the interview all fetch the run; a posting is unbounded free text, and every
 * one of those fetches would carry it and discard it. It also keeps the
 * obligation local: a large free-text field added to `RunView` is inherited by
 * every future consumer of `RunView`, whereas this is a separate decision each
 * caller makes.
 *
 * `text` is the posting AS SUBMITTED — not summarized, not redacted. It
 * describes an employer's vacancy rather than the candidate, which is why the
 * job summary has always been safe to project; it is nonetheless free text the
 * candidate pasted and routinely names a recruiter, so the read is owner-scoped
 * and no part of it may reach a span attribute or a log line.
 *
 * Carries NO resume text and NO interview answers.
 */
export const RunJobViewSchema = z.object({
  run_id: z.string(),
  /** The posting exactly as it was submitted. */
  text: z.string(),
  title: z.string(),
  company: z.string(),
  seniority: z.string(),
  /** One per entry in the run's audit, in the audit's own order. */
  requirements: z.array(RequirementOutcomeViewSchema),
});
export type RunJobView = z.infer<typeof RunJobViewSchema>;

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
  /** The name its owner gave it — see {@link DocumentNameSchema}. */
  name: DocumentNameSchema.optional(),
  /** When its owner archived it (ISO-8601); absent while it is in the library. */
  archived_at: z.string().optional(),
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
  /**
   * When the run last changed (ISO-8601), so a library card that draws the
   * resume itself can tell a copy it already drew from a stale one, and read
   * the document again only when it moved (`library-real-thumbnails`).
   *
   * A timestamp, no personal data. Read beside the stored summary rather than
   * kept in it: every autosave moves it, and a stored summary is rewritten only
   * when something a listing shows changes. Optional so an older client keeps
   * parsing, and a reader without it simply reads the resume once per tab.
   */
  updated_at: z.string().optional(),
  /**
   * A credit paid for this resume and the cover letter it includes has not been
   * written (#183), so one can be written with nothing left on the account.
   */
  letter_included: z.literal(true).optional(),
  /**
   * Written in the background without an interview (#171): the app tells its
   * owner when it settles. Absent on every other run.
   */
  unattended: z.literal(true).optional(),
  /** The job a background resume is for ("Role at Company"); see the record. */
  job_label: z.string().max(200).optional(),
});
export type RunSummary = z.infer<typeof RunSummarySchema>;

/** Largest page `GET /runs?limit=` serves. */
export const RUN_PAGE_MAX = 100;

/** `GET /runs?limit=&cursor=`: newest first; no `next_cursor` on the last page. */
export const RunSummaryPageSchema = z.object({
  items: z.array(RunSummarySchema),
  next_cursor: z.string().optional(),
});
export type RunSummaryPage = z.infer<typeof RunSummaryPageSchema>;
