import {
  CalendarAuthorizeResponseSchema,
  CalendarStatusSchema,
  UnauthorizedError,
  type CalendarStatus,
  type InterviewRoundView,
} from '@resumegraph/core';
import { BASE, authHeaders } from './http.js';

/** The owner's Google calendar (`google-calendar-sync`, #177). */
export interface CalendarClient {
  status(): Promise<CalendarStatus>;
  /** Google's consent page for this owner. */
  authorize(): Promise<string>;
  /** Finishes with what Google put in the return address. */
  connect(code: string, state: string): Promise<CalendarStatus>;
  sync(): Promise<CalendarStatus>;
  disconnect(): Promise<void>;
  /** Makes a suggestion an event; null when it is no longer there. */
  accept(id: string): Promise<InterviewRoundView | null>;
  /** Removes a suggestion, or its whole series; answers how many went. */
  dismiss(id: string): Promise<number>;
}

/** Refused for a named reason: `access_not_granted`, `invalid_state`, … */
export class CalendarRefusedError extends Error {
  constructor(readonly reason: string) {
    super(`refused: ${reason}`);
    this.name = 'CalendarRefusedError';
  }
}

export function createCalendarClient(base = BASE): CalendarClient {
  async function call(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Response> {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'content-type': 'application/json' }),
        ...(await authHeaders()),
      },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
    if (res.ok || res.status === 404) return res;
    if (res.status === 401) throw new UnauthorizedError();
    const { error } = (await res.json().catch(() => ({}))) as {
      error?: string;
    };
    throw new CalendarRefusedError(error ?? String(res.status));
  }
  const status = async (res: Promise<Response>) =>
    CalendarStatusSchema.parse(await (await res).json());
  const suggestion = (id: string) =>
    `/calendar/suggestions/${encodeURIComponent(id)}`;

  return {
    status: () => status(call('GET', '/calendar/google')),
    authorize: async () => {
      const res = await call('POST', '/calendar/google/authorize');
      return CalendarAuthorizeResponseSchema.parse(await res.json()).url;
    },
    connect: (code, state) =>
      status(call('POST', '/calendar/google/connect', { code, state })),
    sync: () => status(call('POST', '/calendar/google/sync')),
    disconnect: async () => {
      await call('DELETE', '/calendar/google');
    },
    accept: async (id) => {
      const res = await call('POST', `${suggestion(id)}/accept`);
      return res.status === 404
        ? null
        : ((await res.json()) as InterviewRoundView);
    },
    dismiss: async (id) => {
      const res = await call('DELETE', suggestion(id));
      return res.status === 404
        ? 0
        : ((await res.json()) as { removed: number }).removed;
    },
  };
}
