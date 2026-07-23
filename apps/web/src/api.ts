import {
  UnauthorizedError,
  type CreateRunRequest,
  type CreateRunResponse,
  type JobIntakeRequest,
  type JobIntakeResponse,
  type ResumeIntakeRequest,
  type ResumeIntakeResponse,
  type RunView,
  type SubmitAnswersRequest,
  type TailoredResume,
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
    submitAnswers: async (runId, req, onDelta) => {
      const res = await fetch(`${BASE}/runs/${runId}/answers`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...(await authHeaders()) },
        body: JSON.stringify(req),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
      let result: TailoredResume | undefined;
      for await (const frame of parseSse(res.body)) {
        if (frame.event === 'delta') onDelta(frame.data);
        else if (frame.event === 'result') {
          result = JSON.parse(frame.data) as TailoredResume;
        }
      }
      if (!result) throw new Error('stream ended without a result');
      return result;
    },
  };
}
