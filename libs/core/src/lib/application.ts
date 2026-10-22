import { z } from 'zod';
import { InterviewKindSchema } from './interview-kind.js';

/**
 * A job the candidate is pursuing, and where it stands (`job-applications`,
 * #122).
 *
 * The record is about the JOB: role, company, stage, dates, the posting, and
 * the salary for the role. It has no field for a person — no recruiter, no
 * interviewer, no referrer — and its source is a fixed set, never free text,
 * because a "where did you hear about it" box fills with names.
 */

export const ApplicationStageSchema = z.enum([
  'saved',
  'applied',
  'screening',
  'interviewing',
  'offer',
  'accepted',
  'rejected',
  'withdrawn',
  'no_response',
]);
export type ApplicationStage = z.infer<typeof ApplicationStageSchema>;

/** The pipeline, in order. A card moves left to right through these. */
export const PIPELINE_STAGES = [
  'saved',
  'applied',
  'screening',
  'interviewing',
  'offer',
  'accepted',
] as const satisfies readonly ApplicationStage[];
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

/** The three ways an application ends without being accepted. */
export const CLOSED_STAGES = [
  'rejected',
  'withdrawn',
  'no_response',
] as const satisfies readonly ApplicationStage[];
export type ClosedStage = (typeof CLOSED_STAGES)[number];

export const isClosedStage = (stage: ApplicationStage): stage is ClosedStage =>
  (CLOSED_STAGES as readonly ApplicationStage[]).includes(stage);

/** Whether `stage` is `applied` or any pipeline stage after it. */
export const isAppliedOrLater = (stage: ApplicationStage): boolean =>
  !isClosedStage(stage) && stage !== 'saved';

export const WorkModeSchema = z.enum(['onsite', 'hybrid', 'remote']);
export type WorkMode = z.infer<typeof WorkModeSchema>;

export const EmploymentTypeSchema = z.enum([
  'full_time',
  'part_time',
  'contract',
  'internship',
  'temporary',
]);
export type EmploymentType = z.infer<typeof EmploymentTypeSchema>;

export const ApplicationSourceSchema = z.enum([
  'job_board',
  'company_site',
  'referral',
  'recruiter',
  'network',
  'other',
]);
export type ApplicationSource = z.infer<typeof ApplicationSourceSchema>;

export const PayPeriodSchema = z.enum(['year', 'month', 'hour']);
export type PayPeriod = z.infer<typeof PayPeriodSchema>;

export const APPLICATION_LIMITS = {
  /** Non-archived applications per account: far above a real search. */
  perAccount: 2000,
  notesPerApplication: 500,
  noteLength: 5000,
  pageSize: 200,
  /** Stage history entries kept; the first is never dropped. */
  historyCap: 50,
  tags: 10,
  postingLength: 60_000,
  /** Resumes and letters linked to one application. */
  documents: 20,
} as const;

/**
 * A salary is not a ledger: whole currency units, no cents. Integers also keep
 * the figures out of float formatting.
 */
const AmountSchema = z.number().int().min(0).max(1_000_000_000);

/** `https:` only — a stored `javascript:` link is a script on every card. */
export const HttpsUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'must be an https URL');

const shortText = (max: number) => z.string().trim().min(1).max(max);

/** A calendar date, not an instant: a deadline is a day. */
export const DateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD');

export const OfferSchema = z.object({
  base: AmountSchema.optional(),
  bonus: AmountSchema.optional(),
  sign_on: AmountSchema.optional(),
  equity: z.string().trim().max(200).optional(),
  benefits: z.string().trim().max(1000).optional(),
});
export type Offer = z.infer<typeof OfferSchema>;

/**
 * Compensation for the ROLE, in its own currency and period. Never converted:
 * a candidate applying in two countries is the normal case, and nothing sums
 * across currencies.
 */
export const CompensationSchema = z
  .object({
    currency: z.string().regex(/^[A-Z]{3}$/, 'ISO 4217 currency code'),
    period: PayPeriodSchema,
    posted_min: AmountSchema.optional(),
    posted_max: AmountSchema.optional(),
    /** What the candidate asked for — it differs on every application. */
    asked: AmountSchema.optional(),
    offer: OfferSchema.optional(),
    notes: z.string().trim().max(1000).optional(),
  })
  .refine(
    (c) =>
      c.posted_min === undefined ||
      c.posted_max === undefined ||
      c.posted_min <= c.posted_max,
    { message: 'posted_min must not exceed posted_max', path: ['posted_min'] },
  );
