import {
  applicationEtag,
  type ActivityEntry,
  type ActivityPage,
  type ApplicationListQuery,
  type ApplicationPage,
  type ApplicationPatch,
  type ApplicationStage,
  type ApplicationSummary,
  type ApplicationView,
  type DocumentKind,
  type DocumentLinkIndexEntry,
  type ImportRunsRequest,
  type InterviewRoundPatch,
  type InterviewRoundView,
  type NewInterviewRound,
  type NewReminder,
  type ReminderPatch,
  type ReminderView,
  type ScheduleItem,
  type UpNext,
  type ImportRunsResult,
  type Insights,
  type InsightsPeriod,
  type NewApplication,
  type SubmissionRequest,
  PaymentDeclinedError,
  type BillingTerm,
  SUPPORTED_RESUME_TYPES,
  UnauthorizedError,
  type CareerProfile,
  type Checkout,
  type CheckoutItem,
  type CoverLetterSummary,
  type CoverLetterEdit,
  type CoverLetterView,
  type LetterNotes,
  type CreateRunRequest,
  type CreateRunResponse,
  type JobIntakeRequest,
  type JobIntakeResponse,
  type OfferedTemplate,
  type AddSourceRequest,
  type ApplyMergeRequest,
  type MergeProposal,
  type PurchaseView,
  type PutCareerProfileRequest,
  type PutPresentationRequest,
  type ResumeIntakeRequest,
  type ResumeIntakeResponse,
  type ResumePresentation,
  type RunJobView,
  type RunSummary,
  type RunView,
  type SubmitAnswersRequest,
  type TailoredResume,
  type UpdateProfileRequest,
  type UsageView,
  type UserProfile,
  type AccountDeletionResponse,
  type LanguageCode,
  type ResumeLanguages,
} from '@cvgs/core';
import { getIdToken } from './auth.js';
import { appCheckHeader } from './app-check.js';
import { parseSse } from './sse.js';

/** The web-side contract the flow depends on (injectable for tests). */
export interface TailorClient {
  intakeResume(input: ResumeIntakeRequest): Promise<ResumeIntakeResponse>;
  intakeJob(input: JobIntakeRequest): Promise<JobIntakeResponse>;
  createRun(req: CreateRunRequest): Promise<CreateRunResponse>;
  submitAnswers(
    runId: string,
    req: SubmitAnswersRequest,
    onDelta: (text: string) => void,
    /**
     * The tailored resume's match, when the stream reports it (#27). Optional
     * so every existing caller and test fake keeps its signature — a client
     * that ignores it behaves exactly as before.
     */
    onScore?: (score: number) => void,
  ): Promise<TailoredResume>;
  getRun(runId: string): Promise<RunView>;
  /**
   * Resume a run whose ANALYSIS failed: analyzed again from what the run
   * stores, answered with the interview like `createRun`.
   */
  retryAnalysis(runId: string): Promise<CreateRunResponse>;
  /**
   * Resume a run whose REWRITE failed: rewritten from the answers the run
   * already holds, streamed like `submitAnswers`.
   */
  retryWrite(
    runId: string,
    onDelta: (text: string) => void,
    onScore?: (score: number) => void,
  ): Promise<TailoredResume>;
}

/**
 * The account asked for this kind of work more often than an hour allows
 * (`429`). Its own class so a screen can say "later" instead of "failed".
 */
/**
 * A run was created and its analysis failed. It carries the run, so the app
 * can offer to retry it, and the report's reference, so the candidate can
 * quote it.
 */
export class RunFailedError extends Error {
  constructor(
    readonly runId: string,
    readonly reference?: string,
    /** The analysis was refused for capacity, not broken: retry shortly. */
    readonly busy = false,
  ) {
    super('analysis failed');
    this.name = 'RunFailedError';
  }
}

/**
 * The server refused to open a checkout for this account (`409`), with the
 * reason it gave — e.g. the plan is already held. Retrying cannot succeed.
 */
export class CheckoutRefusedError extends Error {
  constructor(readonly code: string) {
    super(`checkout refused: ${code}`);
    this.name = 'CheckoutRefusedError';
  }
}

export class TooManyAttemptsError extends Error {
  constructor() {
    super('too many attempts');
    this.name = 'TooManyAttemptsError';
  }
}

const BASE = import.meta.env.VITE_API_BASE_URL ?? '';

/**
 * Where long work goes: model calls, extraction, rendering
 * (`production-capacity`, #98). A separate function with its own instances, so
 * a queue of rewrites cannot slow the reads that paint the app. Unset — or set
 * empty by CI — means the one API serves everything, which it can.
 */
const WORK = import.meta.env.VITE_API_WORK_URL || BASE;

/**
 * The service is at capacity: the model provider (`503 model_busy`) or every
 * instance (a platform `429`, which carries no error of ours). Not a failure of
 * the request — the screen says "busy, try again shortly".
 */
export class ServiceBusyError extends Error {
  constructor() {
    super('the service is busy');
    this.name = 'ServiceBusyError';
  }
}

/**
 * Whether a refusal means busy. Our own 429s carry an `error` (a rate limit, a
 * spent allowance); the platform's, when every instance is full, do not.
 * Reads a clone, so the caller can still read the body.
 */
