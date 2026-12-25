import { zonedDateTime } from '@resumegraph/core';
import { activeZone, m } from '../../i18n/index.js';
export type RecencyKey = 'today' | 'week' | 'month' | 'earlier';

const RECENCY_LABEL: Record<RecencyKey, () => string> = {
  today: m.recency_today,
  week: m.recency_week,
  month: m.recency_month,
  earlier: m.recency_earlier,
};

const ORDER: RecencyKey[] = ['today', 'week', 'month', 'earlier'];
const DAY = 24 * 60 * 60 * 1000;

/** The instant's day in the account's zone, as a number days apart can be taken from. */
const dayOf = (at: Date, zone: string): number =>
  Date.parse(zonedDateTime(at, zone).date);

/** Which heading a date falls under, by calendar day in the account's zone. */
export function recencyOf(
  iso: string,
  now: Date = new Date(),
  zone: string = activeZone(),
): RecencyKey {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return 'earlier';
  const days = (dayOf(now, zone) - dayOf(at, zone)) / DAY;
  if (days <= 0) return 'today';
  if (days < 7) return 'week';
  if (days < 30) return 'month';
  return 'earlier';
}

/**
 * The library's date headings, in order, each holding its documents in the
 * order given. Empty groups are dropped, so a heading always has something
 * under it.
 */
export function groupByRecency<T extends { created_at: string }>(
  items: readonly T[],
  now: Date = new Date(),
  zone: string = activeZone(),
): { key: RecencyKey; label: string; items: T[] }[] {
  const buckets = new Map<RecencyKey, T[]>();
  for (const item of items) {
    const key = recencyOf(item.created_at, now, zone);
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  return ORDER.filter((key) => buckets.has(key)).map((key) => ({
    key,
    label: RECENCY_LABEL[key](),
    items: buckets.get(key) as T[],
  }));
}