export type Compensation = z.infer<typeof CompensationSchema>;

export const StageEntrySchema = z.object({
  stage: ApplicationStageSchema,
  at: z.iso.datetime(),
});
export type StageEntry = z.infer<typeof StageEntrySchema>;

/** The fields the candidate edits. */
const detailFields = {
  title: shortText(200),
  company: shortText(200),
  location: z.string().trim().max(200).optional(),
  work_mode: WorkModeSchema.optional(),
  employment_type: EmploymentTypeSchema.optional(),
  posting_url: HttpsUrlSchema.optional(),
  source: ApplicationSourceSchema.optional(),
  posting_text: z.string().max(APPLICATION_LIMITS.postingLength).optional(),
  deadline: DateSchema.optional(),
  interest: z.number().int().min(1).max(5).optional(),
  tags: z.array(shortText(32)).max(APPLICATION_LIMITS.tags).default([]),
  compensation: CompensationSchema.optional(),
};

export const DocumentKindSchema = z.enum(['resume', 'cover_letter']);
export type DocumentKind = z.infer<typeof DocumentKindSchema>;

/**
 * A generated document linked to an application, by id (#125). Linking never
 * copies or moves the document; it stays in the library.
 */
export const ApplicationDocumentLinkSchema = z.object({
  kind: DocumentKindSchema,
  id: z.string().min(1).max(128),
  linked_at: z.iso.datetime(),
});
export type ApplicationDocumentLink = z.infer<
  typeof ApplicationDocumentLinkSchema
>;

/**
 * What was sent, and when: the documents by id and the resume's template and
 * language as labels. Nothing is rendered or stored — the documents stay live.
 */
export const SubmissionSchema = z.object({
  at: z.iso.datetime(),
  run_id: z.string().min(1).max(128),
  cover_letter_id: z.string().min(1).max(128).optional(),
  template_id: z.string().max(64).optional(),
  language: z.string().max(16).optional(),
  recorded_at: z.iso.datetime(),
});
export type Submission = z.infer<typeof SubmissionSchema>;

/** `GET /applications/:id`: the whole application, as its owner sees it. */
export const ApplicationViewSchema = z.object({
  id: z.string(),
  ...detailFields,
  stage: ApplicationStageSchema,
  stage_history: z.array(StageEntrySchema),
  applied_at: z.iso.datetime().optional(),
  closed_at: z.iso.datetime().optional(),
  archived_at: z.iso.datetime().optional(),
  documents: z
    .array(ApplicationDocumentLinkSchema)
    .max(APPLICATION_LIMITS.documents)
    .default([]),
  submission: SubmissionSchema.optional(),
  /** Suggestion occasions the owner dismissed (#127), newest last; they die with it. */
  dismissed_suggestions: z.array(z.string().max(200)).max(100).optional(),
  version: z.number().int().min(1),
  created_at: z.iso.datetime(),
  updated_at: z.iso.datetime(),
});
export type ApplicationView = z.infer<typeof ApplicationViewSchema>;

/**
 * What is stored: the view plus what scopes and indexes it. `archived` mirrors
 * `archived_at` because Firestore cannot query for an absent field.
 */
export interface ApplicationRecord extends ApplicationView {
  owner_id: string;
  archived: boolean;
  note_count: number;
}

/**
 * A listing's row. It keeps the figures — the board shows a salary — and drops
 * every free-text field longer than a title, so a list never carries the
 * posting or anything the candidate wrote at length.
 */
export const ApplicationSummarySchema = ApplicationViewSchema.omit({
  posting_text: true,
  compensation: true,
}).extend({
  compensation: CompensationSchema.optional(),
});
export type ApplicationSummary = z.infer<typeof ApplicationSummarySchema>;

export function toApplicationView(record: ApplicationRecord): ApplicationView {
  const {
    owner_id: _owner,
    archived: _archived,
    note_count: _notes,
    ...view
  } = record;
  /* Records written before documents existed (#125) have none. */
  return { ...view, documents: record.documents ?? [] };
}

export function toApplicationSummary(
  record: ApplicationRecord | ApplicationView,
): ApplicationSummary {
  const view =
    'owner_id' in record
      ? toApplicationView(record as ApplicationRecord)
      : record;
  const { posting_text: _posting, compensation, ...rest } = view;
  if (!compensation) return rest;
  const { notes: _notes, offer, ...figures } = compensation;
  const { benefits: _benefits, ...offerFigures } = offer ?? {};
  return {
    ...rest,
    compensation: { ...figures, ...(offer && { offer: offerFigures }) },
  };
}

