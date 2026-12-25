import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  CALENDAR_SYNC,
  CalendarAuthorizationError,
  CalendarNotConnectedError,
  CalendarSyncFailedError,
  GoogleAccessRevokedError,
  GoogleEventConflictError,
  GoogleEventMissingError,
  GoogleSyncExpiredError,
  GoogleUnavailableError,
  MisconfiguredError,
  editNeedsSending,
  eventChanges,
  eventDeleted,
  eventIdFrom,
  eventOfRound,
  liveLink,
  linkSent,
  mergeEvent,
  reconcile,
  roundOfSuggestion,
  suggestionOf,
  type ApplicationRecord,
  type ApplicationStore,
  type CalendarConnection,
  type CalendarConnectionStore,
  type CalendarStatus,
  type CalendarSuggestion,
  type CalendarSuggestionStore,
  type CalendarSyncJob,
  type GoogleAccess,
  type GoogleCalendar,
  type GoogleEvent,
  type InterviewRound,
  type InterviewRoundStore,
  type RoundChange,
} from '@resumegraph/core';
import type { ReportFailure, ResolveFailure } from '../failures.js';
import { logRoundEvent } from './round-activity.js';
import { eventKey, markerOf, sha256, type Sealer } from './seal.js';

/*
 * Keeping the schedule and the owner's Google calendar in step
 * (`google-calendar-sync`, #177). The rules are pure and live in `libs/core`;
 * this decides when to read, when to write, and what a failure means.
 */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const LEASE_MS = 5 * MINUTE;
/** A saved change is tried at once; the sweep takes it over after this. */
const FIRST_ATTEMPT_MS = MINUTE;
/** How long saving a round may wait for Google. */
const SEND_WAIT_MS = 4000;
const CHANNEL_DAYS = 7;
/** A failure is reported from this attempt on; before it, Google was just busy. */
const REPORT_FROM = 3;
const PARALLEL = 5;

export interface CalendarSyncDeps {
  google: GoogleCalendar;
  sealer: Sealer;
  connections: CalendarConnectionStore;
  suggestions: CalendarSuggestionStore;
  rounds: InterviewRoundStore;
  applications: ApplicationStore;
  /** The web app, linked from the events the app creates. */
  appUrl: string;
  /** Whether Google can reach this API to announce changes. */
  notifications: boolean;
  reportFailure: ReportFailure;
  resolveFailure: ResolveFailure;
  now?: () => Date;
}

/** What a round's route needs so that its change also reaches Google. */
export interface CalendarOutbox {
  created(round: InterviewRound): CalendarSyncJob | undefined;
  changed(
    before: InterviewRound,
    after: InterviewRound,
  ): CalendarSyncJob | undefined;
  removed(round: InterviewRound): CalendarSyncJob | undefined;
  /** Try the changes once, briefly. Never throws: what is left is retried. */
  flush(): Promise<void>;
}

export interface CalendarSync {
  status(uid: string): Promise<CalendarStatus>;
  /** Begin connecting: Google's consent page for this account. */
  authorize(uid: string): Promise<string>;
  connect(uid: string, answer: { code: string; state: string }): Promise<void>;
  disconnect(uid: string): Promise<boolean>;
  /** Read what changed in Google, then send what is waiting. */
  sync(uid: string): Promise<void>;
  /** Google says something changed. Anything not genuine is ignored. */
  notified(channelId: string, token: string): Promise<void>;
  accept(uid: string, suggestionId: string): Promise<InterviewRound | null>;
  dismiss(
    uid: string,
    suggestionId: string,
  ): Promise<{ removed: number } | null>;
  outbox(uid: string): Promise<CalendarOutbox>;
  sweep(): Promise<{ pulled: number; sent: number }>;
}

/** Nothing to send: no calendar is connected. */
export const NO_OUTBOX: CalendarOutbox = {
  created: () => undefined,
  changed: () => undefined,
  removed: () => undefined,
  flush: async () => undefined,
};

/** 5, 10, 20 … minutes, at most six hours, spread so accounts do not retry together. */
function delay(attempts: number): number {
  const base = Math.min(5 * MINUTE * 2 ** (attempts - 1), 6 * HOUR);
  return base * (0.75 + Math.random() * 0.5);
}

const sameHash = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

async function inParallel<T>(
  items: readonly T[],
  work: (item: T) => Promise<unknown>,
): Promise<void> {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
      for (let item = queue.shift(); item; item = queue.shift()) {
        await work(item);
      }
    }),
  );
}

