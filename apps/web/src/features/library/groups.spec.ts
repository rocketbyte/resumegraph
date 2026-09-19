import { describe, expect, it } from 'vitest';
import { groupByRecency, recencyOf } from './groups';

const now = new Date(2026, 8, 18, 15, 0);
const daysAgo = (n: number, hour = 9) =>
  new Date(2026, 8, 18 - n, hour).toISOString();

describe('recencyOf', () => {
  it.each([
    [daysAgo(0, 1), 'today'],
    [daysAgo(1, 23), 'week'],
    [daysAgo(6), 'week'],
    [daysAgo(7), 'month'],
    [daysAgo(29), 'month'],
    [daysAgo(30), 'earlier'],
  ])('%s → %s', (iso, key) => {
    expect(recencyOf(iso, now)).toBe(key);
  });
});

describe('groupByRecency', () => {
  it('keeps the given order within each heading and drops empty ones', () => {
    const items = [
      { id: 'a', created_at: daysAgo(0) },
      { id: 'b', created_at: daysAgo(0, 8) },
      { id: 'c', created_at: daysAgo(60) },
    ];
    expect(
      groupByRecency(items, now).map((g) => [
        g.label,
        g.items.map((i) => i.id),
      ]),
    ).toEqual([
      ['Today', ['a', 'b']],
      ['Earlier', ['c']],
    ]);
  });
});