/* ---- Stage changes: one rule, applied by the server ---------------------- */

export type StageChangeRefusal = 'future' | 'before_creation';

export type StageChangeResult =
  | { ok: true; changed: false }
  | { ok: true; changed: true; next: ApplicationRecord; from: ApplicationStage }
  | { ok: false; reason: StageChangeRefusal };

/** Append, keeping the first entry and the newest `cap - 1` after it. */
function appendCapped(history: StageEntry[], entry: StageEntry): StageEntry[] {
  const next = [...history, entry];
  const cap = APPLICATION_LIMITS.historyCap;
  return next.length <= cap ? next : [next[0], ...next.slice(-(cap - 1))];
}

/**
 * Move an application to `to`, the only way a stage changes.
 *
 * The server stamps the dates insights are computed from, so they are never
 * client-asserted: the first entry to `applied` or later sets `applied_at` (a
 * card dragged from Saved to Interviewing has been applied to), entering a
 * closed stage sets `closed_at`, and leaving one clears it. `at` may be in the
 * past — a rejection logged a week late — but not in the future, and not before
 * the application existed.
 */
export function applyStageChange(
  app: ApplicationRecord,
  to: ApplicationStage,
  at: string | undefined,
  now: Date,
): StageChangeResult {
  const when = at ? new Date(at) : now;
  if (when.getTime() > now.getTime()) return { ok: false, reason: 'future' };
  if (when.getTime() < new Date(app.created_at).getTime()) {
    return { ok: false, reason: 'before_creation' };
  }
  if (to === app.stage) return { ok: true, changed: false };

  const stamp = when.toISOString();
  const { closed_at: _closed, ...open } = app;
  const next: ApplicationRecord = {
    ...(isClosedStage(to) ? { ...app, closed_at: stamp } : open),
    stage: to,
    stage_history: appendCapped(app.stage_history, { stage: to, at: stamp }),
    ...(isAppliedOrLater(to) && !app.applied_at && { applied_at: stamp }),
    version: app.version + 1,
    updated_at: now.toISOString(),
  };
  return { ok: true, changed: true, next, from: app.stage };
}

/**
 * The last pipeline stage an application held — where Reopen returns a closed
 * application to.
 */
export function lastPipelineStage(app: ApplicationView): PipelineStage {
  for (let i = app.stage_history.length - 1; i >= 0; i--) {
    const stage = app.stage_history[i].stage;
    if (!isClosedStage(stage)) return stage as PipelineStage;
  }
  return 'saved';
}

/* ---- Creating and editing ------------------------------------------------- */

export const NewApplicationSchema = z
  .object({ ...detailFields, stage: ApplicationStageSchema.optional() })
  .strict();
export type NewApplication = z.infer<typeof NewApplicationSchema>;

/** The record a new application starts as. */
export function newApplicationRecord(
  input: NewApplication,
  ids: { id: string; owner_id: string },
  now: Date,
): ApplicationRecord {
  const stamp = now.toISOString();
  const { stage = 'saved', ...details } = input;
  return {
    ...details,
    id: ids.id,
    owner_id: ids.owner_id,
    stage,
    stage_history: [{ stage, at: stamp }],
    ...(isAppliedOrLater(stage) && { applied_at: stamp }),
    ...(isClosedStage(stage) && { closed_at: stamp }),
    documents: [],
    archived: false,
    note_count: 0,
    version: 1,
    created_at: stamp,
    updated_at: stamp,
  };
}

/** Optional details may be cleared with `null`; required ones only replaced. */
const clearable = <T extends z.ZodType>(schema: T) =>
  schema.nullable().optional();

/**
 * An edit. The version it was made against travels in `If-Match`, not here —
 * standard HTTP concurrency (RFC 9110), so any client library understands it.
 */
export const ApplicationPatchSchema = z
  .object({
    title: detailFields.title.optional(),
    company: detailFields.company.optional(),
    location: clearable(detailFields.location.unwrap()),
    work_mode: clearable(WorkModeSchema),
    employment_type: clearable(EmploymentTypeSchema),
    posting_url: clearable(HttpsUrlSchema),
    source: clearable(ApplicationSourceSchema),
    posting_text: clearable(detailFields.posting_text.unwrap()),
    deadline: clearable(DateSchema),
    interest: clearable(z.number().int().min(1).max(5)),
    tags: z.array(shortText(32)).max(APPLICATION_LIMITS.tags).optional(),
    compensation: clearable(CompensationSchema),
  })
  .strict();
