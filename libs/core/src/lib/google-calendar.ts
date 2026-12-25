import { z } from 'zod';
import type { InterviewKind } from './interview-kind.js';
import type {
  InterviewRound,
  InterviewRoundPatch,
  RoundChange,
} from './interview-round.js';

/*
 * The owner's Google calendar (`google-calendar-sync`, #177): what is kept
 * about an event, and the rules that keep both calendars in step. Pure — Google
 * and Firestore are adapters.
 */

export const CALENDAR_SYNC = {
  /** How far ahead events are offered. */
  windowDays: 180,
  /** The most suggestions kept for one account, the soonest first. */
  suggestions: 1000,
  /** A suggestion is deleted this long after its event ends. */
  suggestionDays: 7,
  /** Opening the app syncs again after this long. */
  staleMinutes: 5,
  /** The longest an account goes without a sync. */
  everyHours: 6,
  /** How often the whole window is read again. */
  fullReadDays: 7,
  /** A dismissal is remembered this long after its event was last seen. */
  dismissalDays: 365,
  authorizationMinutes: 10,
  /** The only permission asked for: events, on calendars the person owns. */
  scope: 'https://www.googleapis.com/auth/calendar.events.owned',
} as const;

const DAY = 86_400_000;

/* ---- What Google and the app exchange -------------------------------------- */

/** One event as Google holds it, reduced to what the app may know. */
export interface GoogleEvent {
  id: string;
  /** Set on one occurrence of a repeating event. */
  series_id?: string;
  cancelled: boolean;
  /** Absent for an all-day event, and for the bare notice of a deleted one. */
  starts_at?: string;
  ends_at?: string;
  time_zone?: string;
  /** Google's own type: anything but `default` is not a meeting. */
  type: string;
  title: string;
  location: string;
  /** The link of Google's own video call on the event. */
  conference_url?: string;
  /** The meeting link the app put on it; empty when the app cleared it. */
  app_meeting_url?: string;
  declined: boolean;
  /** Whether the owner organizes it, so the app may change it. */
  own: boolean;
  etag: string;
  updated: string;
  url?: string;
}

/** An event the app writes. Google is never sent notes or a reflection. */
export interface GoogleEventWrite {
  title?: string;
  description?: string;
  time?: { starts_at: string; ends_at: string; time_zone: string };
  place?: { location: string; meeting_url: string };
  /** Marks the event as the app's. */
  round_id?: string;
  /** Bring back an event deleted in Google. */
  restore?: boolean;
}

/* ---- The link between a round and its event --------------------------------- */

const SharedFieldsSchema = z.object({
  starts_at: z.string(),
  /** 0 when the event has no length. */
  duration_minutes: z.number(),
  title: z.string(),
  location: z.string(),
  meeting_url: z.string(),
});
/** The fields both calendars hold, each in one normal form. */
export type SharedFields = z.infer<typeof SharedFieldsSchema>;
export type SharedField = keyof SharedFields;

const SHARED = Object.keys(SharedFieldsSchema.shape) as SharedField[];

/** An edit Google has not taken yet, and what the app itself had there before. */
interface FieldEdit {
  at: string;
  was: (string | number)[];
}

/** Server-owned: a round's event in Google, and what both sides last agreed on. */
export interface GoogleLink {
  event_id: string;
  series_id?: string;
  /** Where it was created. Google's own events are never deleted by the app. */
  origin: 'app' | 'google';
  /** Whether the owner organizes it. Otherwise its time, title and place are Google's. */
  own: boolean;
  etag: string;
  /** Google's own clock on that version, so an older one read late is ignored. */
  updated: string;
  url?: string;
  agreed: SharedFields;
  /** The description the app last wrote, so the owner's own changes to it stay. */
  described?: string;
  /** When the app last changed a shared field that Google has not taken yet. */
  edited?: Partial<Record<SharedField, FieldEdit>>;
  /** The event is deleted in Google, and whether that is what cancelled the round. */
  gone?: { at: string; cancelled: boolean };
  /** The calendar was disconnected. The identity stays, so reconnecting does not duplicate. */
  detached?: boolean;
}