export function makeCalendarSync(deps: CalendarSyncDeps): CalendarSync {
  const { google, sealer, connections, suggestions, rounds } = deps;
  const now = deps.now ?? (() => new Date());
  const after = (ms: number) => new Date(now().getTime() + ms).toISOString();

  /* ---- Access ------------------------------------------------------------- */

  /** Access tokens, in memory only, each for the credential it came from. */
  const tokens = new Map<
    string,
    { credential: string; token: string; until: number }
  >();

  async function tokenFor(
    conn: CalendarConnection,
    signal?: AbortSignal,
  ): Promise<string> {
    const credential = conn.credential as string;
    const cached = tokens.get(conn.owner_id);
    if (cached?.credential === credential && cached.until > now().getTime()) {
      return cached.token;
    }
    let refresh: string;
    try {
      refresh = sealer.open(credential, conn.owner_id);
    } catch (error) {
      if (!(error instanceof MisconfiguredError)) throw error;
      /* Its key was taken away, so only the owner can give access again. */
      await deps.reportFailure(error, {
        process: 'calendar.pull',
        step: 'credential_key',
        ownerId: conn.owner_id,
      });
      throw new GoogleAccessRevokedError();
    }
    const granted = await google.refresh(refresh, signal);
    if (tokens.size > 5000) tokens.clear();
    tokens.set(conn.owner_id, {
      credential,
      token: granted.access_token,
      until: now().getTime() + granted.expires_in * 1000 - MINUTE,
    });
    return granted.access_token;
  }

  /**
   * Call Google for a connection. A refused token is refreshed once; refused
   * again, the access is gone and only the owner can repair it.
   */
  async function asOwner<T>(
    conn: CalendarConnection,
    call: (access: GoogleAccess) => Promise<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    const attempt = async () =>
      call({ token: await tokenFor(conn, signal), ...(signal && { signal }) });
    const hadToken = tokens.has(conn.owner_id);
    try {
      return await attempt();
    } catch (error) {
      if (!(error instanceof GoogleAccessRevokedError)) throw error;
      tokens.delete(conn.owner_id);
      if (hadToken) {
        try {
          return await attempt();
        } catch (again) {
          if (!(again instanceof GoogleAccessRevokedError)) throw again;
          tokens.delete(conn.owner_id);
        }
      }
      await markBroken(conn);
      throw error;
    }
  }

  /** Stop calling Google until the owner reconnects — unless they just did. */
  const markBroken = (conn: CalendarConnection) =>
    connections.update(conn.owner_id, (current) => {
      if (!current || current.credential !== conn.credential) return null;
      const { next_sync_at: _next, lease: _lease, ...rest } = current;
      return { ...rest, state: 'needs_reconnect' };
    });

  /* ---- Rounds ------------------------------------------------------------- */

  const applicationOf = (
    round: InterviewRound,
  ): Promise<ApplicationRecord | null> =>
    round.application_id
      ? deps.applications.get(round.owner_id, round.application_id)
      : Promise.resolve(null);

  async function logChange(
    round: InterviewRound,
    change: RoundChange | undefined,
  ): Promise<void> {
    if (!change) return;
    await logRoundEvent(deps.applications, round.owner_id, round, change).catch(
      (error: unknown) =>
        deps.reportFailure(error, {
          process: 'request',
          step: 'interview_activity',
          subjectId: round.id,
          ownerId: round.owner_id,
        }),
    );
  }

  /** Apply a rule to a round in one transaction, and log what it did. */
  async function changeRound(
    round: InterviewRound,
    rule: (current: InterviewRound) => {
      next: InterviewRound;
      change?: RoundChange;
    } | null,
  ): Promise<InterviewRound | null> {
    let change: RoundChange | undefined;
    const saved = await rounds.update(round.owner_id, round.id, (current) => {
      const result = rule(current);
      change = result?.change;
      return result?.next ?? 'unchanged';
    });
    if (saved) await logChange(saved, change);
    return saved;
  }

  /* ---- Reading from Google -------------------------------------------------- */

  interface Reading {
    conn: CalendarConnection;
    zone: string;
    seen: Set<string>;
    /** Offered or withdrawn during this read, to check again before it ends. */
    undecided: Map<string, GoogleEvent>;
    /** Markers that matched, and their new date. */
    matched: Record<string, string>;
    counts: { events: number; suggested: number; changed: number };
  }

  /** The event as it is: a notice of deletion is confirmed before it is believed. */
  const confirmed = async (
    conn: CalendarConnection,
    event_id: string,
  ): Promise<GoogleEvent | null> => {
    try {
      const event = await asOwner(conn, (access) =>
        google.get(access, event_id),
      );
      return event.cancelled ? null : event;
    } catch (error) {
      if (error instanceof GoogleEventMissingError) return null;
      throw error;
    }
  };

  /** One event of a round the app holds. `null`: it is deleted. */
  async function applyToRound(
    r: Reading,
    round: InterviewRound,
    event: GoogleEvent | null,
  ): Promise<void> {
    if (!event) {
      const saved = await changeRound(round, (current) =>
        current.status === 'completed' || current.google?.gone
          ? null
          : eventDeleted(current, now()),
      );
      if (saved) r.counts.changed += 1;
      return;
    }
    const app = await applicationOf(round);
    let acted = false;
    const saved = await changeRound(round, (current) => {
      const action = reconcile(event, { round: current, app }, r.zone, now());
      acted = 'next' in action;
      return 'next' in action ? action : null;
    });
    if (acted) r.counts.changed += 1;
    /* The app changed something else meanwhile, or while this calendar was not
       connected, when nothing was queued for it. */
    const unsent = acted && saved?.google?.edited;
    const wasAway = round.google?.detached && round.status !== 'completed';
    if (saved && (unsent || wasAway)) {
      await connections.putJobs([jobFor(saved, 'sync', 0)]);
    }
  }

  /** From the last time it was seen, so an event moved later on stays away too. */
  const dismissedUntil = () => after(CALENDAR_SYNC.dismissalDays * DAY);

  function dismissedBy(r: Reading, event: GoogleEvent): boolean {
    const { marker_salt, markers } = r.conn;
    const own = markerOf(marker_salt, 'event', event.id);
    const series =
      event.series_id && markerOf(marker_salt, 'series', event.series_id);
    const marker = [series, own].find((key) => key && markers[key]);
    if (!marker) return false;
    r.matched[marker] = dismissedUntil();
    return true;
  }

  /** An event of a round the app holds, as a read or a notice of deletion has it. */
  async function applyHeld(
    r: Reading,
    round: InterviewRound,
    event: GoogleEvent,
  ): Promise<void> {
    if (!event.cancelled) await applyToRound(r, round, event);
    else if (liveLink(round)) {
      await applyToRound(r, round, await confirmed(r.conn, event.id));
    }
  }

  async function applyPage(r: Reading, events: GoogleEvent[]): Promise<void> {
    const uid = r.conn.owner_id;
    const ids = events.map((e) => e.id);
    const [held, stored] = await Promise.all([
      rounds.listByGoogleEvents(uid, ids),
      suggestions.getMany(
        uid,
        ids.map((id) => eventKey(uid, id)),
      ),
    ]);
    const roundOf = new Map(held.map((h) => [h.google?.event_id, h]));
    const suggestionById = new Map(stored.map((s) => [s.event_id, s]));
    const put: CalendarSuggestion[] = [];
    const remove: string[] = [];

    for (const event of events) {
      r.seen.add(event.id);
      r.counts.events += 1;
      const round = roundOf.get(event.id);
      const suggestion = suggestionById.get(event.id);
      if (round) {
        if (suggestion) remove.push(suggestion.id);
        await applyHeld(r, round, event);
        continue;
      }
      const { type } = reconcile(
        event,
        { suggestion, dismissed: dismissedBy(r, event) },
        r.zone,
        now(),
      );
      if (type !== 'none') r.undecided.set(event.id, event);
      if (type === 'suggest' || type === 'update_suggestion') {
        put.push(
          suggestionOf(
            event,
            { id: eventKey(uid, event.id), owner_id: uid },
            r.zone,
          ),
        );
      } else if (type === 'remove_suggestion' && suggestion) {
        remove.push(suggestion.id);
      }
    }
    await suggestions.put(put);
    await suggestions.remove(uid, remove);
    r.counts.suggested += put.length;
  }

  /** A full read names what exists, so what is stored and missing is checked. */
  async function applyMissing(r: Reading, window: Window): Promise<void> {
    const uid = r.conn.owner_id;
    const stale = (await suggestions.listAllForOwner(uid)).filter(
      (s) => s.starts_at > window.from && !r.seen.has(s.event_id),
    );
    await suggestions.remove(
      uid,
      stale.map((s) => s.id),
    );
    const upcoming = await rounds.listInWindow(uid, window.from, window.to);
    await inParallel(
      upcoming.filter((round) => {
        const link = liveLink(round);
        return link && !r.seen.has(link.event_id);
      }),
      async (round) =>
        applyToRound(
          r,
          round,
          await confirmed(r.conn, liveLink(round)?.event_id as string),
        ),
    );
  }

  interface Window {
    from: string;
    to: string;
  }

  async function read(
    conn: CalendarConnection,
    full: boolean,
  ): Promise<Reading & { sync_token?: string; name: string }> {
    const window = {
      from: now().toISOString(),
      to: after(CALENDAR_SYNC.windowDays * DAY),
    };
    const r: Reading = {
      conn,
      zone: conn.time_zone ?? 'UTC',
      seen: new Set(),
      undecided: new Map(),
      matched: {},
      counts: { events: 0, suggested: 0, changed: 0 },
    };
    const query = full ? window : { sync_token: conn.sync_token as string };
    try {
      let page: string | undefined;
      let last;
      do {
        const from = page;
        last = await asOwner(conn, (access) =>
          google.list(access, query, from),
        );
        r.zone = last.time_zone;
        await applyPage(r, last.events);
        page = last.next_page;
      } while (page);
      if (full) {
        await applyMissing(r, window);
        await sendUnsent(conn.owner_id, window.from);
      }
      if (r.counts.suggested > 0) await trim(conn.owner_id);
      return { ...r, sync_token: last.sync_token, name: last.calendar_name };
    } catch (error) {
      /* Disconnected meanwhile, perhaps: that is one way a read fails. */
      await settleDecided(r, await connections.get(conn.owner_id));
      throw error;
    }
  }

  /** Queue whatever was scheduled before connecting, or was somehow never sent. */
  async function sendUnsent(uid: string, from: string): Promise<void> {
    await connections.putJobs(
      (await rounds.listInWindow(uid, from, '9999'))
        .filter(
          (round) =>
            round.status === 'scheduled' &&
            round.google?.origin !== 'google' &&
            !liveLink(round),
        )
        .map((round) => jobFor(round, 'sync', 0)),
    );
  }

  /** Keep the soonest thousand. */
  async function trim(uid: string): Promise<void> {
    if ((await suggestions.countFrom(uid, '')) <= CALENDAR_SYNC.suggestions) {
      return;
    }
    const all = await suggestions.listAllForOwner(uid);
    await suggestions.remove(
      uid,
      all.slice(CALENDAR_SYNC.suggestions).map((s) => s.id),
    );
  }

  /** An event decided on, or a calendar disconnected, while the read was running. */
  async function settleDecided(
    r: Reading,
    latest: CalendarConnection | null,
  ): Promise<void> {
    const uid = r.conn.owner_id;
    if (!latest || latest.state === 'pending') return forgetCalendar(uid);
    if (r.undecided.size === 0) return;
    const held = await rounds.listByGoogleEvents(uid, [...r.undecided.keys()]);
    const marked = (kind: 'event' | 'series', id: string | undefined) =>
      Boolean(id && latest.markers[markerOf(latest.marker_salt, kind, id)]);
    const sameConnection = latest.connection_id === r.conn.connection_id;
    const heldIds = new Set(held.map((round) => round.google?.event_id));
    await suggestions.remove(
      uid,
      [...r.undecided.values()]
        .filter(
          (event) =>
            !sameConnection ||
            heldIds.has(event.id) ||
            marked('event', event.id) ||
            marked('series', event.series_id),
        )
        .map((event) => eventKey(uid, event.id)),
    );
    if (!sameConnection) return;
    /* Added from what was known before this read: it gets what the read found,
       which Google will not announce again. */
    for (const round of held) {
      const event = r.undecided.get(round.google?.event_id ?? '');
      if (event) await applyHeld(r, round, event);
    }
  }

  /** Ask Google to announce changes; the check every six hours covers a failure. */
  async function keepChannel(conn: CalendarConnection): Promise<void> {
    if (!deps.notifications) return;
    const old = conn.channel;
    if (old && old.expires_at > after(DAY)) return;
    try {
      const id = randomUUID();
      const token = randomBytes(32).toString('base64url');
      const made = await asOwner(conn, (access) =>
        google.watch(access, {
          id,
          token,
          expires_at: after(CHANNEL_DAYS * DAY),
        }),
      );
      const channel = { id, token_hash: sha256(token), ...made };
      const saved = await connections.update(conn.owner_id, (current) =>
        current?.connection_id === conn.connection_id
          ? { ...current, channel }
          : null,
      );
      const unused = saved?.channel?.id === id ? old : channel;
      if (unused) {
        await asOwner(conn, (access) => google.stopWatching(access, unused));
      }
    } catch (error) {
      if (error instanceof GoogleAccessRevokedError) return;
      await deps.reportFailure(error, {
        process: 'calendar.pull',
        step: 'watch',
        ownerId: conn.owner_id,
      });
    }
  }

  /**
   * One read at a time per account. Asked for while one is running, it marks
   * the connection, and the one running goes round again.
   */
  async function pull(uid: string): Promise<void> {
    const lease = { id: randomUUID(), until: after(LEASE_MS) };
    const started = now().getTime();
    let conn = await connections.update(uid, (current) => {
      if (current?.state !== 'connected') return null;
      if (current.lease && current.lease.until > now().toISOString()) {
        return { ...current, dirty: true };
      }
      /* Should this instance die, the sweep reads again once the lease is over. */
      return { ...current, lease, dirty: false, next_sync_at: lease.until };
    });

    for (let turn = 1; conn?.lease?.id === lease.id; turn++) {
      const current = conn;
      const full =
        !current.sync_token ||
        !current.full_read_at ||
        current.full_read_at < after(-CALENDAR_SYNC.fullReadDays * DAY);
      let result: Awaited<ReturnType<typeof read>>;
      let wasFull = full;
      try {
        try {
          result = await read(current, full);
        } catch (error) {
          if (full || !(error instanceof GoogleSyncExpiredError)) throw error;
          wasFull = true;
          result = await read(current, true);
        }
      } catch (error) {
        await pullFailed(current, lease.id, error);
        /* The connection now says it needs the owner; that is the answer. */
        if (error instanceof GoogleAccessRevokedError) return;
        throw new CalendarSyncFailedError();
      }

      let again = false;
      conn = await connections.update(uid, (latest) => {
        if (latest?.lease?.id !== lease.id) return null;
        const at = now().toISOString();
        const { lease: held, dirty, ...rest } = latest;
        again = Boolean(dirty) && turn < 3;
        const markers = Object.fromEntries(
          Object.entries(latest.markers)
            .map(([key, until]) => [key, result.matched[key] ?? until] as const)
            .filter(([, until]) => until > at),
        );
        return {
          ...rest,
          ...(again && { lease: { ...held, until: after(LEASE_MS) } }),
          markers,
          calendar_name: result.name || rest.calendar_name,
          time_zone: result.zone,
          sync_token: result.sync_token,
          last_synced_at: at,
          ...(wasFull && { full_read_at: at }),
          failures: 0,
          next_sync_at: dirty ? at : after(CALENDAR_SYNC.everyHours * HOUR),
          /* A key being replaced: seal the credential with the new one. */
          ...(rest.credential &&
            sealer.isOld(rest.credential) && {
              credential: sealer.seal(sealer.open(rest.credential, uid), uid),
            }),
        } as CalendarConnection;
      });
      await settleDecided(result, conn);
      console.info('[calendar] pull', {
        uid,
        full: wasFull,
        ...result.counts,
        ms: now().getTime() - started,
      });
      await deps.resolveFailure(uid, uid, 'calendar.pull');
      if (!again) {
        if (conn?.connection_id === current.connection_id) {
          await keepChannel(conn);
        }
        return;
      }
    }
  }

  async function pullFailed(
    conn: CalendarConnection,
    leaseId: string,
    error: unknown,
  ): Promise<void> {
    const uid = conn.owner_id;
    const failures = conn.failures + 1;
    await connections.update(uid, (latest) => {
      if (latest?.lease?.id !== leaseId) return null;
      const { lease: _lease, dirty: _dirty, ...rest } = latest;
      return { ...rest, failures, next_sync_at: after(delay(failures)) };
    });
    /* The owner withdrew the access: the app asks them to reconnect. */
    if (error instanceof GoogleAccessRevokedError) return;
    if (error instanceof GoogleUnavailableError && failures < REPORT_FROM) {
      return;
    }
    await deps.reportFailure(error, {
      process: 'calendar.pull',
      subjectId: uid,
      ownerId: uid,
      retry: 'server',
    });
  }

  /* ---- Writing to Google ---------------------------------------------------- */

  const eventIdOf = (round: InterviewRound) =>
    round.google?.event_id ?? eventIdFrom(sha256(round.id));

  function jobFor(
    round: InterviewRound,
    operation: CalendarSyncJob['operation'],
    wait = FIRST_ATTEMPT_MS,
  ): CalendarSyncJob {
    const event_id = eventIdOf(round);
    return {
      id: eventKey(round.owner_id, event_id),
      owner_id: round.owner_id,
      operation,
      round_id: round.id,
      event_id,
      attempts: 0,
      next_attempt_at: after(wait),
      revision: randomUUID(),
    };
  }

  /** Make the event match the round as it is now. Safe to repeat. */
  async function deliver(
    conn: CalendarConnection,
    job: CalendarSyncJob,
    signal?: AbortSignal,
  ): Promise<void> {
    const { owner_id: uid, event_id } = job;
    const call = <T>(fn: (access: GoogleAccess) => Promise<T>) =>
      asOwner(conn, fn, signal);
    const remove = () => call((access) => google.delete(access, event_id));
    if (job.operation === 'delete') return remove();
    if (job.operation === 'dismiss') {
      await mark(uid, { kind: 'event', id: event_id });
      await suggestions.remove(uid, [job.id]);
      return;
    }

    /** Google's version is newer, or already there: take in what it says. */
    const takeIn = async (round: InterviewRound, event: GoogleEvent) => {
      const app = await applicationOf(round);
      const { etag, updated } = event;
      await changeRound(round, (current) => {
        if (current.status !== 'completed') {
          return mergeEvent(
            current,
            event,
            app,
            conn.time_zone ?? 'UTC',
            now(),
          );
        }
        /* Google does not change a completed round; only its version is noted. */
        if (!current.google) {
          return { next: linkSent(current, current, event, app) };
        }
        const { detached: _away, ...google } = current.google;
        return { next: { ...current, google: { ...google, etag, updated } } };
      });
    };

    /* Each turn starts from the round as it is; a conflict is read and merged first. */
    for (let turn = 0; turn < 4; turn++) {
      const round = await rounds.get(uid, job.round_id);
      if (!round) return;
      const link = round.google;
      if (
        link?.origin === 'google' &&
        (!liveLink(round) || !link.own || round.status === 'cancelled')
      ) {
        return;
      }
      if (round.status === 'cancelled') {
        if (link?.gone) return;
        await remove();
        await changeRound(round, (current) =>
          current.status === 'cancelled' && current.google
            ? {
                next: {
                  ...current,
                  google: {
                    ...current.google,
                    gone: { at: now().toISOString(), cancelled: false },
                  },
                },
              }
            : null,
        );
        return;
      }

      const app = await applicationOf(round);
      const url = round.application_id
        ? `${deps.appUrl}/applications/${encodeURIComponent(round.application_id)}?tab=interviews`
        : `${deps.appUrl}/calendar`;
      const live = liveLink(round);
      let event: GoogleEvent;
      try {
        if (live) {
          const changes = eventChanges(round, app, live.agreed, url);
          if (!changes) return;
          event = await call((access) =>
            google.patch(access, event_id, changes, live.etag),
          );
        } else {
          event = await call((access) =>
            google.insert(access, event_id, eventOfRound(round, app, url)),
          );
        }
      } catch (error) {
        const missing = error instanceof GoogleEventMissingError;
        if (!missing && !(error instanceof GoogleEventConflictError)) {
          throw error;
        }
        const theirs = await call((access) =>
          google.get(access, event_id),
        ).catch((again: unknown) => {
          if (again instanceof GoogleEventMissingError) return null;
          throw again;
        });
        if (theirs && !theirs.cancelled) {
          await takeIn(round, theirs);
          continue;
        }
        if (live) {
          /* Deleted in Google while the change was on its way. */
          await changeRound(round, (current) =>
            current.status === 'completed'
              ? null
              : eventDeleted(current, now()),
          );
          return;
        }
        if (!theirs) throw error;
        /* A deleted event keeps its id, so an interview back on is restored. */
        event = await call((access) =>
          google.patch(
            access,
            event_id,
            { ...eventOfRound(round, app, url), restore: true },
            theirs.etag,
          ),
        );
      }
      const saved = await rounds.update(uid, round.id, (current) =>
        linkSent(
          current,
          round,
          event,
          app,
          eventOfRound(round, app, url).description,
        ),
      );
      /* Deleted in the app while its event was being created. */
      if (!saved && link?.origin !== 'google') await remove();
      /* Disconnected while it was being sent: this link came back after that. */
      if (saved && !(await connections.get(uid))?.credential) {
        await detachRounds(uid);
      }
      return;
    }
    throw new GoogleEventConflictError('changed');
  }

  /** Send one change; what fails is kept for the sweep. Never throws. */
  async function send(job: CalendarSyncJob, signal?: AbortSignal) {
    const uid = job.owner_id;
    try {
      const conn = await connections.get(uid);
      if (!conn?.credential) {
        await connections.settleJob(job, null);
        return false;
      }
      if (conn.state === 'needs_reconnect' && job.operation !== 'dismiss') {
        /* Kept: reconnecting sends it. */
        await connections.settleJob(job, {
          ...job,
          next_attempt_at: after(DAY),
        });
        return false;
      }
      await deliver(conn, job, signal);
      await connections.settleJob(job, null);
      /* Always: an edit starts the count again, and an earlier one may have failed. */
      await deps.resolveFailure(uid, job.id, 'calendar.push');
      return true;
    } catch (error) {
      const attempts = job.attempts + 1;
      const revoked = error instanceof GoogleAccessRevokedError;
      if (
        !revoked &&
        !(error instanceof GoogleUnavailableError && attempts < REPORT_FROM)
      ) {
        await deps.reportFailure(error, {
          process: 'calendar.push',
          step: job.operation,
          subjectId: job.id,
          ownerId: uid,
          retry: 'server',
        });
      }
      await connections
        .settleJob(job, {
          ...job,
          attempts,
          next_attempt_at: after(revoked ? DAY : delay(attempts)),
        })
        /* Still due at its earlier time, so the sweep finds it either way. */
        .catch((failed: unknown) =>
          deps.reportFailure(failed, {
            process: 'calendar.push',
            step: 'reschedule',
            subjectId: job.id,
            ownerId: uid,
          }),
        );
      return false;
    }
  }

  const sendWaiting = async (uid: string) => {
    const at = now().toISOString();
    const due = (await connections.listJobs(uid)).filter(
      (job) => job.next_attempt_at <= at,
    );
    await inParallel(due, (job) => send(job));
  };

  /** Keep a decided event from being offered again. */
  const mark = (uid: string, key: MarkerKey) =>
    connections.update(uid, (current) =>
      current
        ? {
            ...current,
            markers: {
              ...current.markers,
              [markerOf(current.marker_salt, key.kind, key.id)]:
                dismissedUntil(),
            },
          }
        : null,
    );
  type MarkerKey = { kind: 'event' | 'series'; id: string };

  /** Rounds stay, and remember their event only to be recognised on reconnecting. */
  async function detachRounds(uid: string): Promise<void> {
    const linked = (await rounds.listAllForOwner(uid)).filter(
      (round) => round.google && !round.google.detached,
    );
    await inParallel(linked, (round) =>
      rounds.update(uid, round.id, (current) =>
        current.google
          ? { ...current, google: { ...current.google, detached: true } }
          : 'unchanged',
      ),
    );
  }

  /** Everything kept about a calendar but the connection itself. */
  async function forgetCalendar(uid: string): Promise<void> {
    const waiting = await connections.listJobs(uid);
    await suggestions.removeAllForOwner(uid);
    await connections.removeJobs(uid);
    await detachRounds(uid);
    /* What will not be tried again is no longer a failure to retry. */
    await deps.resolveFailure(uid, uid, 'calendar.pull');
    await inParallel(waiting, (job) =>
      deps.resolveFailure(uid, job.id, 'calendar.push'),
    );
  }

  /**
   * Whether an account just connected has the calendar used before. The one
   * permission asked for names no calendar, and two can carry the same name,
   * so the events the app holds decide; the name only when there are none.
   */
  async function sameCalendar(
    before: CalendarConnection,
    token: string,
    name: string,
  ): Promise<boolean> {
    const linked = (await rounds.listAllForOwner(before.owner_id))
      .flatMap((round) => liveLink(round) ?? [])
      /* An invitation has the same id on every guest's calendar. */
      .sort((a, b) => Number(b.origin === 'app') - Number(a.origin === 'app'))
      .slice(0, 3);
    if (linked.length === 0) return before.calendar_name === name;
    for (const link of linked) {
      try {
        const event = await google.get({ token }, link.event_id);
        /* An older one is the copy left in a calendar used even earlier. */
        if (Date.parse(event.updated) >= Date.parse(link.updated)) return true;
      } catch (error) {
        if (!(error instanceof GoogleEventMissingError)) throw error;
      }
    }
    return false;
  }

  const sync = async (uid: string) => {
    await pull(uid);
    await sendWaiting(uid);
  };

  /** For work nobody waits on. A failed read already reported itself, and is due again. */
  const unattended = (uid: string, work: Promise<void>) =>
    work.catch(async (error: unknown) => {
      if (error instanceof CalendarSyncFailedError) return;
      await deps.reportFailure(error, {
        process: 'calendar.pull',
        subjectId: uid,
        ownerId: uid,
        retry: 'server',
      });
    });

  return {
    async status(uid) {
      const conn = await connections.get(uid);
      if (!conn || conn.state === 'pending') return { state: 'disconnected' };
      return {
        state: conn.state,
        calendar_name: conn.calendar_name ?? '',
        ...(conn.last_synced_at && { last_synced_at: conn.last_synced_at }),
        stale:
          !conn.last_synced_at ||
          conn.last_synced_at < after(-CALENDAR_SYNC.staleMinutes * MINUTE),
        suggestions: await suggestions.countFrom(uid, now().toISOString()),
      };
    },

    async authorize(uid) {
      const state = randomBytes(32).toString('base64url');
      const verifier = randomBytes(48).toString('base64url');
      const authorization = {
        state_hash: sha256(state),
        verifier,
        expires_at: after(CALENDAR_SYNC.authorizationMinutes * MINUTE),
      };
      await connections.update(uid, (current) => ({
        ...(current ?? {
          owner_id: uid,
          connection_id: randomUUID(),
          state: 'pending',
          failures: 0,
          marker_salt: randomBytes(16).toString('base64url'),
          markers: {},
        }),
        authorization,
      }));
      return google.consentUrl({
        state,
        challenge: Buffer.from(sha256(verifier), 'hex').toString('base64url'),
      });
    },

    async connect(uid, { code, state }) {
      /* Taken in one transaction, so it works once — and only for this account,
         because it is looked up by who is signed in, not by the state. */
      let verifier: string | undefined;
      await connections.update(uid, (current) => {
        verifier = undefined;
        const begun = current?.authorization;
        if (!current || !begun || !sameHash(begun.state_hash, sha256(state))) {
          return null;
        }
        if (begun.expires_at > now().toISOString()) verifier = begun.verifier;
        const { authorization: _used, ...rest } = current;
        return rest;
      });
      if (!verifier) throw new CalendarAuthorizationError('invalid_state');

      const granted = await google
        .exchangeCode({ code, verifier })
        .catch((error: unknown) => {
          throw error instanceof GoogleAccessRevokedError
            ? new CalendarAuthorizationError('invalid_state')
            : error;
        });
      const refresh = granted.refresh_token;
      if (!refresh || !granted.scopes.includes(CALENDAR_SYNC.scope)) {
        await google.revoke(granted.access_token).catch((error: unknown) =>
          deps.reportFailure(error, {
            process: 'calendar.disconnect',
            step: 'revoke_partial',
            ownerId: uid,
          }),
        );
        throw new CalendarAuthorizationError('access_not_granted');
      }

      /* Which calendar this is: the only permission asked for does not say. */
      const probe = await google.list(
        { token: granted.access_token },
        { from: now().toISOString(), to: after(MINUTE) },
      );
      const before = await connections.get(uid);
      /* With no connection to compare, rounds are recognised one by one. */
      const other =
        !before?.calendar_name ||
        !(await sameCalendar(
          before,
          granted.access_token,
          probe.calendar_name,
        ));
      if (other) await forgetCalendar(uid);

      const saved = await connections.update(uid, (current) =>
        current
          ? {
              owner_id: uid,
              connection_id: randomUUID(),
              state: 'connected',
              credential: sealer.seal(refresh, uid),
              calendar_name: probe.calendar_name,
              time_zone: probe.time_zone,
              connected_at: now().toISOString(),
              next_sync_at: now().toISOString(),
              failures: 0,
              marker_salt: current.marker_salt,
              markers: other ? {} : current.markers,
            }
          : null,
      );
      if (!saved) throw new CalendarAuthorizationError('invalid_state');
      /* Changes made while the access was broken go out with the first sync. */
      await connections.putJobs(
        (await connections.listJobs(uid)).map((job) => ({
          ...job,
          attempts: 0,
          next_attempt_at: now().toISOString(),
          revision: randomUUID(),
        })),
      );
    },

    async disconnect(uid) {
      const conn = await connections.get(uid);
      /* The connection first: without it nothing else can sync. */
      const existed = await connections.remove(uid);
      await forgetCalendar(uid);
      const credential = conn?.credential;
      if (!credential) return existed;

      /* Google last, and only as a courtesy to what is already done here. */
      const signal = AbortSignal.timeout(SEND_WAIT_MS);
      const { channel } = conn;
      try {
        if (channel && conn.state === 'connected') {
          const token = await tokenFor(conn, signal);
          await google.stopWatching({ token, signal }, channel);
        }
      } catch (error) {
        if (!(error instanceof GoogleAccessRevokedError)) {
          await deps.reportFailure(error, {
            process: 'calendar.disconnect',
            step: 'stop_channel',
            ownerId: uid,
          });
        }
      }
      try {
        await google.revoke(
          sealer.open(credential, uid),
          AbortSignal.timeout(SEND_WAIT_MS),
        );
      } catch (error) {
        await deps.reportFailure(error, {
          process: 'calendar.disconnect',
          step: 'revoke',
          ownerId: uid,
        });
      }
      tokens.delete(uid);
      return existed;
    },

    async sync(uid) {
      const conn = await connections.get(uid);
      if (conn?.state !== 'connected') throw new CalendarNotConnectedError();
      await sync(uid);
    },

    async notified(channelId, token) {
      const conn = await connections.findByChannel(channelId);
      const known = conn?.channel?.token_hash ?? sha256('');
      if (!sameHash(known, sha256(token)) || !conn?.channel) return;
      await unattended(conn.owner_id, pull(conn.owner_id));
    },

    async accept(uid, suggestionId) {
      /* Named after the suggestion, so adding it twice finds the first. */
      const id = `evt_${suggestionId}`;
      const existing = await rounds.get(uid, id);
      if (existing) {
        await suggestions.remove(uid, [suggestionId]);
        return existing;
      }
      const suggestion = await suggestions.get(uid, suggestionId);
      if (!suggestion) return null;
      const round = roundOfSuggestion(suggestion, id, now());
      try {
        await rounds.create(round);
      } catch (error) {
        const raced = await rounds.get(uid, id);
        if (!raced) throw error;
        return raced;
      }
      await suggestions.remove(uid, [suggestionId]);
      return round;
    },

    async dismiss(uid, suggestionId) {
      const s = await suggestions.get(uid, suggestionId);
      if (!s) return null;
      /* The marker first: a crash between the two repeats, and never forgets. */
      if (s.series_id) {
        await mark(uid, { kind: 'series', id: s.series_id });
        return { removed: await suggestions.removeSeries(uid, s.series_id) };
      }
      await mark(uid, { kind: 'event', id: s.event_id });
      await suggestions.remove(uid, [suggestionId]);
      return { removed: 1 };
    },

    async outbox(uid) {
      const conn = await connections.get(uid);
      if (!conn?.credential) return NO_OUTBOX;
      /* Keyed, because a transaction may run its rule more than once. */
      const jobs = new Map<string, CalendarSyncJob>();
      const keep = (job: CalendarSyncJob) => {
        jobs.set(job.id, job);
        return job;
      };
      return {
        created: (round) => keep(jobFor(round, 'sync')),
        changed: (before, next) =>
          editNeedsSending(before, next)
            ? keep(jobFor(next, 'sync'))
            : undefined,
        removed: (round) => {
          const link = round.google;
          if (link?.origin === 'google') return keep(jobFor(round, 'dismiss'));
          return link?.gone ? undefined : keep(jobFor(round, 'delete'));
        },
        async flush() {
          const signal = AbortSignal.timeout(SEND_WAIT_MS);
          await inParallel([...jobs.values()], async (job) => {
            if (!signal.aborted) await send(job, signal);
          });
        },
      };
    },

    async sweep() {
      const started = now().getTime();
      const due = await connections.due(now(), 200);
      await inParallel(due, (uid) => unattended(uid, sync(uid)));
      const jobs = await connections.dueJobs(now(), 500);
      await inParallel(jobs, (job) => send(job));
      const counts = { pulled: due.length, sent: jobs.length };
      console.info('[calendar] sweep', {
        ...counts,
        ms: now().getTime() - started,
      });
      return counts;
    },
  };
}
