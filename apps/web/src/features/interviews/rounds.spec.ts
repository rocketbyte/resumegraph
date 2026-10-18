import { describe, expect, it } from 'vitest';
import { dayKey, monthGrid, roundWhen } from './rounds';

describe('days', () => {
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
});