async function isBusy(res: Response): Promise<boolean> {
  if (res.status !== 429 && res.status !== 503) return false;
  const body = (await res
    .clone()
    .json()
    .catch(() => null)) as { error?: string } | null;
  return res.status === 503 ? body?.error === 'model_busy' : !body?.error;
}

async function authHeaders(): Promise<Record<string, string>> {
  const appCheck = await appCheckHeader();
  try {
    const token = await getIdToken();
    if (token) return { authorization: `Bearer ${token}`, ...appCheck };
  } catch {
    /* fall through to dev owner */
  }
  return {
    'x-owner-id': import.meta.env.VITE_DEV_OWNER ?? 'dev-user',
    ...appCheck,
  };
}

export async function jsonRequest<T>(
  path: string,
  body: unknown,
  base = BASE,
): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (await isBusy(res)) throw new ServiceBusyError();
  if (res.status === 429) throw new TooManyAttemptsError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

async function putJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

async function patchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: await authHeaders() });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

/**
 * Account-scoped reads used by the app shell (#16). Kept separate from
 * `TailorClient` so the tailoring flow's consumers are unaffected.
 */
export interface AccountClient {
  getMe(): Promise<UserProfile>;
  /** Saves the caller's display names (#21); resolves with the updated profile. */
  updateMe(input: UpdateProfileRequest): Promise<UserProfile>;
  getUsage(): Promise<UsageView>;
  /**
   * Deletes the account and everything in it (#28). Final. The server refuses
   * a sign-in older than five minutes with {@link ReauthenticationRequiredError}.
   */
  deleteAccount(): Promise<AccountDeletionResponse>;
  /** A copy of everything held about the account (#28), as the file to save. */
  exportData(): Promise<{ blob: Blob; filename: string }>;
}

/** The server wants a fresh sign-in before an irreversible action (`403`). */
export class ReauthenticationRequiredError extends Error {
  constructor() {
    super('reauthentication required');
    this.name = 'ReauthenticationRequiredError';
  }
}

/** The file name the server chose, from `Content-Disposition`. */
function attachmentName(res: Response, fallback: string): string {
  const header = res.headers.get('content-disposition') ?? '';
  return /filename="([^"]+)"/.exec(header)?.[1] ?? fallback;
}

/** The real account client backed by `fetch`. */
export function createAccountClient(): AccountClient {
  return {
    getMe: () => getJson<UserProfile>('/me'),
    updateMe: (input) => patchJson<UserProfile>('/me', input),
    getUsage: () => getJson<UsageView>('/usage'),
    deleteAccount: async () => {
      const res = await fetch(`${BASE}/me`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 403) throw new ReauthenticationRequiredError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as AccountDeletionResponse;
    },
    exportData: async () => {
      const res = await fetch(`${BASE}/me/export`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 429) throw new TooManyAttemptsError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return {
        blob: await res.blob(),
        filename: attachmentName(res, 'resumegraph-data.json'),
      };
    },
  };
}

/**
 * Payments (#25). Checkout returns a provider URL the browser navigates to —
 * approval happens on the provider's own domain, so this app never sees a card
 * number and never becomes a processor of payment data.
 */
export interface BillingClient {
  checkout(item: CheckoutItem): Promise<Checkout>;
  /**
   * Applies an approved checkout on return; resolves with the fresh usage.
   * `change: 'term'` confirms a billing-term switch rather than a purchase.
   */
  confirm(
    reference: string,
    change?: 'term',
  ): Promise<{ applied: boolean; usage: UsageView }>;
  /**
   * Moves the held subscription onto another term. Answers with the provider's
   * approval page, or — when no approval is needed — the already-updated usage.
   */
  switchTerm(
    term: BillingTerm,
  ): Promise<{ approval_url?: string; usage?: UsageView }>;
  cancel(): Promise<{ usage: UsageView }>;
  listPurchases(): Promise<PurchaseView[]>;
}

export function createBillingClient(): BillingClient {
  return {
    checkout: async (item) => {
      const res = await fetch(`${BASE}/billing/checkout`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ item }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 409) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new CheckoutRefusedError(body?.error ?? 'conflict');
      }
      if (await isBusy(res)) throw new ServiceBusyError();
      if (res.status === 429) throw new TooManyAttemptsError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as Checkout;
    },
    confirm: async (reference, change) => {
      const res = await fetch(`${BASE}/billing/confirm`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(change ? { reference, change } : { reference }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      // The funding source was refused; the caller offers another one.
      if (res.status === 402) throw new PaymentDeclinedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as { applied: boolean; usage: UsageView };
    },
    switchTerm: (term) =>
      jsonRequest<{ approval_url?: string; usage?: UsageView }>(
        '/billing/switch',
        { term },
      ),
    cancel: () => jsonRequest<{ usage: UsageView }>('/billing/cancel', {}),
    listPurchases: async () =>
      (await getJson<{ purchases: PurchaseView[] }>('/billing/purchases'))
        .purchases,
  };
}

/**
 * Reads for the resume library (#17): the owner-scoped list of saved runs and a
 * single run's detail. Separate interface so existing `TailorClient` consumers
 * are unaffected.
 */