/** What the app is told about a round's event. */
export const RoundGoogleViewSchema = z.object({
  url: z.string().optional(),
  /** Someone else organizes it: time, title and place change only in Google. */
  managed: z.boolean(),
});
export type RoundGoogleView = z.infer<typeof RoundGoogleViewSchema>;

/** The link while it is live — not after a disconnect or a deletion in Google. */
export function liveLink(
  round: Pick<InterviewRound, 'google'>,
): GoogleLink | undefined {
  const link = round.google;
  return link && !link.detached && !link.gone ? link : undefined;
}

export function googleViewOf(
  round: Pick<InterviewRound, 'google'>,
): RoundGoogleView | undefined {
  const link = liveLink(round);
  return link && { ...(link.url && { url: link.url }), managed: !link.own };
}

/* ---- Suggestions ------------------------------------------------------------ */

/**
 * An event the owner has not decided on. Never its guests or description.
 *
 * @pii a title, times, a place and a link from the owner's calendar.
 */
export const CalendarSuggestionSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  event_id: z.string(),
  series_id: z.string().optional(),
  title: z.string(),
  starts_at: z.iso.datetime(),
  ends_at: z.iso.datetime(),
  time_zone: z.string(),
  location: z.string().optional(),
  meeting_url: z.string().optional(),
  url: z.string().optional(),
  own: z.boolean(),
  etag: z.string(),
  updated: z.string(),
  expires_at: z.iso.datetime(),
});
export type CalendarSuggestion = z.infer<typeof CalendarSuggestionSchema>;

/** A suggestion as its owner sees it. */
export const CalendarSuggestionViewSchema = CalendarSuggestionSchema.pick({
  id: true,
  title: true,
  starts_at: true,
  ends_at: true,
  time_zone: true,
  location: true,
  meeting_url: true,
  url: true,
}).extend({
  /** One of a repeating event: dismissing it dismisses them all. */
  repeats: z.boolean(),
});
export type CalendarSuggestionView = z.infer<
  typeof CalendarSuggestionViewSchema
>;

export function toSuggestionView(
  s: CalendarSuggestion,
): CalendarSuggestionView {
  return {
    id: s.id,
    title: s.title,
    starts_at: s.starts_at,
    ends_at: s.ends_at,
    time_zone: s.time_zone,
    ...(s.location && { location: s.location }),
    ...(s.meeting_url && { meeting_url: s.meeting_url }),
    ...(s.url && { url: s.url }),
    repeats: Boolean(s.series_id),
  };
}

/* ---- The connection ---------------------------------------------------------- */

/** `calendar_connections/{uid}`. Never leaves the API. */
export interface CalendarConnection {
  owner_id: string;
  /** New for each consent, so work begun under an older one can tell. */
  connection_id: string;
  /** `pending`: the owner went to Google's page and has not come back. */
  state: 'pending' | 'connected' | 'needs_reconnect';
  /** One use, ten minutes. */
  authorization?: {
    state_hash: string;
    verifier: string;
    expires_at: string;
  };
  /** The sealed refresh token. */
  credential?: string;
  calendar_name?: string;
  time_zone?: string;
  connected_at?: string;
  sync_token?: string;
  last_synced_at?: string;
  full_read_at?: string;
  channel?: {
    id: string;
    token_hash: string;
    resource_id: string;
    expires_at: string;
  };
  /** The one field the sweep looks at. Absent: nothing to do. */
  next_sync_at?: string;
  /** Failed syncs in a row; drives the delay. */
  failures: number;
  lease?: { id: string; until: string };
  /** A sync was asked for while one was running. */
  dirty?: boolean;
  /** Keys the markers, so they cannot be read back. */
  marker_salt: string;
  /** Dismissed events and series, by keyed hash, and when each may be forgotten. */
  markers: Record<string, string>;
}

