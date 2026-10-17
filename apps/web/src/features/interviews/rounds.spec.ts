import { describe, expect, it } from 'vitest';
import {
  dayKey,
  googleCalendarUrl,
  monthGrid,
  roundWhen,
  startOfWeek,
} from './rounds';

describe('days', () => {
  it('starts a week on the day the locale starts it', () => {
    const thursday = new Date(2026, 9, 22);
    expect(dayKey(startOfWeek(thursday, 1))).toBe('2026-10-19');
    expect(dayKey(startOfWeek(thursday, 0))).toBe('2026-10-18');
  });

  it('lays a month out in whole weeks', () => {
    const grid = monthGrid(new Date(2026, 9, 1), 1);
    expect(grid.length % 7).toBe(0);
    expect(dayKey(grid[0] as Date)).toBe('2026-09-28');
    expect(dayKey(grid.at(-1) as Date)).toBe('2026-11-01');
  });
});

describe('a round in two zones', () => {
  it('shows the viewer’s time, and the arranged zone’s when it differs', () => {
    const when = roundWhen(
      { starts_at: '2026-10-20T15:00:00.000Z', time_zone: 'America/Chicago' },
      'Europe/Berlin',
    );
    expect(when.local).toMatch(/5:00|17:00/);
    expect(when.own).toContain('10:00');
    expect(when.own).toContain('Chicago');
  });

  it('shows one time when the zones agree', () => {
    const when = roundWhen(
      { starts_at: '2026-10-20T15:00:00.000Z', time_zone: 'America/Chicago' },
      'America/Chicago',
    );
    expect(when.own).toBeUndefined();
  });
});

describe('the Google Calendar link', () => {
  it('prefills the event without prep notes', () => {
    const url = new URL(
      googleCalendarUrl(
        {
          id: 'r1',
          application_id: 'a1',
          kind: 'technical',
          starts_at: '2026-10-20T15:00:00.000Z',
          time_zone: 'America/Chicago',
          duration_minutes: 45,
          prep_notes: 'PREP',
          status: 'scheduled',
          version: 1,
          created_at: '2026-10-01T00:00:00.000Z',
          updated_at: '2026-10-01T00:00:00.000Z',
        },
        { title: 'Analyst', company: 'Acme' },
        'https://app.example/applications/a1',
      ),
    );
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('dates')).toBe(
      '20261020T150000Z/20261020T154500Z',
    );
    expect(url.toString()).not.toContain('PREP');
  });
});
