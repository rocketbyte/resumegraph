import {
  ApplicationSummarySchema,
  ApplicationViewSchema,
  NewApplicationSchema,
  type ApplicationSummary,
  type ApplicationView,
  type NewApplication,
} from '@resumegraph/core';
import { z } from 'zod';

/** What the popup needs from the API, injectable so the popup is testable. */
export interface TrackerClient {
  /** The candidate's applications, for recognising a posting already tracked. */
  applications(): Promise<ApplicationSummary[]>;
  create(application: NewApplication): Promise<ApplicationView>;
}

/** The request was refused because the session is gone: connect again. */
export class SignedOutError extends Error {}

/** A field the schema refused, named, before anything is sent. */
export class InvalidFieldError extends Error {
  constructor(readonly field: string) {
    super(`invalid ${field}`);
  }
}

const PageSchema = z.object({ items: z.array(ApplicationSummarySchema) });

export function createTrackerClient(
  base: string,
  idToken: () => Promise<string | null>,
  fetchImpl: typeof fetch = fetch,
): TrackerClient {
  async function call(path: string, init: RequestInit = {}) {
    const token = await idToken();
    if (!token) throw new SignedOutError();
    const res = await fetchImpl(`${base}${path}`, {
      ...init,
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        authorization: `Bearer ${token}`,
      },
    });
    if (res.status === 401) throw new SignedOutError();
    if (!res.ok) throw new Error(`request failed: ${res.status}`);
    return res.json() as Promise<unknown>;
  }

  return {
    async applications() {
      return PageSchema.parse(await call('/applications?limit=200')).items;
    },
    async create(application) {
      /* The schema the API validates with, so a refusal is caught here, named. */
      const checked = NewApplicationSchema.safeParse(application);
      if (!checked.success) {
        throw new InvalidFieldError(String(checked.error.issues[0]?.path[0]));
      }
      return ApplicationViewSchema.parse(
        await call('/applications', {
          method: 'POST',
          body: JSON.stringify(checked.data),
        }),
      );
    },
  };
}