/** `GET /calendar/google`. */
export const CalendarStatusSchema = z.discriminatedUnion('state', [
  /** The feature is not configured here: no part of it is shown. */
  z.object({ state: z.literal('unavailable') }),
  z.object({ state: z.literal('disconnected') }),
  z.object({
    state: z.enum(['connected', 'needs_reconnect']),
    calendar_name: z.string(),
    last_synced_at: z.iso.datetime().optional(),
    /** The last sync is old enough that opening the app should start one. */
    stale: z.boolean(),
    /** Upcoming suggestions waiting for a decision. */
    suggestions: z.number().int().min(0),
  }),
]);
export type CalendarStatus = z.infer<typeof CalendarStatusSchema>;

/** `POST /calendar/google/authorize`. */
export const CalendarAuthorizeResponseSchema = z.object({ url: z.string() });

/** `POST /calendar/google/connect`: what Google put in the return address. */
export const CalendarConnectRequestSchema = z
  .object({
    code: z.string().min(1).max(2048),
    state: z.string().min(1).max(256),
  })
  .strict();

/** The export's view of the connection: never a credential. */
export const ExportedCalendarConnectionSchema = z.object({
  calendar_name: z.string(),
  state: z.enum(['connected', 'needs_reconnect']),
  connected_at: z.string().optional(),
  last_synced_at: z.string().optional(),
});

/* ---- Changes waiting to be sent ---------------------------------------------- */

/** `calendar_sync_jobs/{id}`: one per event, ids only. The worker reads the round as it is. */
export interface CalendarSyncJob {
  /** Hash of the owner and the event, so several edits become one write. */
  id: string;
  owner_id: string;
  /**
   * `delete`: the round is gone and its event should go too. `dismiss`: so is
   * the round, but the event is Google's own: it stays, and is not offered again.
   */
  operation: 'sync' | 'delete' | 'dismiss';
  round_id: string;
  event_id: string;
  attempts: number;
  next_attempt_at: string;
  /** New on each write, so finishing an older send does not drop a newer change. */
  revision: string;
}

/* ---- Rules -------------------------------------------------------------------- */

const KIND_TITLES: Record<InterviewKind, string> = {
  recruiter_call: 'Recruiter call',
  phone_screen: 'Phone screen',
  technical: 'Technical interview',
  behavioral: 'Behavioral interview',
  case_study: 'Case study',
  take_home: 'Take-home due',
  panel: 'Panel interview',
  onsite: 'Onsite',
  final: 'Final interview',
  other: 'Interview',
};

/** The calendar title of a kind of round. English: it leaves the app. */
export const kindTitle = (kind: InterviewKind) => KIND_TITLES[kind];

const instant = (iso: string) => new Date(iso).toISOString();

function httpsUrl(value: string | undefined): string {
  const url = value?.trim();
  if (!url || url.length > 2048) return '';
  try {
    return new URL(url).protocol === 'https:' ? url : '';
  } catch {
    return '';
  }
}

/** An event's shared fields. A place that is itself a link is the meeting link. */
export function sharedOfEvent(
  event: Pick<
    GoogleEvent,
    | 'starts_at'
    | 'ends_at'
    | 'title'
    | 'location'
    | 'conference_url'
    | 'app_meeting_url'
  >,
): SharedFields {
  const starts = event.starts_at ?? '';
  const linkAsPlace = httpsUrl(event.location);
  return {
    starts_at: starts && instant(starts),
    duration_minutes:
      event.starts_at && event.ends_at
        ? Math.max(
            0,
            Math.round(
              (Date.parse(event.ends_at) - Date.parse(event.starts_at)) /
                60_000,
            ),
          )
        : 0,
    title: event.title.trim().slice(0, 120).trim(),
    location: linkAsPlace ? '' : event.location.trim().slice(0, 300).trim(),
    meeting_url:
      linkAsPlace ||
      /* An empty one of the app's own does not hide a call added in Google. */
      httpsUrl(event.app_meeting_url || event.conference_url),
  };
}

/**
 * What an event says of a round's shared fields. Made all-day in Google it has
 * no time, so it says nothing about that and the time already known stands.
 */
