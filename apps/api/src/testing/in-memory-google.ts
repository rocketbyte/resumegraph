import { randomUUID } from 'node:crypto';

/**
 * Google, in memory, at the wire: a `fetch` that answers the OAuth and Calendar
 * addresses the adapter calls, with Google's own names, codes and rules — one
 * use of a code, `If-Match`, ids that stay taken after a delete, sync tokens
 * that report deletions. What the app must not do is recorded, not prevented.
 */

export interface WireEvent {
  id: string;
  status: string;
  etag: string;
  updated: string;
  summary?: string;
  description?: string;
  location?: string;
  start?: { dateTime?: string; date?: string; timeZone?: string };
  end?: { dateTime?: string; date?: string; timeZone?: string };
  recurringEventId?: string;
  eventType?: string;
  hangoutLink?: string;
  htmlLink?: string;
  organizer?: { email?: string; self?: boolean };
  attendees?: { email?: string; self?: boolean; responseStatus?: string }[];
  extendedProperties?: { private?: Record<string, string> };
}

const SCOPE = 'https://www.googleapis.com/auth/calendar.events.owned';

export function createInMemoryGoogle(calendarName = 'ana@example.com') {
  const events = new Map<string, WireEvent & { change: number }>();
  const codes = new Map<string, { challenge: string; scope: string }>();
  const refreshTokens = new Set<string>();
  const accessTokens = new Set<string>();
  const channels = new Map<string, { token: string; address: string }>();
  /** Every calendar request: method, path and query. */
  const requests: { method: string; url: URL }[] = [];
  let change = 0;
  let oldestToken = 0;
  let down = false;
  let grantedScope = SCOPE;
  let meanwhile: { path: string; act: () => Promise<unknown> } | undefined;

  const put = (
    event: Omit<WireEvent, 'etag' | 'updated' | 'status'> & Partial<WireEvent>,
  ) => {
    change += 1;
    const next = {
      status: 'confirmed',
      eventType: 'default',
      htmlLink: `https://www.google.com/calendar/event?eid=${event.id}`,
      ...event,
      etag: `"${change}"`,
      updated: event.updated ?? new Date().toISOString(),
      change,
    };
    events.set(event.id, next);
    return next;
  };
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  const refuse = (status: number, reason: string) =>
    json({ error: { code: status, errors: [{ reason }] } }, status);
  const visible = ({
    change: _change,
    ...event
  }: WireEvent & { change: number }) => event;

  function token(form: URLSearchParams): Response {
    const access = `access-${randomUUID()}`;
    if (form.get('grant_type') === 'refresh_token') {
      if (!refreshTokens.has(form.get('refresh_token') ?? '')) {
        return json({ error: 'invalid_grant' }, 400);
      }
      accessTokens.add(access);
      return json({ access_token: access, expires_in: 3600 });
    }
    const code = form.get('code') ?? '';
    const found = codes.get(code);
    codes.delete(code);
    if (!found || !form.get('code_verifier')) {
      return json({ error: 'invalid_grant' }, 400);
    }
    const refresh = `refresh-${randomUUID()}`;
    refreshTokens.add(refresh);
    accessTokens.add(access);
    return json({
      access_token: access,
      expires_in: 3600,
      refresh_token: refresh,
      scope: found.scope,
    });
  }

  function list(query: URLSearchParams): Response {
    const since = query.get('syncToken');
    if (since !== null && Number(since) < oldestToken) {
      return refuse(410, 'fullSyncRequired');
    }
    const from = Date.parse(query.get('timeMin') ?? '');
    const to = Date.parse(query.get('timeMax') ?? '');
    const time = (at?: { dateTime?: string; date?: string }) =>
      Date.parse(at?.dateTime ?? at?.date ?? '');
    const found = [...events.values()].filter((e) =>
      since !== null
        ? e.change > Number(since)
        : e.status !== 'cancelled' && time(e.end) > from && time(e.start) < to,
    );
    /* Two at a time, so reading every page matters. */
    const offset = Number(query.get('pageToken') ?? 0);
    const more = offset + 2 < found.length;
    return json({
      summary: calendarName,
      timeZone: 'America/Santo_Domingo',
      items: found
        .slice(offset, offset + 2)
        .map((e) =>
          e.status === 'cancelled'
            ? { id: e.id, status: e.status, etag: e.etag }
            : visible(e),
        ),
      ...(more
        ? { nextPageToken: String(offset + 2) }
        : { nextSyncToken: String(change) }),
    });
  }

  function calendar(method: string, url: URL, init: RequestInit): Response {
    const headers = new Headers(init.headers);
    const bearer = headers.get('authorization')?.replace('Bearer ', '') ?? '';
    if (!accessTokens.has(bearer)) return refuse(401, 'authError');
    requests.push({ method, url });
    const body = init.body ? JSON.parse(String(init.body)) : {};
    const path = url.pathname.replace('/calendar/v3', '');
    if (path === '/channels/stop') {
      channels.delete(body.id);
      return new Response(null, { status: 204 });
    }
    if (path === '/calendars/primary/events/watch') {
      channels.set(body.id, { token: body.token, address: body.address });
      return json({
        id: body.id,
        resourceId: 'resource-1',
        expiration: body.expiration,
      });
    }
    if (path === '/calendars/primary/events') {
      if (method === 'GET') return list(url.searchParams);
      if (events.has(body.id)) return refuse(409, 'duplicate');
      return json(visible(put({ ...body, organizer: { self: true } })));
    }
    const id = decodeURIComponent(path.split('/').at(-1) ?? '');
    const event = events.get(id);
    if (!event) return refuse(404, 'notFound');
    if (method === 'GET') return json(visible(event));
    const expected = headers.get('if-match');
    if (expected && expected !== event.etag) {
      return refuse(412, 'conditionNotMet');
    }
    if (method === 'DELETE') {
      if (event.status === 'cancelled') return refuse(410, 'deleted');
      put({ ...event, status: 'cancelled', updated: undefined });
      return new Response(null, { status: 204 });
    }
    return json(
      visible(
        put({
          ...event,
          ...body,
          extendedProperties: {
            private: {
              ...event.extendedProperties?.private,
              ...body.extendedProperties?.private,
            },
          },
          updated: undefined,
        }),
      ),
    );
  }

  return {
    fetch: (async (input: string | URL | Request, init: RequestInit = {}) => {
      if (down) throw new TypeError('fetch failed');
      const url = new URL(String(input));
      const method = init.method ?? 'GET';
      if (url.href === 'https://oauth2.googleapis.com/token') {
        return token(new URLSearchParams(String(init.body)));
      }
      if (url.href === 'https://oauth2.googleapis.com/revoke') {
        refreshTokens.clear();
        accessTokens.clear();
        return json({});
      }
      if (url.hostname === 'www.googleapis.com') {
        const answer = calendar(method, url, init);
        if (meanwhile && url.pathname.endsWith(meanwhile.path)) {
          const { act } = meanwhile;
          meanwhile = undefined;
          await act();
        }
        return answer;
      }
      throw new Error(`unexpected address: ${url.origin}`);
    }) as typeof fetch,

    /** The owner agrees on Google's page: what comes back in the address. */
    consent(consentUrl: string) {
      const query = new URL(consentUrl).searchParams;
      const code = randomUUID();
      codes.set(code, {
        challenge: query.get('code_challenge') ?? '',
        scope: grantedScope,
      });
      return { code, state: query.get('state') ?? '' };
    },
    put,
    get: (id: string) => events.get(id),
    live: () => [...events.values()].filter((e) => e.status !== 'cancelled'),
    remove(id: string) {
      const event = events.get(id);
      if (event) put({ ...event, status: 'cancelled', updated: undefined });
    },
    channels,
    requests,
    refreshTokens,
    grant(scope: string) {
      grantedScope = scope;
    },
    /** The owner removes the app in their Google account. */
    withdraw() {
      refreshTokens.clear();
      accessTokens.clear();
    },
    /** Every sync position handed out so far is too old. */
    expireSync() {
      change += 1;
      oldestToken = change;
    },
    setDown(value: boolean) {
      down = value;
    },
    /** Do something while the next request to this path is being answered. */
    during(path: string, act: () => Promise<unknown>) {
      meanwhile = { path, act };
    },
    rename(name: string) {
      calendarName = name;
    },
    /** Another person's account from here on, its calendar named the same. */
    switchAccount() {
      events.clear();
      refreshTokens.clear();
      accessTokens.clear();
    },
  };
}
