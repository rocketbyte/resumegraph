import type {
  CalendarConnection,
  CalendarSuggestion,
  CalendarSyncJob,
  GoogleEvent,
  GoogleEventWrite,
} from '../google-calendar.js';

/** A short-lived access token, and when to give up waiting. */
export interface GoogleAccess {
  token: string;
  signal?: AbortSignal;
}

export interface GoogleEventPage {
  events: GoogleEvent[];
  calendar_name: string;
  time_zone: string;
  next_page?: string;
  /** Only on the last page. */
  sync_token?: string;
}

/**
 * The owner's main Google calendar (`google-calendar-sync`, #177). Every method
 * throws one of the `GoogleCalendar*Error`s below, so the sync decides what to
 * do without reading a status code.
 */
export interface GoogleCalendar {
  /** Google's consent page, for one connection attempt. */
  consentUrl(input: { state: string; challenge: string }): string;
  exchangeCode(input: { code: string; verifier: string }): Promise<{
    refresh_token?: string;
    access_token: string;
    expires_in: number;
    scopes: string[];
  }>;
  refresh(
    refresh_token: string,
    signal?: AbortSignal,
  ): Promise<{ access_token: string; expires_in: number }>;
  /** Withdraw everything a token grants. */
  revoke(token: string, signal?: AbortSignal): Promise<void>;
  /** A window on the first read; the token from it on the next ones. */
  list(
    access: GoogleAccess,
    query: { sync_token: string } | { from: string; to: string },
    page?: string,
  ): Promise<GoogleEventPage>;
  get(access: GoogleAccess, event_id: string): Promise<GoogleEvent>;
  insert(
    access: GoogleAccess,
    event_id: string,
    event: GoogleEventWrite,
  ): Promise<GoogleEvent>;
  /** `etag`: refuse with a conflict when the event has changed since. */
  patch(
    access: GoogleAccess,
    event_id: string,
    event: GoogleEventWrite,
    etag: string,
  ): Promise<GoogleEvent>;
  delete(access: GoogleAccess, event_id: string): Promise<void>;
  /** Ask to be told of changes, at the configured address. */
  watch(
    access: GoogleAccess,
    channel: { id: string; token: string; expires_at: string },
  ): Promise<{ resource_id: string; expires_at: string }>;
  stopWatching(
    access: GoogleAccess,
    channel: { id: string; resource_id: string },
  ): Promise<void>;
}

/**
 * Connections and the changes waiting to be sent. The jobs are WRITTEN by
 * `InterviewRoundStore`, in the round's own transaction.
 */
export interface CalendarConnectionStore {
  get(owner_id: string): Promise<CalendarConnection | null>;
  /**
   * Read the connection and apply `fn`'s decision in one transaction. `fn`
   * gets null when there is none, and returns null to leave things as they are.
   */
  update(
    owner_id: string,
    fn: (current: CalendarConnection | null) => CalendarConnection | null,
  ): Promise<CalendarConnection | null>;
  findByChannel(channel_id: string): Promise<CalendarConnection | null>;
  /** Accounts whose `next_sync_at` has passed. */
  due(now: Date, limit: number): Promise<string[]>;
  remove(owner_id: string): Promise<boolean>;

  putJobs(jobs: CalendarSyncJob[]): Promise<void>;
  dueJobs(now: Date, limit: number): Promise<CalendarSyncJob[]>;
  listJobs(owner_id: string): Promise<CalendarSyncJob[]>;
  /** Replace or, with null, finish a job — unless it was written again since. */
  settleJob(job: CalendarSyncJob, next: CalendarSyncJob | null): Promise<void>;
  removeJobs(owner_id: string): Promise<number>;
}

/** @pii titles, times and places from the owner's calendar. */
export interface CalendarSuggestionStore {
  get(owner_id: string, id: string): Promise<CalendarSuggestion | null>;
  getMany(owner_id: string, ids: string[]): Promise<CalendarSuggestion[]>;
  put(suggestions: CalendarSuggestion[]): Promise<void>;
  remove(owner_id: string, ids: string[]): Promise<void>;
  /** Suggestions starting in `[from, to)`, soonest first. */
  listInWindow(
    owner_id: string,
    from: string,
    to: string,
  ): Promise<CalendarSuggestion[]>;
  listAllForOwner(owner_id: string): Promise<CalendarSuggestion[]>;
  countFrom(owner_id: string, from: string): Promise<number>;
  /** Every occurrence of a series; yields how many. */
  removeSeries(owner_id: string, series_id: string): Promise<number>;
  removeAllForOwner(owner_id: string): Promise<number>;
}