function sharedForRound(event: GoogleEvent, known: SharedFields): SharedFields {
  const theirs = sharedOfEvent(event);
  if (event.starts_at && event.ends_at) return theirs;
  const { starts_at, duration_minutes } = known;
  return { ...theirs, starts_at, duration_minutes };
}

type Company = { company: string } | null | undefined;

/** The title sent for a round: its own, or — for the app's rounds — its kind and company. */
function eventTitle(round: InterviewRound, app: Company): string {
  if (round.title) return round.title;
  if (round.google?.origin === 'google') return '';
  return app
    ? `${kindTitle(round.kind)} — ${app.company}`
    : kindTitle(round.kind);
}

const endOf = (round: InterviewRound) =>
  new Date(
    Date.parse(round.starts_at) + (round.duration_minutes ?? 0) * 60_000,
  ).toISOString();

const placeOf = (round: InterviewRound) => ({
  location: round.location ?? '',
  meeting_url: round.meeting_url ?? '',
});

/** The place as it is written: Google has one field, so a link alone takes it. */
export const placeText = (place: { location: string; meeting_url: string }) =>
  place.location || place.meeting_url;

/**
 * A round's shared fields, in the form they come back from Google — the round
 * is read as the event it would be written as, so the app's own write never
 * looks like a change.
 */
export function sharedOfRound(
  round: InterviewRound,
  app: Company,
): SharedFields {
  const place = placeOf(round);
  return sharedOfEvent({
    starts_at: round.starts_at,
    ends_at: endOf(round),
    title: eventTitle(round, app),
    location: placeText(place),
    app_meeting_url: place.meeting_url,
  });
}

const differing = (a: SharedFields, b: SharedFields) =>
  SHARED.filter((field) => a[field] !== b[field]);

/** Everything Google holds of an app's round. Never prep notes or a reflection. */
export function eventOfRound(
  round: InterviewRound,
  app: { title: string; company: string } | null,
  appUrl: string,
): GoogleEventWrite {
  const about = [
    ...(app ? [`${app.title} at ${app.company}`] : []),
    ...(round.location && round.meeting_url ? [round.meeting_url] : []),
    appUrl,
  ];
  return {
    title: eventTitle(round, app),
    description: about.join('\n'),
    time: {
      starts_at: round.starts_at,
      ends_at: endOf(round),
      time_zone: round.time_zone,
    },
    place: placeOf(round),
    round_id: round.id,
  };
}

/**
 * What to write so the event matches the round, or null when it already does.
 * Only what differs is written: the rest of the event is the owner's to edit.
 */
export function eventChanges(
  round: InterviewRound,
  app: { title: string; company: string } | null,
  theirs: SharedFields,
  appUrl: string,
): GoogleEventWrite | null {
  const changed = differing(sharedOfRound(round, app), theirs);
  const full = eventOfRound(round, app, appUrl);
  const described =
    round.google?.origin === 'google' ||
    round.google?.described === full.description;
  if (changed.length === 0 && described) return null;
  const has = (...fields: SharedField[]) =>
    fields.some((field) => changed.includes(field));
  return {
    ...(has('title') && { title: full.title }),
    ...(has('starts_at', 'duration_minutes') && { time: full.time }),
    ...(has('location', 'meeting_url') && { place: full.place }),
    ...(!described && { description: full.description }),
  };
}

/** The event id of a round the app creates, from a hash of the round's id. */
export const eventIdFrom = (hexHash: string) => `rg${hexHash.slice(0, 40)}`;

/** An event the app created, or an occurrence of one made to repeat in Google. */
const APP_EVENT = /^rg[0-9a-f]{40}(_|$)/;

/**
 * Record on a linked round which shared fields an edit changed, and when: if
 * Google changed the same field meanwhile, the later one wins.
 */
