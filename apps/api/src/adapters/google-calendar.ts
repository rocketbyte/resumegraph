import { z } from 'zod';
import {
  CALENDAR_SYNC,
  GoogleAccessRevokedError,
  GoogleEventConflictError,
  GoogleEventMissingError,
  GoogleRequestError,
  GoogleSyncExpiredError,
  GoogleUnavailableError,
  isValidTimeZone,
  placeText,
  type GoogleAccess,
  type GoogleCalendar,
  type GoogleEvent,
  type GoogleEventWrite,
} from '@resumegraph/core';

/**
 * The one `GoogleCalendar` adapter (`google-calendar-sync`, #177): the Calendar
 * API's six event methods and OAuth, through `fetch`. Google's wire names and
 * status codes stop here.
 *
 * What is never asked for is never held: `fields` leaves out the description,
 * and of the guests asks only for the owner's own answer.
 */

const API = 'https://www.googleapis.com/calendar/v3';
const EVENTS = `${API}/calendars/primary/events`;
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const REVOKE_URL = 'https://oauth2.googleapis.com/revoke';
const CONSENT_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TIMEOUT_MS = 15_000;

/** The private property that carries a meeting link next to a place. */
const MEETING_PROPERTY = 'resumegraph_meeting';
const ROUND_PROPERTY = 'resumegraph_round';

const EVENT_FIELDS = [
  'id',
  'status',
  'etag',
  'updated',
  'htmlLink',
  'summary',
  'location',
  'start',
  'end',
  'recurringEventId',
  'eventType',
  'hangoutLink',
  'conferenceData/entryPoints(entryPointType,uri)',
  'organizer/self',
  'attendees(self,responseStatus)',
  'extendedProperties/private',
].join(',');

const TimeWire = z.object({
  dateTime: z.string().optional(),
  timeZone: z.string().optional(),
});
const EventWire = z.object({
  id: z.string(),
  status: z.string().optional(),
  etag: z.string().default(''),
  updated: z.string().optional(),
  htmlLink: z.string().optional(),
  summary: z.string().default(''),
  location: z.string().default(''),
  start: TimeWire.optional(),
  end: TimeWire.optional(),
  recurringEventId: z.string().optional(),
  eventType: z.string().default('default'),
  hangoutLink: z.string().optional(),
  conferenceData: z
    .object({
      entryPoints: z
        .array(
          z.object({
            entryPointType: z.string().optional(),
            uri: z.string().optional(),
          }),
        )
        .default([]),
    })
    .optional(),
  organizer: z.object({ self: z.boolean().default(false) }).optional(),
  attendees: z
    .array(
      z.object({
        self: z.boolean().default(false),
        responseStatus: z.string().optional(),
      }),
    )
    .default([]),
  extendedProperties: z
    .object({ private: z.record(z.string(), z.string()).default({}) })
    .optional(),
});
const PageWire = z.object({
  summary: z.string().default(''),
  timeZone: z.string().default('UTC'),
  items: z.array(EventWire).default([]),
  nextPageToken: z.string().optional(),
  nextSyncToken: z.string().optional(),
});
const TokenWire = z.object({
  access_token: z.string(),
  expires_in: z.number(),
  refresh_token: z.string().optional(),
  scope: z.string().default(''),
});
const ChannelWire = z.object({
  resourceId: z.string(),
  expiration: z.coerce.number(),
});
const ErrorWire = z.object({
  error: z.union([
    z.string(),
    z.object({
      status: z.string().optional(),
      errors: z.array(z.object({ reason: z.string().optional() })).optional(),
    }),
  ]),
});

function toEvent(wire: z.infer<typeof EventWire>): GoogleEvent {
  const zone = wire.start?.timeZone;
  const conference =
    wire.hangoutLink ??
    wire.conferenceData?.entryPoints.find((e) => e.entryPointType === 'video')
      ?.uri;
  const meeting = wire.extendedProperties?.private[MEETING_PROPERTY];
  return {
    id: wire.id,
    ...(wire.recurringEventId && { series_id: wire.recurringEventId }),
    cancelled: wire.status === 'cancelled',
    ...(wire.start?.dateTime && { starts_at: wire.start.dateTime }),
    ...(wire.end?.dateTime && { ends_at: wire.end.dateTime }),
    ...(zone && isValidTimeZone(zone) && { time_zone: zone }),
    type: wire.eventType,
    title: wire.summary,
    location: wire.location,
    ...(conference && { conference_url: conference }),
    ...(meeting !== undefined && { app_meeting_url: meeting }),
    declined: wire.attendees.some(
      (a) => a.self && a.responseStatus === 'declined',
    ),
    own: wire.organizer?.self ?? false,
    etag: wire.etag,
    updated: wire.updated ?? new Date(0).toISOString(),
    ...(wire.htmlLink && { url: wire.htmlLink }),
  };
}

