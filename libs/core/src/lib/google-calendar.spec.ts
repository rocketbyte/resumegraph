import { describe, expect, it } from 'vitest';
import {
  editNeedsSending,
  eventChanges,
  eventOfRound,
  noteEdits,
  reconcile,
  roundOfSuggestion,
  sharedOfRound,
  suggestionOf,
  type GoogleEvent,
} from './google-calendar.js';
import type { InterviewRound } from './interview-round.js';

const NOW = new Date('2026-10-01T12:00:00.000Z');
const ZONE = 'America/Santo_Domingo';
const ACME = { title: 'Data Analyst', company: 'Acme' };

const invite: GoogleEvent = {
  id: 'event1',
  cancelled: false,
  type: 'default',
  title: 'Interview with Acme',
  location: 'Main St 1',
  conference_url: 'https://meet.example.com/abc',
  starts_at: '2026-10-06T10:00:00-05:00',
  ends_at: '2026-10-06T11:00:00-05:00',
  time_zone: 'America/Chicago',
  declined: false,
  own: false,
  etag: '"1"',
  updated: '2026-10-01T10:00:00.000Z',
  url: 'https://calendar.google.com/event?eid=1',
};

/** The invitation, added to the app. */
const added = (event: GoogleEvent = invite): InterviewRound => ({
  ...roundOfSuggestion(
    suggestionOf(event, { id: 's1', owner_id: 'u1' }, ZONE),
    'r1',
    NOW,
  ),
  application_id: 'a1',
  kind: 'technical',
  prep_notes: 'PREP',
});

const moved = {
  starts_at: '2026-10-09T09:00:00-05:00',
  ends_at: '2026-10-09T10:00:00-05:00',
  etag: '"2"',
  updated: '2026-10-01T10:05:00.000Z',
};

describe('what an event read from Google means', () => {
  const act = (
    event: Partial<GoogleEvent>,
    held: Parameters<typeof reconcile>[1] = {},
  ) => reconcile({ ...invite, ...event }, held, ZONE, NOW);

  it.each<[string, Partial<GoogleEvent>, Parameters<typeof act>[1], string]>([
    ['new', {}, {}, 'suggest'],
    ['declined', { declined: true }, {}, 'none'],
    ['all-day', { starts_at: undefined, ends_at: undefined }, {}, 'none'],
    ['focus time', { type: 'focusTime' }, {}, 'none'],
    ['already over', { starts_at: '2026-09-30T10:00:00Z' }, {}, 'none'],
    ['in seven months', { starts_at: '2027-05-01T10:00:00Z' }, {}, 'none'],
    ['made by the app', { id: `rg${'a'.repeat(40)}` }, {}, 'none'],
    ['dismissed', {}, { dismissed: true }, 'none'],
    ['suggested, same', {}, { suggestion: { etag: '"1"' } }, 'none'],
    [
      'suggested, moved',
      moved,
      { suggestion: { etag: '"1"' } },
      'update_suggestion',
    ],
    [
      'suggested, deleted',
      { cancelled: true },
      { suggestion: { etag: '"1"' } },
      'remove_suggestion',
    ],
    [
      'suggested, then declined',
      { declined: true, etag: '"2"' },
      { suggestion: { etag: '"1"' } },
      'remove_suggestion',
    ],
    [
      'added, an older version read late',
      { ...moved, updated: '2026-10-01T09:00:00Z' },
      { round: added() },
      'none',
    ],
    ['added, unchanged', {}, { round: added() }, 'none'],
    ['added, moved', moved, { round: added() }, 'update_round'],
    ['added, deleted', { cancelled: true }, { round: added() }, 'cancel_round'],
    [
      'added, made all-day',
      { ...moved, starts_at: undefined },
      { round: added() },
      'none',
    ],
    [
      'completed, moved',
      moved,
      { round: { ...added(), status: 'completed' } },
      'none',
    ],
    [
      'completed, deleted',
      { cancelled: true },
      { round: { ...added(), status: 'completed' } },
      'none',
    ],
  ])('%s → %#', (_name, event, held, expected) => {
    expect(act(event, held).type).toBe(expected);
  });

  it('moves an added round and keeps what belongs to the app', () => {
    const action = act(moved, { round: added() });
    expect(action).toMatchObject({
      change: 'interview_rescheduled',
      next: {
        starts_at: '2026-10-09T14:00:00.000Z',
        duration_minutes: 60,
        application_id: 'a1',
        kind: 'technical',
        prep_notes: 'PREP',
        version: 2,
      },
    });
  });

  it('cancels a round deleted in Google and keeps its notes', () => {
    const action = act({ cancelled: true }, { round: added() });
    expect(action).toMatchObject({
      change: 'interview_cancelled',
      next: { status: 'cancelled', prep_notes: 'PREP' },
    });
  });
});

