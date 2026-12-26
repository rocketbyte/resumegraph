import { UnauthorizedError } from '@resumegraph/core';
import { getIdToken } from '../auth.js';
import { appCheckHeader } from '../app-check.js';

/** Seconds until a refused request may be sent again, when the server says. */
export const retryAfterS = (res: Response): number | undefined =>
  Number(res.headers.get('retry-after')) || undefined;

/** Our own `429`: a safety limit, never a spent allowance (that is a `402`). */
export class TooManyAttemptsError extends Error {
  constructor(readonly retryAfterS?: number) {
    super('too many attempts');
    this.name = 'TooManyAttemptsError';
  }
}

export const BASE = import.meta.env.VITE_API_BASE_URL ?? '';

/**
 * Where long work goes: model calls, extraction, rendering
 * (`production-capacity`, #98). A separate function with its own instances, so
 * a queue of rewrites cannot slow the reads that paint the app. Unset — or set
 * empty by CI — means the one API serves everything, which it can.
 */
export const WORK = import.meta.env.VITE_API_WORK_URL || BASE;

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
 * Whether a refusal means busy. Our own 429s carry an `error` (a rate limit);
 * the platform's, when every instance is full, do not.
 * Reads a clone, so the caller can still read the body.
 */
export async function isBusy(res: Response): Promise<boolean> {
  if (res.status !== 429 && res.status !== 503) return false;
  const body = (await res
    .clone()
    .json()
    .catch(() => null)) as { error?: string } | null;
  return res.status === 503 ? body?.error === 'model_busy' : !body?.error;
}

export async function authHeaders(): Promise<Record<string, string>> {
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
  if (res.status === 429) throw new TooManyAttemptsError(retryAfterS(res));
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

export async function putJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

export async function patchJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json', ...(await authHeaders()) },
    body: JSON.stringify(body),
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}

export async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: await authHeaders() });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(`request failed: ${res.status}`);
  return (await res.json()) as T;
}
