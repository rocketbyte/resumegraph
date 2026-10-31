import {
  UnauthorizedError,
  type AssessmentLanguage,
  type AssessmentList,
  type AssessmentResultView,
  type GradeAssessmentRequest,
  type GradeAssessmentResponse,
  type PrepareAssessmentResponse,
} from '@resumegraph/core';
import { BASE, authHeaders, getJson, putJson } from './http.js';

/** Why an assessment request did not succeed, as a screen needs to know it. */
export type AssessmentFailure =
  /** No assessment service in this deployment. */
  | 'unavailable'
  /** The service is down or busy: try again later. */
  | 'service'
  /** The service will not write questions on this topic. */
  | 'rejected'
  /** The questions expired during the take. */
  | 'expired'
  | 'rate_limited'
  /** The plan's assessments are spent (`402`). */
  | 'quota'
  | 'not_found'
  | 'unknown';

export class AssessmentRequestError extends Error {
  constructor(
    readonly failure: AssessmentFailure,
    readonly retryAfterS?: number,
    readonly reference?: string,
  ) {
    super(`assessment request failed: ${failure}`);
  }
}

/** Skills assessments (#146). Its own client: only the assessment screens use it. */
export interface AssessmentsClient {
  list(): Promise<AssessmentList>;
  /** The next questions on the topic, or how long to wait while they are written. */
  prepare(
    slug: string,
    language: AssessmentLanguage,
    jobId?: string,
  ): Promise<PrepareAssessmentResponse>;
  grade(request: GradeAssessmentRequest): Promise<GradeAssessmentResponse>;
  setPublic(slug: string, isPublic: boolean): Promise<AssessmentResultView>;
  remove(slug: string): Promise<void>;
}

async function failureOf(res: Response): Promise<AssessmentRequestError> {
  const body = (await res.json().catch(() => ({}))) as {
    error?: string;
    retry_after_s?: number;
    reference?: string;
  };
  const retry =
    body.retry_after_s ?? (Number(res.headers.get('retry-after')) || undefined);
  const failure: AssessmentFailure =
    body.error === 'assessments_unavailable'
      ? 'unavailable'
      : body.error === 'assessment_service_error'
        ? 'service'
        : body.error === 'topic_rejected'
          ? 'rejected'
          : body.error === 'assessment_expired'
            ? 'expired'
            : res.status === 402
              ? 'quota'
              : res.status === 429
                ? 'rate_limited'
                : res.status === 404
                  ? 'not_found'
                  : 'unknown';
  return new AssessmentRequestError(failure, retry, body.reference);
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw await failureOf(res);
  return (await res.json()) as T;
}

export function createAssessmentsClient(): AssessmentsClient {
  const path = (slug: string) => `/assessments/${encodeURIComponent(slug)}`;
  return {
    list: () => getJson<AssessmentList>('/assessments'),
    prepare: (slug, language, jobId) =>
      post<PrepareAssessmentResponse>('/assessments/prepare', {
        slug,
        language,
        ...(jobId && { job_id: jobId }),
      }),
    grade: (request) =>
      post<GradeAssessmentResponse>('/assessments/grade', request),
    setPublic: (slug, isPublic) =>
      putJson<AssessmentResultView>(`${path(slug)}/visibility`, {
        public: isPublic,
      }),
    remove: async (slug) => {
      const res = await fetch(`${BASE}${path(slug)}`, {
        method: 'DELETE',
        headers: await authHeaders(),
      });
      if (res.status === 401) throw new UnauthorizedError();
      if (!res.ok) throw await failureOf(res);
    },
  };
}
