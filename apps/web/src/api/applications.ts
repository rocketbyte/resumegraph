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
  UnauthorizedError,
} from '@resumegraph/core';
import { TooManyAttemptsError, BASE, authHeaders } from './http.js';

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
  getRound(roundId: string): Promise<InterviewRoundView>;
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
    getRound: (roundId) =>
      json(call('GET', `/interviews/${encodeURIComponent(roundId)}`)),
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