function toBody(event: GoogleEventWrite, existing = false) {
  const at = (dateTime: string, timeZone: string) => ({
    dateTime,
    timeZone,
    /* A patch is merged: an event made all-day would keep its date as well. */
    ...(existing && { date: null }),
  });
  const own = {
    ...(event.round_id && { [ROUND_PROPERTY]: event.round_id }),
    ...(event.place && { [MEETING_PROPERTY]: event.place.meeting_url }),
  };
  return {
    ...(event.title !== undefined && { summary: event.title }),
    ...(event.description !== undefined && { description: event.description }),
    ...(event.time && {
      start: at(event.time.starts_at, event.time.time_zone),
      end: at(event.time.ends_at, event.time.time_zone),
    }),
    ...(event.place && { location: placeText(event.place) }),
    ...(event.restore && { status: 'confirmed' }),
    ...(Object.keys(own).length > 0 && {
      extendedProperties: { private: own },
    }),
  };
}

/** Google's machine-readable reason. Its message is never read: it may quote the event. */
async function reasonOf(res: Response): Promise<string> {
  const parsed = ErrorWire.safeParse(await res.json().catch(() => null));
  if (!parsed.success) return 'unknown';
  const { error } = parsed.data;
  if (typeof error === 'string') return error.slice(0, 64);
  return (error.errors?.[0]?.reason ?? error.status ?? 'unknown').slice(0, 64);
}

const LIMITED = /rateLimitExceeded|quotaExceeded|RESOURCE_EXHAUSTED/i;
const NO_SCOPE = /insufficientPermissions|PERMISSION_DENIED|SCOPE/;

export interface GoogleCalendarConfig {
  clientId: string;
  clientSecret: string;
  /** The web app's return page. */
  redirectUrl: string;
  /** Where Google announces changes. Empty: the scheduled check does the work. */
  webhookUrl?: string;
  fetch?: typeof fetch;
}

