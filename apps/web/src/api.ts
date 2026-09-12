import {
  UnauthorizedError,
  type CareerProfile,
  type Checkout,
  type CheckoutItem,
  type CoverLetterSummary,
  type CoverLetterView,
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
} from '@cvgs/core';
import { getIdToken } from './auth.js';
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
}

const BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function authHeaders(): Promise<Record<string, string>> {
  try {
    const token = await getIdToken();
    if (token) return { authorization: `Bearer ${token}` };
  } catch {
    /* fall through to dev owner */
  }
  return { 'x-owner-id': import.meta.env.VITE_DEV_OWNER ?? 'dev-user' };
}

async function jsonRequest<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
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
}

/** The real account client backed by `fetch`. */
export function createAccountClient(): AccountClient {
  return {
    getMe: () => getJson<UserProfile>('/me'),
    updateMe: (input) => patchJson<UserProfile>('/me', input),
    getUsage: () => getJson<UsageView>('/usage'),
  };
}

/**
 * Payments (#25). Checkout returns a provider URL the browser navigates to —
 * approval happens on the provider's own domain, so this app never sees a card
 * number and never becomes a processor of payment data.
 */
export interface BillingClient {
  checkout(item: CheckoutItem): Promise<Checkout>;
  /** Applies an approved checkout on return; resolves with the fresh usage. */
  confirm(reference: string): Promise<{ applied: boolean; usage: UsageView }>;
  cancel(): Promise<{ usage: UsageView }>;
  listPurchases(): Promise<PurchaseView[]>;
}

export function createBillingClient(): BillingClient {
  return {
    checkout: (item) => jsonRequest<Checkout>('/billing/checkout', { item }),
    confirm: (reference) =>
      jsonRequest<{ applied: boolean; usage: UsageView }>('/billing/confirm', {
        reference,
      }),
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
   * The résumé as a PDF, rendered by the product rather than by the reader's
   * printer driver. Unmetered — it makes no model call.
   *
   * Returns the bytes, not a URL. A signed link would be a bearer credential in
   * a query string, and this response is already authorized by the caller's own
   * token.
   */
  exportPdf(runId: string): Promise<Blob>;
  /**
   * The posting one of the caller's own runs was tailored against — the text as
   * it was submitted, plus each requirement and whether the résumé evidences it.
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
    exportPdf: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}/export`, {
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
      if (!res.ok)
        throw new ExportError(`export failed (${res.status})`, 'failed');
      return await res.blob();
    },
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
      const res = await fetch(`${BASE}/career-profile/sources`, {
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
export interface BlankRunClient {
  createBlankRun(): Promise<{ run_id: string }>;
}

export function createBlankRunClient(): BlankRunClient {
  return {
    createBlankRun: () => jsonRequest<{ run_id: string }>('/runs/blank', {}),
  };
}

export interface CoverLetterClient {
  generateCoverLetter(
    runId: string,
    onDelta: (text: string) => void,
  ): Promise<CoverLetterView>;
  listCoverLetters(): Promise<CoverLetterSummary[]>;
  getCoverLetter(id: string): Promise<CoverLetterView>;
}

/** The real cover-letter client backed by `fetch`. */
export function createCoverLetterClient(): CoverLetterClient {
  return {
    generateCoverLetter: async (runId, onDelta) => {
      const res = await fetch(`${BASE}/runs/${runId}/cover-letter`, {
        method: 'POST',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
      let result: CoverLetterView | undefined;
      for await (const frame of parseSse(res.body)) {
        if (frame.event === 'delta') onDelta(frame.data);
        else if (frame.event === 'result') {
          result = JSON.parse(frame.data) as CoverLetterView;
        }
      }
      if (!result) throw new Error('stream ended without a result');
      return result;
    },
    listCoverLetters: () => getJson<CoverLetterSummary[]>('/cover-letters'),
    getCoverLetter: (id) => getJson<CoverLetterView>(`/cover-letters/${id}`),
  };
}

/** The real client backed by `fetch`. */
export function createTailorClient(): TailorClient {
  return {
    intakeResume: (input) => jsonRequest('/intake/resume', input),
    intakeJob: (input) => jsonRequest('/intake/job', input),
    createRun: (req) => jsonRequest('/runs', req),
    getRun: async (runId) => {
      const res = await fetch(`${BASE}/runs/${runId}`, {
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw new Error(`request failed: ${res.status}`);
      return (await res.json()) as RunView;
    },
    submitAnswers: async (runId, req, onDelta, onScore) => {
      const res = await fetch(`${BASE}/runs/${runId}/answers`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(await authHeaders()),
        },
        body: JSON.stringify(req),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
      let result: TailoredResume | undefined;
      for await (const frame of parseSse(res.body)) {
        if (frame.event === 'delta') onDelta(frame.data);
        else if (frame.event === 'result') {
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
    },
  };
}