export interface ResumeClient {
  listRuns(): Promise<RunSummary[]>;
  getRun(runId: string): Promise<RunView>;
  /**
   * Stores how the owner chose to present a finished run (#29): template plus
   * their own text corrections. Unmetered and LLM-free — it re-presents a resume
   * the run already paid for.
   */
  putPresentation(
    runId: string,
    req: PutPresentationRequest,
  ): Promise<ResumePresentation>;
  /**
   * The resume as a PDF, rendered by the product rather than by the reader's
   * printer driver. Unmetered — it makes no model call.
   *
   * Returns the bytes, not a URL. A signed link would be a bearer credential in
   * a query string, and this response is already authorized by the caller's own
   * token.
   */
  exportPdf(runId: string): Promise<Blob>;
  /**
   * The posting one of the caller's own runs was tailored against — the text as
   * it was submitted, plus each requirement and whether the resume evidences it.
   *
   * A read of its own rather than a field on `getRun`: a posting is unbounded
   * free text, and the preview, the editor and the interview all fetch the run.
   * Unmetered and LLM-free — every part of it is already stored.
   *
   * Rejects with {@link NoPostingError} for a document started from a blank
   * page, which has no posting to show.
   */
  getRunJob(runId: string): Promise<RunJobView>;
  /** Hard-delete one of the caller's own documents, and its cover letters. */
  deleteRun(runId: string): Promise<void>;
  /**
   * Title one of the caller's own documents. Unmetered and LLM-free — naming is
   * typing.
   *
   * An empty name CLEARS it, returning the document to the title its origin
   * implies. Resolves with the name now stored, or `null` when there is none,
   * so a caller can render the result without deciding what it sent meant.
   */
  renameRun(runId: string, name: string): Promise<string | null>;
  /**
   * Archive one of the caller's documents, or restore it. Resolves with when
   * it was archived, or `null` once restored.
   */
  archiveRun(runId: string, archived: boolean): Promise<string | null>;
}

/**
 * There is no posting to show for this document.
 *
 * Its own type rather than a bare 404, because the view that catches it has a
 * sentence to write about it: a document started from a blank page was never
 * tailored against anything, which is not a failure to report.
 */
export class NoPostingError extends Error {
  constructor() {
    super('this document has no job posting');
    this.name = 'NoPostingError';
  }
}

/**
 * Why an export failed, as far as the UI needs to distinguish.
 *
 * `unavailable` and `failed` both mean "try the browser's print instead", which
 * is why they are one shape with a flag rather than two error types: the menu
 * makes one decision from it.
 */
export class ExportError extends Error {
  constructor(
    message: string,
    readonly reason: 'not_entitled' | 'unavailable' | 'failed',
  ) {
    super(message);
    this.name = 'ExportError';
  }
}

/**
 * A document as a file, from the route that renders it.
 *
 * One function for every export, because the failures are the same failures:
 * the plan may not include it, the renderer may be unreachable, and anything
 * else is a failure the caller must not present as a file.
 */
async function exportedPdf(path: string): Promise<Blob> {
  const res = await fetch(`${WORK}${path}`, {
    method: 'POST',
    headers: await authHeaders(),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 403) {
    throw new ExportError(
      'export is not included in this plan',
      'not_entitled',
    );
  }
  if (res.status === 503) {
    throw new ExportError('the renderer is not available', 'unavailable');
  }
  if (!res.ok) throw new ExportError(`export failed (${res.status})`, 'failed');
  return await res.blob();
}

/**
 * Translating a resume (#100). Its own client rather than two more members of
 * `ResumeClient`: every screen that reads resumes would otherwise have to fake
 * a capability only the preview uses.
 */
export interface TranslationClient {
  /** Each language's standing against the resume as it is now. */
  getLanguages(runId: string): Promise<ResumeLanguages>;
  /**
   * Make the resume in `language` the main one. Free when that language is
   * saved for the current content; otherwise it translates, and rejects with
   * {@link TranslationQuotaError} when the month's translations are spent.
   */
  switchLanguage(
    runId: string,
    language: LanguageCode,
  ): Promise<ResumeLanguages>;
}

/** The month's translations are spent (`402`). */
export class TranslationQuotaError extends Error {
  constructor() {
    super('translation allowance spent');
    this.name = 'TranslationQuotaError';
  }
}

export function createTranslationClient(): TranslationClient {
  return {
    getLanguages: (runId) =>
      getJson<ResumeLanguages>(`/runs/${runId}/languages`),
    switchLanguage: async (runId, language) => {
      // Long work: a translation is a model call.
      const res = await fetch(`${WORK}/runs/${runId}/language`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ language }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 402) throw new TranslationQuotaError();
      if (await isBusy(res)) throw new ServiceBusyError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as ResumeLanguages;
    },
  };
}