export function noteEdits(
  before: InterviewRound,
  after: InterviewRound,
  now: Date,
): InterviewRound {
  const link = after.google;
  if (!link) return after;
  const at = now.toISOString();
  /* Back on: its event was deleted, or is about to be, so it is sent whole. */
  const back =
    link.origin === 'app' &&
    before.status === 'cancelled' &&
    after.status === 'scheduled';
  const old = sharedOfRound(before, null);
  const edits = differing(old, sharedOfRound(after, null)).map(
    (field): [SharedField, FieldEdit] => [
      field,
      { at, was: [...(link.edited?.[field]?.was ?? []), old[field]].slice(-5) },
    ],
  );
  if (edits.length === 0 && !back) return after;
  return {
    ...after,
    google: {
      ...link,
      ...(back && { gone: { at, cancelled: false } }),
      ...(edits.length > 0 && {
        edited: { ...link.edited, ...Object.fromEntries(edits) },
      }),
    },
  };
}

/** Whether an edit has to reach Google. */
export function editNeedsSending(
  before: InterviewRound,
  after: InterviewRound,
): boolean {
  const link = after.google;
  if (link?.origin === 'google') {
    /* Cancelling here leaves Google's event alone, and so does an event the
       owner does not organize, or one that is no longer there. */
    if (!link.own || link.gone || link.detached) return false;
    if (after.status === 'cancelled') return false;
  }
  return (
    before.status !== after.status ||
    before.application_id !== after.application_id ||
    differing(sharedOfRound(before, null), sharedOfRound(after, null)).length >
      0
  );
}

const MANAGED_FIELDS = [
  'starts_at',
  'time_zone',
  'duration_minutes',
  'title',
  'location',
  'meeting_url',
] as const satisfies readonly (keyof InterviewRoundPatch)[];

/** Whether a patch would change what only Google may change on this round. */
export function changesManagedField(
  round: InterviewRound,
  patch: InterviewRoundPatch,
): boolean {
  const link = liveLink(round);
  if (!link || link.own) return false;
  return MANAGED_FIELDS.some(
    (field) =>
      patch[field] !== undefined &&
      (patch[field] ?? undefined) !== round[field],
  );
}

/** The round after taking what Google changed, field by field. */
export function mergeEvent(
  round: InterviewRound,
  event: GoogleEvent,
  app: Company,
  zone: string,
  now: Date,
): { next: InterviewRound; change?: RoundChange } {
  const link = round.google;
  const mine = sharedOfRound(round, app);
  const theirs = sharedForRound(event, link?.agreed ?? mine);
  const edited = link?.edited ?? {};

  const taken = SHARED.filter((field) => {
    if (mine[field] === theirs[field]) return false;
    if (!event.own) return true;
    /* Never agreed on anything yet: this is the app's own event, written before
       its link was saved, and the round is what it should say. */
    if (!link) return false;
    /* Older than what was agreed: the copy left in a calendar used before. */
    if (Date.parse(event.updated) < Date.parse(link.updated)) return false;
    if (theirs[field] === link.agreed[field]) return false;
    /* The app's own earlier write, which landed after a newer edit was made. */
    if (edited[field]?.was.includes(theirs[field])) return false;
    if (mine[field] === link.agreed[field]) return true;
    return Date.parse(event.updated) >= Date.parse(edited[field]?.at ?? '1970');
  });

  const next: InterviewRound = { ...round };
  const put = <K extends 'title' | 'location' | 'meeting_url'>(field: K) => {
    if (!taken.includes(field)) return;
    if (theirs[field]) next[field] = theirs[field];
    else delete next[field];
  };
  put('title');
  put('location');
  put('meeting_url');
  if (taken.includes('starts_at')) {
    next.starts_at = theirs.starts_at;
    next.time_zone = event.time_zone ?? zone;
  }
  if (taken.includes('duration_minutes')) {
    if (theirs.duration_minutes)
      next.duration_minutes = theirs.duration_minutes;
    else delete next.duration_minutes;
  }

  /* Still to be sent: what the app changed and Google's change did not replace. */
  const waiting = differing(sharedOfRound(next, app), theirs);
  const stillEdited = Object.fromEntries(
    Object.entries(edited).filter(([field]) =>
      waiting.includes(field as SharedField),
    ),
  );
  next.google = {
    event_id: event.id,
    ...(event.series_id && { series_id: event.series_id }),
    /* A round with no link yet can only be one the app is sending. */
    origin: link?.origin ?? 'app',
    own: event.own,
    etag: event.etag,
    updated: event.updated,
    ...(event.url && { url: event.url }),
    agreed: theirs,
    ...(link?.described && { described: link.described }),
    ...(Object.keys(stillEdited).length > 0 && { edited: stillEdited }),
  };
  if (taken.length > 0) {
    next.version = round.version + 1;
    next.updated_at = now.toISOString();
  }
  return {
    next,
    ...(taken.includes('starts_at') && {
      change: 'interview_rescheduled' as const,
    }),
  };
}

