import {
  UnauthorizedError,
  type Checkout,
  type CheckoutItem,
  type CoverLetterSummary,
  type CoverLetterView,
  type CreateRunRequest,
  type CreateRunResponse,
  type JobIntakeRequest,
  type JobIntakeResponse,
  type OfferedTemplate,
  type PurchaseView,
  type PutPresentationRequest,
  type ResumeIntakeRequest,
  type ResumeIntakeResponse,
  type ResumePresentation,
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
}

/** The real resume client backed by `fetch`. */
export function createResumeClient(): ResumeClient {
  return {
    listRuns: () => getJson<RunSummary[]>('/runs'),
    getRun: (runId) => getJson<RunView>(`/runs/${runId}`),
    putPresentation: (runId, req) =>
      putJson<ResumePresentation>(`/runs/${runId}/presentation`, req),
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