/** The real resume client backed by `fetch`. */
export function createResumeClient(): ResumeClient {
  return {
    listRuns: () => getJson<RunSummary[]>('/runs'),
    getRun: (runId) => getJson<RunView>(`/runs/${runId}`),
    getRunJob: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}/job`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      /*
       * 404 is BOTH "no such run" and "this document has no posting", and the
       * API keeps them indistinguishable on purpose — telling them apart would
       * disclose that somebody else's run exists. The caller only ever asks for
       * a posting it has reason to believe is there, so one error covers both.
       */
      if (res.status === 404) throw new NoPostingError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as RunJobView;
    },
    deleteRun: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`delete failed: ${res.status}`);
    },
    putPresentation: (runId, req) =>
      putJson<ResumePresentation>(`/runs/${runId}/presentation`, req),
    renameRun: async (runId, name) =>
      (await putJson<{ name: string | null }>(`/runs/${runId}/name`, { name }))
        .name,
    archiveRun: async (runId, archived) =>
      (
        await putJson<{ archived_at: string | null }>(
          `/runs/${runId}/archive`,
          { archived },
        )
      ).archived_at,
    exportPdf: (runId) => exportedPdf(`/runs/${runId}/export`),
  };
}

/**
 * The candidate's career record (`career-profile-core`, #39).
 *
 * Two responses are VALUES here rather than errors, because both are ordinary
 * states of a record that more than one surface writes:
 *
 * - **404 → `null`.** A candidate who has never built a record is the normal
 *   first-run case, and the Career profile screen has to tell it from a record
 *   that exists and says nothing.
 * - **409 → a conflict result.** The record moved on between the read and the
 *   write. The caller re-reads and decides; it is not a failure to report.
 */
export type CareerProfileWriteResult =
  | { ok: true; profile: CareerProfile }
  | { ok: false; reason: 'conflict'; currentVersion: number };

/**
 * Adding a source can be refused for a reason the candidate can act on.
 *
 * `created` is the FIRST source: with no record there is nothing to merge
 * against, so the resume becomes the record outright and there is no proposal to
 * review. Distinguished from `proposal` rather than collapsed into it, because
 * the two mean different things on screen — one is "here is your career profile",
 * the other is "here is what would change".
 */
export type AddSourceResult =
  | { ok: true; proposal: MergeProposal }
  | { ok: true; created: CareerProfile }
  | { ok: false; reason: 'quota_exceeded' | 'no_career_profile' | 'failed' };

export interface CareerProfileClient {
  /** The caller's record, or null when they have never built one. */
  getCareerProfile(): Promise<CareerProfile | null>;
  putCareerProfile(
    req: PutCareerProfileRequest,
  ): Promise<CareerProfileWriteResult>;
  /** Hard-deletes the record. The account, its runs and its documents remain. */
  deleteCareerProfile(): Promise<void>;

  /**
   * Fold a document or a previous resume into the record (#41).
   *
   * Returns a **proposal**, not a result: the record is unchanged until the
   * candidate applies it. Metered against the career-record allowance.
   */
  addSource(input: AddSourceRequest): Promise<AddSourceResult>;
  applyMerge(mergeId: string, req: ApplyMergeRequest): Promise<CareerProfile>;
  discardMerge(mergeId: string): Promise<void>;
}

export function createCareerProfileClient(): CareerProfileClient {
  return {
    getCareerProfile: async () => {
      const res = await fetch(`${BASE}/career-profile`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as CareerProfile;
    },

    putCareerProfile: async (req) => {
      const res = await fetch(`${BASE}/career-profile`, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(req),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 409) {
        const body = (await res.json()) as { current_version: number };
        return {
          ok: false,
          reason: 'conflict',
          currentVersion: body.current_version,
        };
      }
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return { ok: true, profile: (await res.json()) as CareerProfile };
    },

    deleteCareerProfile: async () => {
      const res = await fetch(`${BASE}/career-profile`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
    },

    addSource: async (input) => {
      const res = await fetch(`${WORK}/career-profile/sources`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(input),
      });
      if (res.status === 401) throw new UnauthorizedError();
      // Both are states the screen has something specific to say about, so
      // neither arrives as a generic failure.
      if (res.status === 402) return { ok: false, reason: 'quota_exceeded' };
      if (res.status === 409) return { ok: false, reason: 'no_career_profile' };
      if (!res.ok) return { ok: false, reason: 'failed' };
      // 201 is the first source: the record was created, not proposed.
      if (res.status === 201) {
        return { ok: true, created: (await res.json()) as CareerProfile };
      }
      return { ok: true, proposal: (await res.json()) as MergeProposal };
    },

    applyMerge: (mergeId, req) =>
      jsonRequest<CareerProfile>(
        `/career-profile/merges/${mergeId}/apply`,
        req,
      ),

    discardMerge: async (mergeId) => {
      const res = await fetch(`${BASE}/career-profile/merges/${mergeId}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
    },
  };
}

/**
 * The templates the editor may offer (#31).
 *
 * Not owner-scoped: this describes the product, so the response is the same for
 * every caller and carries no personal data.
 */
export interface TemplateClient {
  listTemplates(): Promise<OfferedTemplate[]>;
}

export function createTemplateClient(): TemplateClient {
  return {
    listTemplates: async () =>
      (await getJson<{ templates: OfferedTemplate[] }>('/templates')).templates,
  };
}

/**
 * Cover-letter generation + reads (#18). Generation is a billable, metered,
 * SSE-streamed endpoint mirroring the writer.
 */
