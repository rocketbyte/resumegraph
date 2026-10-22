import { describe, expect, it } from 'vitest';
import type { InterviewRoundView } from './interview-round.js';
import {
  dueSortOf,
  newReminder,
  snoozeDue,
  type ReminderView,
} from './reminder.js';
import {
  bucketUpNext,
  daysSince,
  deriveSuggestions,
  type UpNextItem,
} from './suggestions.js';

const now = new Date('2026-10-16T12:00:00.000Z');
const tz = 'UTC';
const ago = (days: number, hour = 12) =>
  new Date(
    now.getTime() - days * 86_400_000 + (hour - 12) * 3_600_000,
  ).toISOString();

function app(over: Record<string, unknown> = {}) {
  return {
    id: 'a1',
    title: 'Data Analyst',
    company: 'Acme',
    stage: 'applied' as const,
    stage_history: [{ stage: 'applied' as const, at: ago(7) }],
    ...over,
  };
}

function round(over: Partial<InterviewRoundView> = {}): InterviewRoundView {
  return {
    id: 'r1',
    application_id: 'a1',
    kind: 'technical',
    starts_at: ago(1),
    time_zone: tz,
    duration_minutes: 60,
    status: 'completed',
    version: 1,
    created_at: ago(5),
    updated_at: ago(1),
    ...over,
  };
}

const derive = (
  applications: ReturnType<typeof app>[],
  rounds: InterviewRoundView[] = [],
  openReminders: Pick<ReminderView, 'suggestion_key'>[] = [],
  at = now,
  timeZone = tz,
) =>
  deriveSuggestions({ applications, rounds, openReminders, now: at, timeZone });

describe('follow up and close out', () => {
  it('suggests a follow-up at seven quiet days, not at six', () => {
    expect(derive([app()]).map((s) => s.kind)).toEqual(['follow_up']);
    expect(
      derive([app({ stage_history: [{ stage: 'applied', at: ago(6) }] })]),
    ).toEqual([]);
  });

  it('suggests closing out at thirty days in Applied instead', () => {
    expect(
      derive([app({ stage_history: [{ stage: 'applied', at: ago(30) }] })]).map(
        (s) => s.kind,
      ),
    ).toEqual(['close_out']);
  });

  it('a dismissal holds for that quiet period only', () => {
    const first = derive([app()])[0];
    const dismissed = app({ dismissed_suggestions: [first?.key] });
    expect(derive([dismissed])).toEqual([]);
    const moved = app({
      dismissed_suggestions: [first?.key],
      stage: 'screening',
      stage_history: [
        { stage: 'applied', at: ago(20) },
        { stage: 'screening', at: ago(8) },
      ],
    });
    expect(derive([moved]).map((s) => s.kind)).toEqual(['follow_up']);
  });

  it('is not suggested while a reminder for it is open', () => {
    const key = derive([app()])[0]?.key;
    expect(derive([app()], [], [{ suggestion_key: key }])).toEqual([]);
  });

  it('counts days where the owner lives', () => {
    const entered = '2026-10-09T23:30:00.000Z';
    expect(daysSince(entered, now, 'UTC')).toBe(7);
    expect(daysSince(entered, now, 'Asia/Tokyo')).toBe(6);
  });
});

describe('rounds', () => {
  it('suggests a thank-you after a round, until it is recorded as sent', () => {
    expect(
      derive([app({ stage: 'interviewing' })], [round()]).map((s) => s.kind),
    ).toEqual(['thank_you']);
    expect(
      derive(
        [app({ stage: 'interviewing' })],
        [round({ thank_you_sent_at: ago(0) })],
      ),
    ).toEqual([]);
  });

  it('asks for the outcome of a round left scheduled a day after it ended', () => {
    const kinds = derive(
      [app({ stage: 'interviewing' })],
      [round({ status: 'scheduled', starts_at: ago(2) })],
    ).map((s) => s.kind);
    expect(kinds).toContain('record_outcome');
  });

  it('says nothing without the data', () => {
    expect(derive([app({ stage: 'interviewing', stage_history: [] })])).toEqual(
      [],
    );
  });
});

describe('deadlines', () => {
  it('warns of a saved application’s deadline three days out', () => {
    expect(
      derive([app({ stage: 'saved', deadline: '2026-10-19' })]).map(
        (s) => s.kind,
      ),
    ).toEqual(['deadline']);
    expect(derive([app({ stage: 'saved', deadline: '2026-10-21' })])).toEqual(
      [],
    );
  });
});

describe('reminders', () => {
  it('keeps a day-only reminder a day, and snoozes from today when overdue', () => {
    const r = newReminder(
      {
        title: 'Send portfolio',
        due: { date: '2026-10-10' },
        time_zone: 'Europe/Berlin',
      },
      { id: 'm1', owner_id: 'u1' },
      now,
    );
    expect(r.due).toEqual({ date: '2026-10-10' });
    expect(r.due_sort).toBe('2026-10-09T22:00:00.000Z');
    expect(snoozeDue(r.due, 1, now, tz)).toEqual({ date: '2026-10-17' });
  });

  it('a timed reminder keeps its time of day when snoozed', () => {
    const due = { at: '2026-10-20T08:00:00.000Z', time_zone: 'Europe/Berlin' };
    expect(snoozeDue(due, 7, now, tz)).toEqual({
      at: '2026-10-27T09:00:00.000Z',
      time_zone: 'Europe/Berlin',
    });
    expect(dueSortOf(due)).toBe(due.at);
  });
});

describe('Up next', () => {
  it('buckets by day, and never calls a round overdue', () => {
    const reminder = (id: string, date: string): UpNextItem => ({
      type: 'reminder',
      reminder: newReminder(
        { title: id, due: { date } },
        { id, owner_id: 'u1' },
        now,
      ),
    });
    const items: UpNextItem[] = [
      reminder('late', '2026-10-14'),
      reminder('today', '2026-10-16'),
      reminder('friday', '2026-10-20'),
      reminder('later', '2026-10-30'),
      {
        type: 'round',
        id: 'r1',
        application_id: 'a1',
        company: 'Acme',
        title: 'Analyst',
        kind: 'technical',
        starts_at: ago(2),
        time_zone: tz,
      },
    ];
    const up = bucketUpNext(items, now, tz);
    const ids = (list: UpNextItem[]) =>
      list.map((i) => (i.type === 'reminder' ? i.reminder.id : i.type));
    expect(ids(up.overdue)).toEqual(['late']);
    expect(ids(up.today)).toEqual(['today']);
    expect(ids(up.week)).toEqual(['friday']);
    expect(up.counts).toEqual({ overdue: 1, today: 1 });
  });
});