/**
 * The round after its event was written: linked, and agreed on what Google
 * answered. An edit made while it was being sent stays marked as waiting.
 */
export function linkSent(
  current: InterviewRound,
  sent: InterviewRound,
  event: GoogleEvent,
  app: Company,
  /** The description that was sent, when one was. */
  sentDescription?: string,
): InterviewRound {
  const described = sentDescription ?? current.google?.described;
  const later = Object.entries(current.google?.edited ?? {}).filter(
    ([field, edit]) =>
      sent.google?.edited?.[field as SharedField]?.at !== edit.at,
  );
  return {
    ...current,
    google: {
      event_id: event.id,
      ...(event.series_id && { series_id: event.series_id }),
      origin: current.google?.origin ?? 'app',
      own: event.own,
      etag: event.etag,
      updated: event.updated,
      ...(event.url && { url: event.url }),
      /* A completed round does not take what Google changed, so what differs
         there is Google's own and is not the app's to send. */
      agreed:
        current.status === 'completed'
          ? sharedOfRound(sent, app)
          : sharedForRound(
              event,
              current.google?.agreed ?? sharedOfRound(sent, app),
            ),
      ...(described && { described }),
      ...(later.length > 0 && { edited: Object.fromEntries(later) }),
    },
  };
}

/** The round after its event was deleted in Google: cancelled, never deleted. */
export function eventDeleted(
  round: InterviewRound,
  now: Date,
): { next: InterviewRound; change?: RoundChange } {
  const gone = {
    at: now.toISOString(),
    cancelled: round.status === 'scheduled',
  };
  const next: InterviewRound = {
    ...round,
    ...(round.google && { google: { ...round.google, gone } }),
  };
  if (round.status !== 'scheduled') return { next };
  return {
    next: {
      ...next,
      status: 'cancelled',
      version: round.version + 1,
      updated_at: now.toISOString(),
    },
    change: 'interview_cancelled',
  };
}

/** A cancelled round whose event was restored in Google. */
const backOn = (merged: InterviewRound, before: InterviewRound, now: Date) => ({
  next: {
    ...merged,
    status: 'scheduled' as const,
    version: before.version + 1,
    updated_at: now.toISOString(),
  },
});

/** What one event read from Google means for what the app holds. */
export type SyncAction =
  | { type: 'none' }
  | { type: 'suggest' }
  | { type: 'update_suggestion' }
  | { type: 'remove_suggestion' }
  | { type: 'update_round'; next: InterviewRound; change?: RoundChange }
  | { type: 'cancel_round'; next: InterviewRound; change?: RoundChange };

/**
 * Whether an event may be offered: a real meeting, soon, that the owner did not
 * refuse. One already offered stays after it starts, until it expires.
 */
function isOffered(event: GoogleEvent, offered: boolean, now: Date): boolean {
  if (event.cancelled || event.declined || event.type !== 'default') {
    return false;
  }
  if (APP_EVENT.test(event.id) || !event.starts_at || !event.ends_at) {
    return false;
  }
  const starts = Date.parse(event.starts_at);
  return (
    (offered || starts >= now.getTime()) &&
    starts <= now.getTime() + CALENDAR_SYNC.windowDays * DAY
  );
}