/** Starting a document from scratch: no posting, no model call, no allowance. */
/**
 * Why an import could not be done, as far as the dialog needs to distinguish.
 *
 * Each of these gets a DIFFERENT sentence, because each has a different thing
 * the candidate can do next: choose another file, wait for the month to turn,
 * or simply try again. A single "import failed" would be true and useless.
 */
export class ImportError extends Error {
  constructor(
    message: string,
    readonly reason:
      'unsupported' | 'too_large' | 'unreadable' | 'quota_exceeded' | 'failed',
  ) {
    super(message);
    this.name = 'ImportError';
  }
}

/**
 * The fewest characters a file must yield before it is worth a model call.
 *
 * A scanned or image-only PDF extracts to almost nothing, and sending that to
 * the structurer spends the candidate's allowance to produce an empty resume
 * that looks like the feature is broken. Checked in the CLIENT, before the
 * billable call — the server cannot tell "a very short resume" from "a scan"
 * any better, and this way the refusal is free.
 */
export const MIN_IMPORT_CHARS = 120;

export interface BlankRunClient {
  createBlankRun(): Promise<{ run_id: string }>;
  /**
   * Build a document from a resume the candidate already has: extract the file,
   * then structure it. Two calls because the first one already exists and does
   * the file handling and the storage — see `POST /intake/resume`.
   *
   * Billable: the structuring step consumes a source addition.
   */
  importResume(file: File): Promise<{ run_id: string }>;
}

async function fileToBase64(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

export function createBlankRunClient(): BlankRunClient {
  return {
    createBlankRun: () => jsonRequest<{ run_id: string }>('/runs/blank', {}),
    importResume: async (file) => {
      const contentType = SUPPORTED_RESUME_TYPES.find((t) => t === file.type);
      if (!contentType) {
        throw new ImportError(`unsupported type: ${file.type}`, 'unsupported');
      }

      const intake = await fetch(`${WORK}/intake/resume`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({
          content_type: contentType,
          filename: file.name,
          data: await fileToBase64(file),
        }),
      });
      if (intake.status === 401) throw new UnauthorizedError();
      if (intake.status === 413)
        throw new ImportError('file too large', 'too_large');
      if (intake.status === 415)
        throw new ImportError('unsupported file', 'unsupported');
      if (!intake.ok) throw new ImportError('extraction failed', 'failed');
      const { resume_text } = (await intake.json()) as ResumeIntakeResponse;

      /* Refused here rather than sent on: a scan yields a handful of characters
         and would spend an allowance to produce an empty resume. */
      if (resume_text.trim().length < MIN_IMPORT_CHARS) {
        throw new ImportError('too little text to read', 'unreadable');
      }

      const res = await fetch(`${WORK}/runs/import`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify({ resume_text }),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (res.status === 429)
        throw new ImportError('allowance spent', 'quota_exceeded');
      if (!res.ok)
        throw new ImportError(`import failed (${res.status})`, 'failed');
      return (await res.json()) as { run_id: string };
    },
  };
}

export interface CoverLetterClient {
  /** From a tailored resume; `notes` steer it without grounding it. */
  generateCoverLetter(
    runId: string,
    onDelta: (text: string) => void,
    notes?: LetterNotes,
  ): Promise<CoverLetterView>;
  /**
   * From a pasted posting, grounded in the career profile. Rejects with
   * {@link NoCareerProfileError} when there is no profile to ground it in.
   */
  generateFromPosting(
    jobText: string,
    onDelta: (text: string) => void,
    notes?: LetterNotes,
  ): Promise<CoverLetterView>;
  listCoverLetters(): Promise<CoverLetterSummary[]>;
  getCoverLetter(id: string): Promise<CoverLetterView>;
  /** Archive or restore; resolves with when it was archived, or `null`. */
  archiveCoverLetter(id: string, archived: boolean): Promise<string | null>;
  /**
   * The candidate's own wording, and the date the letter is printed with.
   * Typing rather than writing: unmetered, and repeatable as often as they
   * like.
   */
  updateCoverLetter(
    id: string,
    edit: CoverLetterEdit,
  ): Promise<CoverLetterView>;
  /** Delete one letter; its resume is untouched. */
  deleteCoverLetter(id: string): Promise<void>;
  /**
   * The letter as a PDF, rendered by the service that renders resumes.
   * Rejects with {@link ExportError} when the plan does not include exporting.
   */
  exportCoverLetterPdf(id: string): Promise<Blob>;
}

/** There is no career profile to ground a letter from a posting in. */
export class NoCareerProfileError extends Error {
  constructor() {
    super('no career profile');
    this.name = 'NoCareerProfileError';
  }
}

/** Posts, then reads the letter stream: deltas as they come, then the letter. */
async function streamLetter(
  path: string,
  body: unknown,
  onDelta: (text: string) => void,
): Promise<CoverLetterView> {
  const res = await fetch(`${WORK}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (res.status === 409) throw new NoCareerProfileError();
  if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
  let result: CoverLetterView | undefined;
  for await (const frame of parseSse(res.body)) {
    if (frame.event === 'delta') onDelta(frame.data);
    else if (frame.event === 'result') {
      result = JSON.parse(frame.data) as CoverLetterView;
    } else if (frame.event === 'error') {
      throw new Error('the letter could not be written');
    }
  }
  if (!result) throw new Error('stream ended without a result');
  return result;
}

/** The real cover-letter client backed by `fetch`. */
export function createCoverLetterClient(): CoverLetterClient {
  return {
    generateCoverLetter: (runId, onDelta, notes) =>
      streamLetter(
        `/runs/${runId}/cover-letter`,
        notes ? { notes } : {},
        onDelta,
      ),
    generateFromPosting: (jobText, onDelta, notes) =>
      streamLetter(
        '/cover-letters',
        { job_text: jobText, ...(notes && { notes }) },
        onDelta,
      ),
    listCoverLetters: () => getJson<CoverLetterSummary[]>('/cover-letters'),
    getCoverLetter: (id) => getJson<CoverLetterView>(`/cover-letters/${id}`),
    exportCoverLetterPdf: (id) => exportedPdf(`/cover-letters/${id}/export`),
    updateCoverLetter: (id, edit) =>
      patchJson<CoverLetterView>(`/cover-letters/${id}`, edit),
    archiveCoverLetter: async (id, archived) =>
      (
        await putJson<{ archived_at: string | null }>(
          `/cover-letters/${id}/archive`,
          { archived },
        )
      ).archived_at,
    deleteCoverLetter: async (id) => {
      const res = await fetch(`${BASE}/cover-letters/${id}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`delete failed: ${res.status}`);
    },
  };
}

