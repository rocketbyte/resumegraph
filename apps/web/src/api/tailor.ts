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
} from '@resumegraph/core';
import { parseSse } from '../sse.js';
import {
  TooManyAttemptsError,
  retryAfterS,
  BASE,
  WORK,
  ServiceBusyError,
  isBusy,
  authHeaders,
  jsonRequest,
} from './http.js';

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
    /** The draft streamed so far was rejected: the next text starts over. */
    onRestart?: () => void,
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
    onRestart?: () => void,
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

/** A streamed rewrite, read to its result — the answers route and a retry alike. */
async function readRewrite(
  res: Response,
  onDelta: (text: string) => void,
  onScore?: (score: number) => void,
  onRestart?: () => void,
): Promise<TailoredResume> {
  if (res.status === 401) throw new UnauthorizedError();
  if (await isBusy(res)) throw new ServiceBusyError();
  if (res.status === 429) throw new TooManyAttemptsError(retryAfterS(res));
  if (!res.ok || !res.body) throw new Error(`stream failed: ${res.status}`);
  let result: TailoredResume | undefined;
  for await (const frame of parseSse(res.body)) {
    if (frame.event === 'delta') onDelta(frame.data);
    else if (frame.event === 'restart') onRestart?.();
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
        throw new TooManyAttemptsError(retryAfterS(res));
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
    submitAnswers: async (runId, req, onDelta, onScore, onRestart) =>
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
        onRestart,
      ),
    retryAnalysis: (runId) => jsonRequest(`/runs/${runId}/retry`, {}, WORK),
    retryWrite: async (runId, onDelta, onScore, onRestart) =>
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
        onRestart,
      ),
  };
}