describe('the same event changed in both places', () => {
  const mine = { ...invite, own: true };
  const edit = (patch: Partial<InterviewRound>, at: string) => {
    const before = added(mine);
    return noteEdits(before, { ...before, ...patch }, new Date(at));
  };
  const merge = (round: InterviewRound, event: Partial<GoogleEvent>) => {
    const action = reconcile({ ...mine, ...event }, { round }, ZONE, NOW);
    if (action.type !== 'update_round') throw new Error(action.type);
    return action.next;
  };
  const time = '2026-10-07T15:00:00.000Z';

  it('does not take its own earlier write for a change made in Google', () => {
    const first = { starts_at: '2026-10-06T15:00:00.000Z' };
    const once = edit(first, '2026-10-01T10:00:00Z');
    const twice = noteEdits(
      once,
      { ...once, starts_at: time },
      new Date('2026-10-01T10:01:00Z'),
    );
    /* The first one lands late, after the second was made. */
    const next = merge(twice, {
      ...first,
      ends_at: '2026-10-06T16:00:00.000Z',
      etag: '"2"',
      updated: '2026-10-01T10:02:00.000Z',
    });
    expect(next.starts_at).toBe(time);
  });

  it('keeps a change made in only one place', () => {
    const next = merge(
      edit({ location: 'Room 9' }, '2026-10-01T10:00:00Z'),
      moved,
    );
    expect(next).toMatchObject({
      location: 'Room 9',
      starts_at: '2026-10-09T14:00:00.000Z',
    });
    /* The place is still to be sent, and nothing else. */
    expect(
      eventChanges(next, null, next.google!.agreed, 'https://app'),
    ).toEqual({
      place: {
        location: 'Room 9',
        meeting_url: 'https://meet.example.com/abc',
      },
    });
  });

  it('takes the later one when a field changed in both', () => {
    expect(
      merge(edit({ starts_at: time }, '2026-10-01T10:00:00Z'), moved).starts_at,
    ).toBe('2026-10-09T14:00:00.000Z');
    expect(
      merge(edit({ starts_at: time }, '2026-10-01T10:06:00Z'), moved).starts_at,
    ).toBe(time);
  });

  it('takes Google’s whenever someone else organizes it', () => {
    const next = merge(edit({ starts_at: time }, '2026-10-01T10:06:00Z'), {
      ...moved,
      own: false,
    });
    expect(next.starts_at).toBe('2026-10-09T14:00:00.000Z');
  });
});

describe('a round the app sends', () => {
  const round: InterviewRound = {
    id: 'r2',
    owner_id: 'u1',
    application_id: 'a1',
    kind: 'technical',
    starts_at: '2026-10-08T14:00:00.000Z',
    time_zone: ZONE,
    meeting_url: 'https://meet.example.com/xyz',
    location: 'Room 1',
    prep_notes: 'PREP',
    reflection: 'REFLECTION',
    status: 'scheduled',
    version: 1,
    created_at: NOW.toISOString(),
    updated_at: NOW.toISOString(),
  };

  it('carries what the event needs and no notes', () => {
    const write = eventOfRound(round, ACME, 'https://app/applications/a1');
    expect(write.title).toBe('Technical interview — Acme');
    expect(write.description).toContain('Data Analyst at Acme');
    expect(write.description).toContain('https://meet.example.com/xyz');
    expect(write.description).toContain('https://app/applications/a1');
    expect(JSON.stringify(write)).not.toMatch(/PREP|REFLECTION/);
  });

  it('takes the call added to its event in Google', () => {
    const plain = { ...round, meeting_url: undefined };
    const event = { ...invite, own: true, app_meeting_url: '' };
    const agreed = sharedOfRound(plain, ACME);
    const linked: InterviewRound = {
      ...plain,
      google: {
        event_id: invite.id,
        origin: 'app',
        own: true,
        etag: '"0"',
        updated: invite.updated,
        agreed,
      },
    };
    expect(
      reconcile(event, { round: linked, app: ACME }, ZONE, NOW),
    ).toMatchObject({ next: { meeting_url: invite.conference_url } });
  });

  it('is not changed by its own echo', () => {
    const write = eventOfRound(round, ACME, 'https://app');
    const echo: GoogleEvent = {
      ...invite,
      own: true,
      etag: '"9"',
      updated: NOW.toISOString(),
      conference_url: undefined,
      title: write.title as string,
      starts_at: write.time?.starts_at,
      ends_at: write.time?.ends_at,
      location: 'Room 1',
      app_meeting_url: write.place?.meeting_url,
    };
    const linked: InterviewRound = {
      ...round,
      google: {
        event_id: invite.id,
        origin: 'app',
        own: true,
        etag: '"8"',
        updated: NOW.toISOString(),
        agreed: sharedOfRound(round, ACME),
      },
    };
    const action = reconcile(echo, { round: linked, app: ACME }, ZONE, NOW);
    expect(action).toMatchObject({
      type: 'update_round',
      next: { version: 1, starts_at: round.starts_at },
    });
    expect(action).not.toHaveProperty('change');
    expect(action).not.toHaveProperty('next.title');
  });

  it('is sent again for a change Google holds, not for notes', () => {
    expect(editNeedsSending(round, { ...round, prep_notes: 'x' })).toBe(false);
    expect(editNeedsSending(round, { ...round, kind: 'final' })).toBe(true);
    expect(editNeedsSending(round, { ...round, status: 'cancelled' })).toBe(
      true,
    );
    const theirs = added({ ...invite, own: true });
    expect(editNeedsSending(theirs, { ...theirs, status: 'cancelled' })).toBe(
      false,
    );
  });
});