export function reconcile(
  event: GoogleEvent,
  held: {
    round?: InterviewRound | null;
    app?: Company;
    suggestion?: Pick<CalendarSuggestion, 'etag'> | null;
    dismissed?: boolean;
  },
  /** The calendar's own zone, for an event that has none. */
  zone: string,
  now: Date,
): SyncAction {
  const { round, suggestion } = held;
  if (round) {
    if (round.status === 'completed') return { type: 'none' };
    if (event.cancelled) {
      return round.google?.gone
        ? { type: 'none' }
        : { type: 'cancel_round', ...eventDeleted(round, now) };
    }
    /* Made all-day in Google: the app's events have a start time, so it keeps
       the last one it had. */
    if (!event.starts_at || !event.ends_at) return { type: 'none' };
    const link = liveLink(round);
    if (
      link &&
      (link.etag === event.etag ||
        Date.parse(event.updated) < Date.parse(link.updated))
    ) {
      return { type: 'none' };
    }
    const merged = mergeEvent(round, event, held.app, zone, now);
    if (round.status === 'cancelled') {
      const gone = round.google?.gone;
      if (gone) {
        /* Deleted in Google, and there again: the owner took that back — unless
           they had cancelled it here, or this was read just before. */
        return gone.cancelled && Date.parse(event.updated) > Date.parse(gone.at)
          ? { type: 'update_round', ...backOn(merged.next, round, now) }
          : { type: 'none' };
      }
      /* The app deleted it and the change is still on its way. */
      if (round.google?.origin === 'app') return { type: 'none' };
    }
    return { type: 'update_round', ...merged };
  }
  if (held.dismissed || !isOffered(event, Boolean(suggestion), now)) {
    return suggestion ? { type: 'remove_suggestion' } : { type: 'none' };
  }
  if (!suggestion) return { type: 'suggest' };
  return suggestion.etag === event.etag
    ? { type: 'none' }
    : { type: 'update_suggestion' };
}

/** The suggestion an offered event becomes. */
export function suggestionOf(
  event: GoogleEvent,
  ids: { id: string; owner_id: string },
  zone: string,
): CalendarSuggestion {
  const shared = sharedOfEvent(event);
  const ends_at = instant(event.ends_at ?? shared.starts_at);
  return {
    ...ids,
    event_id: event.id,
    ...(event.series_id && { series_id: event.series_id }),
    title: shared.title,
    starts_at: shared.starts_at,
    ends_at,
    time_zone: event.time_zone ?? zone,
    ...(shared.location && { location: shared.location }),
    ...(shared.meeting_url && { meeting_url: shared.meeting_url }),
    ...(event.url && { url: event.url }),
    own: event.own,
    etag: event.etag,
    updated: event.updated,
    expires_at: new Date(
      Date.parse(ends_at) + CALENDAR_SYNC.suggestionDays * DAY,
    ).toISOString(),
  };
}

/** Adding a suggestion: a normal round with no application yet. */
export function roundOfSuggestion(
  s: CalendarSuggestion,
  id: string,
  now: Date,
): InterviewRound {
  const stamp = now.toISOString();
  const shared = sharedOfEvent({
    starts_at: s.starts_at,
    ends_at: s.ends_at,
    title: s.title,
    location: s.location ?? '',
    conference_url: s.meeting_url,
  });
  return {
    id,
    owner_id: s.owner_id,
    kind: 'other',
    ...(shared.title && { title: shared.title }),
    starts_at: shared.starts_at,
    time_zone: s.time_zone,
    ...(shared.duration_minutes && {
      duration_minutes: shared.duration_minutes,
    }),
    ...(shared.meeting_url
      ? { format: 'video' as const, meeting_url: shared.meeting_url }
      : shared.location && { format: 'in_person' as const }),
    ...(shared.location && { location: shared.location }),
    status: 'scheduled',
    version: 1,
    created_at: stamp,
    updated_at: stamp,
    google: {
      event_id: s.event_id,
      ...(s.series_id && { series_id: s.series_id }),
      origin: 'google',
      own: s.own,
      etag: s.etag,
      updated: s.updated,
      ...(s.url && { url: s.url }),
      agreed: shared,
    },
  };
}