/** A streamed rewrite, read to its result — the answers route and a retry alike. */
async function readRewrite(
  res: Response,
  onDelta: (text: string) => void,
  onScore?: (score: number) => void,
): Promise<TailoredResume> {
  if (res.status === 401) throw new UnauthorizedError();
  if (await isBusy(res)) throw new ServiceBusyError();
  if (res.status === 429) throw new TooManyAttemptsError();
  if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
  let result: TailoredResume | undefined;
  for await (const frame of parseSse(res.body)) {
    if (frame.event === 'delta') onDelta(frame.data);
    else if (frame.event === 'error' && frame.data === 'model_busy') {
      throw new ServiceBusyError();
    } else if (frame.event === 'result') {
      result = JSON.parse(frame.data) as TailoredResume;
    } else if (frame.event === 'score') {
      // The tailored resume's match (#27), sent after the result. An
      // unparseable value is dropped rather than shown as NaN — a wrong
      // number is worse than no number.
      const score = Number(frame.data);
      if (Number.isFinite(score)) onScore?.(score);
    }
  }
  if (!result) throw new Error('stream ended without a result');
  return result;
}

/** The real client backed by `fetch`. */
export function createTailorClient(): TailorClient {
  return {
    intakeResume: (input) => jsonRequest('/intake/resume', input, WORK),
    intakeJob: (input) => jsonRequest('/intake/job', input),
    createRun: async (req) => {
      const res = await fetch(`${WORK}/runs`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(req),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!(await isBusy(res)) && res.status === 429) {
        throw new TooManyAttemptsError();
      }
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
          run_id?: string;
          reference?: string;
        } | null;
        if (body?.run_id) {
          throw new RunFailedError(
            body.run_id,
            body.reference,
            body.error === 'model_busy',
          );
        }
        if (res.status === 429 || res.status === 503) {
          throw new ServiceBusyError();
        }
        throw new Error(`request failed: ${res.status}`);
      }
      return (await res.json()) as CreateRunResponse;
    },
    getRun: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as RunView;
    },
    submitAnswers: async (runId, req, onDelta, onScore) =>
      readRewrite(
        await fetch(`${WORK}/runs/${runId}/answers`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            ...(await authHeaders()),
          },
          body: JSON.stringify(req),
        }),
        onDelta,
        onScore,
      ),
    retryAnalysis: (runId) => jsonRequest(`/runs/${runId}/retry`, {}, WORK),
    retryWrite: async (runId, onDelta, onScore) =>
      readRewrite(
        await fetch(`${WORK}/runs/${runId}/retry`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            ...(await authHeaders()),
          },
          body: '{}',
        }),
        onDelta,
        onScore,
      ),
  };
}

/**
 * The job applications the candidate tracks (`job-applications`, #122).
 *
 * Edits carry the version they were made against as `If-Match`; a refusal
 * because the application changed elsewhere is an {@link ApplicationConflictError}
 * carrying the current version, so the page can reload and keep what was typed.
 */