export type ApplicationPatch = z.infer<typeof ApplicationPatchSchema>;

/** Apply an edit: a value replaces, `null` removes, absence leaves alone. */
export function applyApplicationPatch(
  app: ApplicationRecord,
  patch: ApplicationPatch,
  now: Date,
): ApplicationRecord {
  const next: Record<string, unknown> = { ...app };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    if (value === null) delete next[key];
    else next[key] = value;
  }
  return {
    ...(next as unknown as ApplicationRecord),
    version: app.version + 1,
    updated_at: now.toISOString(),
  };
}

/* ---- The activity log ----------------------------------------------------- */

const activityBase = {
  id: z.string(),
  application_id: z.string(),
  at: z.iso.datetime(),
};

export const ActivityEntrySchema = z.discriminatedUnion('kind', [
  z.object({ ...activityBase, kind: z.literal('created') }),
  z.object({
    ...activityBase,
    kind: z.literal('stage_changed'),
    from: ApplicationStageSchema,
    to: ApplicationStageSchema,
  }),
  z.object({
    ...activityBase,
    kind: z.literal('note'),
    text: z.string(),
    edited_at: z.iso.datetime().optional(),
  }),
  z.object({
    ...activityBase,
    kind: z.enum(['document_linked', 'document_unlinked']),
    document: z.object({ kind: DocumentKindSchema, id: z.string() }),
  }),
  z.object({
    ...activityBase,
    kind: z.literal('submitted'),
    run_id: z.string(),
    cover_letter_id: z.string().optional(),
  }),
  z.object({
    ...activityBase,
    kind: z.enum([
      'interview_scheduled',
      'interview_rescheduled',
      'interview_completed',
      'interview_cancelled',
    ]),
    round_id: z.string(),
    interview_kind: InterviewKindSchema,
  }),
]);
export type ActivityEntry = z.infer<typeof ActivityEntrySchema>;

/** Stored activity carries the owner, so an account eraser finds every entry. */
export type ActivityRecord = ActivityEntry & { owner_id: string };

export function toActivityEntry(record: ActivityRecord): ActivityEntry {
  const { owner_id: _owner, ...entry } = record;
  return entry as ActivityEntry;
}

export const NoteRequestSchema = z
  .object({ text: z.string().trim().min(1).max(APPLICATION_LIMITS.noteLength) })
  .strict();
export type NoteRequest = z.infer<typeof NoteRequestSchema>;

/* ---- HTTP concurrency ----------------------------------------------------- */

/** A strong entity tag for an application version: `"v7"`. */
export const applicationEtag = (version: number): string => `"v${version}"`;

/**
 * The version an `If-Match` header names, or `undefined` when it names none
 * this API issued. A weak tag (`W/"v7"`) is refused: a strong comparison is
 * what a write precondition requires (RFC 9110 §13.1.1).
 */
export function versionFromIfMatch(
  header: string | undefined,
): number | undefined {
  const match = header?.trim().match(/^"v(\d{1,9})"$/);
  return match ? Number(match[1]) : undefined;
}

/* ---- Documents and submission (#125) ------------------------------------- */

export type LinkResult =
  | { ok: true; changed: false }
  | { ok: true; changed: true; next: ApplicationRecord }
  | { ok: false; reason: 'limit' };

/** Link a generated document; linking twice changes nothing. */
export function withDocument(
  app: ApplicationRecord,
  kind: DocumentKind,
  id: string,
  now: Date,
): LinkResult {
  const documents = app.documents ?? [];
  if (documents.some((d) => d.kind === kind && d.id === id)) {
    return { ok: true, changed: false };
  }
  if (documents.length >= APPLICATION_LIMITS.documents) {
    return { ok: false, reason: 'limit' };
  }
  const stamp = now.toISOString();
  return {
    ok: true,
    changed: true,
    next: {
      ...app,
      documents: [...documents, { kind, id, linked_at: stamp }],
      version: app.version + 1,
      updated_at: stamp,
    },
  };
}

/**
 * Remove a link, and clear the submission's reference to that document — a
 * deleted resume must not stay named as the one that was sent.
 */