export function createGoogleCalendar(
  config: GoogleCalendarConfig,
): GoogleCalendar {
  const doFetch = config.fetch ?? fetch;

  async function send(url: string, init: RequestInit): Promise<Response> {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    try {
      return await doFetch(url, {
        ...init,
        signal: init.signal ? AbortSignal.any([init.signal, timeout]) : timeout,
      });
    } catch {
      /* The cause is dropped: a fetch error can name the address asked for. */
      throw new GoogleUnavailableError();
    }
  }

  async function call(
    access: GoogleAccess,
    method: string,
    url: string,
    options: { body?: unknown; etag?: string } = {},
  ): Promise<Response> {
    const res = await send(url, {
      method,
      headers: {
        authorization: `Bearer ${access.token}`,
        ...(options.body !== undefined && {
          'content-type': 'application/json',
        }),
        ...(options.etag && { 'if-match': options.etag }),
      },
      ...(options.body !== undefined && {
        body: JSON.stringify(options.body),
      }),
      ...(access.signal && { signal: access.signal }),
    });
    if (res.ok) return res;
    const reason = await reasonOf(res);
    if (res.status === 401) throw new GoogleAccessRevokedError();
    if (res.status === 429 || res.status >= 500) {
      throw new GoogleUnavailableError(res.status);
    }
    if (res.status === 403) {
      if (LIMITED.test(reason)) throw new GoogleUnavailableError(403);
      if (NO_SCOPE.test(reason)) throw new GoogleAccessRevokedError();
    }
    if (res.status === 412) throw new GoogleEventConflictError('changed');
    if (res.status === 409) throw new GoogleEventConflictError('exists');
    if (res.status === 404 || res.status === 410) {
      throw new GoogleEventMissingError();
    }
    throw new GoogleRequestError(res.status, reason);
  }

  async function token(
    form: Record<string, string>,
    signal?: AbortSignal,
  ): Promise<z.infer<typeof TokenWire>> {
    const res = await send(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        ...form,
        client_id: config.clientId,
        client_secret: config.clientSecret,
      }).toString(),
      ...(signal && { signal }),
    });
    if (res.ok) return TokenWire.parse(await res.json());
    const reason = await reasonOf(res);
    if (reason === 'invalid_grant') throw new GoogleAccessRevokedError();
    if (res.status === 429 || res.status >= 500) {
      throw new GoogleUnavailableError(res.status);
    }
    throw new GoogleRequestError(res.status, reason);
  }

  const eventUrl = (id: string, query: Record<string, string> = {}) =>
    `${EVENTS}/${encodeURIComponent(id)}?${new URLSearchParams(query)}`;
  const eventFrom = async (res: Response) =>
    toEvent(EventWire.parse(await res.json()));
  /* Google's default emails guests outside the owner's organization. */
  const silent = { sendUpdates: 'none', fields: EVENT_FIELDS };

  return {
    consentUrl({ state, challenge }) {
      const query = new URLSearchParams({
        client_id: config.clientId,
        redirect_uri: config.redirectUrl,
        response_type: 'code',
        scope: CALENDAR_SYNC.scope,
        access_type: 'offline',
        prompt: 'consent',
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
      });
      return `${CONSENT_URL}?${query}`;
    },

    async exchangeCode({ code, verifier }) {
      const granted = await token({
        grant_type: 'authorization_code',
        code,
        code_verifier: verifier,
        redirect_uri: config.redirectUrl,
      });
      return {
        access_token: granted.access_token,
        expires_in: granted.expires_in,
        ...(granted.refresh_token && { refresh_token: granted.refresh_token }),
        scopes: granted.scope.split(' ').filter(Boolean),
      };
    },

    async refresh(refresh_token, signal) {
      const { access_token, expires_in } = await token(
        { grant_type: 'refresh_token', refresh_token },
        signal,
      );
      return { access_token, expires_in };
    },

    async revoke(value, signal) {
      const res = await send(REVOKE_URL, {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ token: value }).toString(),
        ...(signal && { signal }),
      });
      if (res.ok) return;
      const reason = await reasonOf(res);
      /* Already withdrawn, which is what was asked for. */
      if (reason === 'invalid_token') return;
      if (res.status === 429 || res.status >= 500) {
        throw new GoogleUnavailableError(res.status);
      }
      throw new GoogleRequestError(res.status, reason);
    },

    async list(access, query, page) {
      const params = new URLSearchParams({
        singleEvents: 'true',
        eventTypes: 'default',
        maxResults: '250',
        fields: `summary,timeZone,nextPageToken,nextSyncToken,items(${EVENT_FIELDS})`,
        ...('sync_token' in query
          ? { syncToken: query.sync_token }
          : { timeMin: query.from, timeMax: query.to }),
        ...(page && { pageToken: page }),
      });
      let res: Response;
      try {
        res = await call(access, 'GET', `${EVENTS}?${params}`);
      } catch (error) {
        if (error instanceof GoogleEventMissingError) {
          throw new GoogleSyncExpiredError();
        }
        throw error;
      }
      const wire = PageWire.parse(await res.json());
      return {
        events: wire.items.map(toEvent),
        calendar_name: wire.summary,
        time_zone: isValidTimeZone(wire.timeZone) ? wire.timeZone : 'UTC',
        ...(wire.nextPageToken && { next_page: wire.nextPageToken }),
        ...(wire.nextSyncToken && { sync_token: wire.nextSyncToken }),
      };
    },

    async get(access, id) {
      return eventFrom(
        await call(access, 'GET', eventUrl(id, { fields: EVENT_FIELDS })),
      );
    },

    async insert(access, id, event) {
      return eventFrom(
        await call(access, 'POST', `${EVENTS}?${new URLSearchParams(silent)}`, {
          body: { id, ...toBody(event) },
        }),
      );
    },

    async patch(access, id, event, etag) {
      return eventFrom(
        await call(access, 'PATCH', eventUrl(id, silent), {
          body: toBody(event, true),
          etag,
        }),
      );
    },

    async delete(access, id) {
      try {
        await call(access, 'DELETE', eventUrl(id, { sendUpdates: 'none' }));
      } catch (error) {
        if (!(error instanceof GoogleEventMissingError)) throw error;
      }
    },

    async watch(access, channel) {
      if (!config.webhookUrl) {
        throw new GoogleRequestError(0, 'no_webhook_address');
      }
      const res = await call(access, 'POST', `${EVENTS}/watch`, {
        body: {
          id: channel.id,
          token: channel.token,
          type: 'web_hook',
          address: config.webhookUrl,
          expiration: String(Date.parse(channel.expires_at)),
        },
      });
      const wire = ChannelWire.parse(await res.json());
      return {
        resource_id: wire.resourceId,
        expires_at: new Date(wire.expiration).toISOString(),
      };
    },

    async stopWatching(access, channel) {
      try {
        await call(access, 'POST', `${API}/channels/stop`, {
          body: { id: channel.id, resourceId: channel.resource_id },
        });
      } catch (error) {
        if (!(error instanceof GoogleEventMissingError)) throw error;
      }
    },
  };
}