export interface ApplicationClient {
  list(
    query?: Partial<
      Pick<ApplicationListQuery, 'archived' | 'limit' | 'cursor'>
    >,
  ): Promise<ApplicationPage>;
  /** Null when there is no such application (or it is someone else's). */
  get(id: string): Promise<ApplicationView | null>;
  create(input: NewApplication): Promise<ApplicationView>;
  update(
    id: string,
    version: number,
    patch: ApplicationPatch,
  ): Promise<ApplicationView>;
  moveStage(
    id: string,
    stage: ApplicationStage,
    at?: string,
  ): Promise<ApplicationView>;
  archive(id: string, archived: boolean): Promise<ApplicationSummary>;
  remove(id: string): Promise<void>;
  activity(id: string, cursor?: string): Promise<ActivityPage>;
  addNote(id: string, text: string): Promise<ActivityEntry>;
  editNote(id: string, noteId: string, text: string): Promise<ActivityEntry>;
  removeNote(id: string, noteId: string): Promise<void>;
  /** Track a tailored run; answers the application already holding it, if any. */
  trackRun(
    runId: string,
    options?: { company?: string; stage?: ApplicationStage },
  ): Promise<ApplicationView>;
  importRuns(request: ImportRunsRequest): Promise<ImportRunsResult>;
  /** Which application holds each library document, for the library's chips. */
  documentLinks(): Promise<DocumentLinkIndexEntry[]>;
  linkDocument(
    id: string,
    kind: DocumentKind,
    documentId: string,
  ): Promise<ApplicationView>;
  unlinkDocument(
    id: string,
    kind: DocumentKind,
    documentId: string,
  ): Promise<ApplicationView>;
  recordSubmission(
    id: string,
    submission: SubmissionRequest,
  ): Promise<ApplicationView>;
  clearSubmission(id: string): Promise<ApplicationView>;
  /** An application's interview rounds, soonest first (#126). */
  listRounds(id: string): Promise<InterviewRoundView[]>;
  scheduleRound(
    id: string,
    round: NewInterviewRound,
  ): Promise<InterviewRoundView>;
  updateRound(
    roundId: string,
    version: number,
    patch: InterviewRoundPatch,
  ): Promise<InterviewRoundView>;
  removeRound(roundId: string): Promise<void>;
  /** The round as an iCalendar file, built on request. */
  roundCalendarFile(roundId: string): Promise<Blob>;
  /** Rounds and deadlines across active applications in `[from, to)`. */
  schedule(from: string, to: string): Promise<ScheduleItem[]>;
  /** Open reminders, or every reminder on one application (#127). */
  listReminders(applicationId?: string): Promise<ReminderView[]>;
  createReminder(reminder: NewReminder): Promise<ReminderView>;
  updateReminder(
    id: string,
    version: number,
    patch: ReminderPatch,
  ): Promise<ReminderView>;
  completeReminder(id: string, done: boolean): Promise<ReminderView>;
  snoozeReminder(
    id: string,
    days: 1 | 3 | 7,
    timeZone: string,
  ): Promise<ReminderView>;
  removeReminder(id: string): Promise<void>;
  upNext(timeZone: string): Promise<UpNext>;
  acceptSuggestion(
    key: string,
    timeZone: string,
    title?: string,
  ): Promise<SuggestionOutcome>;
  dismissSuggestion(key: string): Promise<void>;
  /** The job search's measures for a period, in the reader's zone and week (#128). */
  insights(
    period: InsightsPeriod,
    timeZone: string,
    weekStart: number,
  ): Promise<Insights>;
}

/** What accepting a suggestion did: a reminder, a page to open, or a move. */
export type SuggestionOutcome =
  | { action: 'reminder'; reminder: ReminderView }
  | { action: 'open'; application_id: string; tab: 'documents' | 'interviews' }
  | { action: 'moved'; application: ApplicationView };

/** The application changed since it was read; `version` is the current one. */
export class ApplicationConflictError extends Error {
  constructor(readonly version: number) {
    super('the application changed since it was read');
    this.name = 'ApplicationConflictError';
  }
}

/** An account or application cap was reached. */
export class ApplicationLimitReachedError extends Error {
  constructor(
    readonly limit:
      'applications' | 'notes' | 'documents' | 'interviews' | 'reminders',
  ) {
    super(`limit reached: ${limit}`);
    this.name = 'ApplicationLimitReachedError';
  }
}

export class ApplicationNotFoundError extends Error {
  constructor() {
    super('application not found');
    this.name = 'ApplicationNotFoundError';
  }
}

/** The server refused the request for a named reason (`no_company`, `currency_mismatch`, …). */
export class ApplicationRefusedError extends Error {
  constructor(readonly reason: string) {
    super(`refused: ${reason}`);
    this.name = 'ApplicationRefusedError';
  }
}