export function withoutDocument(
  app: ApplicationRecord,
  kind: DocumentKind,
  id: string,
  now: Date,
): ApplicationRecord | null {
  const documents = app.documents ?? [];
  const linked = documents.some((d) => d.kind === kind && d.id === id);
  const sub = app.submission;
  const named =
    sub &&
    ((kind === 'resume' && sub.run_id === id) ||
      (kind === 'cover_letter' && sub.cover_letter_id === id));
  if (!linked && !named) return null;
  const next: ApplicationRecord = {
    ...app,
    documents: documents.filter((d) => !(d.kind === kind && d.id === id)),
    version: app.version + 1,
    updated_at: now.toISOString(),
  };
  if (named && sub) {
    if (kind === 'resume') {
      const { submission: _gone, ...rest } = next;
      return rest;
    }
    const { cover_letter_id: _letter, ...kept } = sub;
    next.submission = kept;
  }
  return next;
}

/** The parts of a stored run an application can be built from. */
export interface RunForApplication {
  job_text?: string;
  name?: string;
  job_spec?: { title: string; company: string };
}

export type FromRunResult =
  | { ok: true; input: NewApplication }
  | { ok: false; reason: 'no_posting' | 'no_company' };

/**
 * An application built from a tailored run: the posted role and company, and
 * the posting itself. A posting that names no company needs one supplied — a
 * placeholder would become the name in every list.
 */
export function applicationFromRun(
  run: RunForApplication,
  company: string | undefined,
  stage: ApplicationStage = 'applied',
): FromRunResult {
  if (!run.job_text || !run.job_spec)
    return { ok: false, reason: 'no_posting' };
  const chosen = (company ?? run.job_spec.company).trim();
  if (!chosen) return { ok: false, reason: 'no_company' };
  const title = (run.job_spec.title || run.name || '').trim().slice(0, 200);
  return {
    ok: true,
    input: {
      title: title || chosen,
      company: chosen.slice(0, 200),
      posting_text: run.job_text.slice(0, APPLICATION_LIMITS.postingLength),
      tags: [],
      stage,
    },
  };
}

export interface SubmissionInput {
  run_id: string;
  cover_letter_id?: string;
  at?: string;
  asked?: { amount: number; currency: string; period: PayPeriod };
  template_id?: string;
  language?: string;
}

export type SubmissionResult =
  | { ok: true; next: ApplicationRecord; stage_from?: ApplicationStage }
  | { ok: false; reason: StageChangeRefusal | 'currency_mismatch' };

/**
 * Record what was sent. A saved application moves to applied; one already at
 * or past applied keeps its stage (recorded after the screening call). The ask
 * becomes the application's asked amount, in the application's own currency.
 */
export function recordSubmission(
  app: ApplicationRecord,
  input: SubmissionInput,
  now: Date,
): SubmissionResult {
  const c = app.compensation;
  if (
    input.asked &&
    c &&
    (c.currency !== input.asked.currency || c.period !== input.asked.period)
  ) {
    return { ok: false, reason: 'currency_mismatch' };
  }
  let next = app;
  let stage_from: ApplicationStage | undefined;
  if (app.stage === 'saved') {
    const moved = applyStageChange(app, 'applied', input.at, now);
    if (!moved.ok) return moved;
    if (moved.changed) {
      next = moved.next;
      stage_from = moved.from;
    }
  } else if (input.at && new Date(input.at).getTime() > now.getTime()) {
    return { ok: false, reason: 'future' };
  }
  for (const [kind, id] of [
    ['resume', input.run_id],
    ['cover_letter', input.cover_letter_id],
  ] as const) {
    if (!id) continue;
    const linked = withDocument(next, kind, id, now);
    if (linked.ok && linked.changed) next = linked.next;
  }
  const stamp = now.toISOString();
  next = {
    ...next,
    submission: {
      at: input.at ?? stamp,
      run_id: input.run_id,
      ...(input.cover_letter_id && { cover_letter_id: input.cover_letter_id }),
      ...(input.template_id && { template_id: input.template_id }),
      ...(input.language && { language: input.language }),
      recorded_at: stamp,
    },
    ...(input.asked && {
      compensation: {
        ...(c ?? {
          currency: input.asked.currency,
          period: input.asked.period,
        }),
        asked: input.asked.amount,
      },
    }),
    version: app.version + 1,
    updated_at: stamp,
  };
  return { ok: true, next, ...(stage_from && { stage_from }) };
}