export function createApplicationClient(base = BASE): ApplicationClient {
  async function call(
    method: string,
    path: string,
    body?: unknown,
    headers: Record<string, string> = {},
  ): Promise<Response> {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(await authHeaders()),
        ...headers,
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    if (res.ok) return res;
    if (res.status === 401) throw new UnauthorizedError();
    if (res.status === 404) throw new ApplicationNotFoundError();
    if (res.status === 412) {
      const { version } = (await res.json()) as { version: number };
      throw new ApplicationConflictError(version);
    }
    if (res.status === 409) {
      const { limit } = (await res.json()) as {
        limit: ApplicationLimitReachedError['limit'];
      };
      throw new ApplicationLimitReachedError(limit);
    }
    if (res.status === 400) {
      const body = (await res.json().catch(() => ({}))) as {
        error?: string;
        reason?: string;
      };
      throw new ApplicationRefusedError(
        body.reason ?? body.error ?? 'invalid_request',
      );
    }
    if (res.status === 429) throw new TooManyAttemptsError();
    throw new Error(`request failed: ${res.status}`);
  }
  const json = async <T>(res: Promise<Response>) =>
    (await (await res).json()) as T;
  const path = (id: string) => `/applications/${encodeURIComponent(id)}`;

  return {
    list: (query = {}) => {
      const params = new URLSearchParams();
      if (query.archived) params.set('archived', 'true');
      if (query.limit) params.set('limit', String(query.limit));
      if (query.cursor) params.set('cursor', query.cursor);
      const qs = params.toString();
      return json(call('GET', `/applications${qs ? `?${qs}` : ''}`));
    },
    get: async (id) => {
      try {
        return await json<ApplicationView>(call('GET', path(id)));
      } catch (error) {
        if (error instanceof ApplicationNotFoundError) return null;
        throw error;
      }
    },
    create: (input) => json(call('POST', '/applications', input)),
    update: (id, version, patch) =>
      json(
        call('PATCH', path(id), patch, {
          'if-match': applicationEtag(version),
        }),
      ),
    moveStage: (id, stage, at) =>
      json(call('PUT', `${path(id)}/stage`, { stage, ...(at && { at }) })),
    archive: (id, archived) =>
      json(call('PUT', `${path(id)}/archive`, { archived })),
    remove: async (id) => {
      await call('DELETE', path(id));
    },
    activity: (id, cursor) =>
      json(
        call(
          'GET',
          `${path(id)}/activity${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`,
        ),
      ),
    addNote: (id, text) => json(call('POST', `${path(id)}/notes`, { text })),
    editNote: (id, noteId, text) =>
      json(
        call('PATCH', `${path(id)}/notes/${encodeURIComponent(noteId)}`, {
          text,
        }),
      ),
    removeNote: async (id, noteId) => {
      await call('DELETE', `${path(id)}/notes/${encodeURIComponent(noteId)}`);
    },
    trackRun: (runId, options = {}) =>
      json(call('POST', '/applications', { from_run_id: runId, ...options })),
    importRuns: (request) =>
      json(call('POST', '/applications/import', request)),
    documentLinks: () => json(call('GET', '/applications/document-links')),
    linkDocument: (id, kind, documentId) =>
      json(call('PUT', `${path(id)}/documents`, { kind, id: documentId })),
    unlinkDocument: (id, kind, documentId) =>
      json(
        call(
          'DELETE',
          `${path(id)}/documents/${kind}/${encodeURIComponent(documentId)}`,
        ),
      ),
    recordSubmission: (id, submission) =>
      json(call('PUT', `${path(id)}/submission`, submission)),
    clearSubmission: (id) => json(call('DELETE', `${path(id)}/submission`)),
    listRounds: (id) => json(call('GET', `${path(id)}/interviews`)),
    scheduleRound: (id, round) =>
      json(call('POST', `${path(id)}/interviews`, round)),
    updateRound: (roundId, version, patch) =>
      json(
        call('PATCH', `/interviews/${encodeURIComponent(roundId)}`, patch, {
          'if-match': applicationEtag(version),
        }),
      ),
    removeRound: async (roundId) => {
      await call('DELETE', `/interviews/${encodeURIComponent(roundId)}`);
    },
    roundCalendarFile: async (roundId) =>
      (
        await call('GET', `/interviews/${encodeURIComponent(roundId)}/ics`)
      ).blob(),
    schedule: async (from, to) => {
      const qs = new URLSearchParams({ from, to }).toString();
      return (
        await json<{ items: ScheduleItem[] }>(call('GET', `/schedule?${qs}`))
      ).items;
    },
    listReminders: (applicationId) =>
      json(
        call(
          'GET',
          `/reminders${applicationId ? `?application_id=${encodeURIComponent(applicationId)}` : ''}`,
        ),
      ),
    createReminder: (reminder) => json(call('POST', '/reminders', reminder)),
    updateReminder: (id, version, patch) =>
      json(
        call('PATCH', `/reminders/${encodeURIComponent(id)}`, patch, {
          'if-match': applicationEtag(version),
        }),
      ),
    completeReminder: (id, done) =>
      json(
        call(
          'POST',
          `/reminders/${encodeURIComponent(id)}/${done ? 'done' : 'reopen'}`,
        ),
      ),
    snoozeReminder: (id, days, timeZone) =>
      json(
        call('POST', `/reminders/${encodeURIComponent(id)}/snooze`, {
          days,
          time_zone: timeZone,
        }),
      ),
    removeReminder: async (id) => {
      await call('DELETE', `/reminders/${encodeURIComponent(id)}`);
    },
    upNext: (timeZone) =>
      json(call('GET', `/up-next?tz=${encodeURIComponent(timeZone)}`)),
    acceptSuggestion: (key, timeZone, title) =>
      json(
        call('POST', '/suggestions/accept', {
          key,
          time_zone: timeZone,
          ...(title && { title }),
        }),
      ),
    dismissSuggestion: async (key) => {
      await call('POST', '/suggestions/dismiss', { key });
    },
    insights: (period, timeZone, weekStart) =>
      json(
        call(
          'GET',
          `/insights?${new URLSearchParams({ period, tz: timeZone, week_start: String(weekStart) }).toString()}`,
        ),
      ),
  };
}
