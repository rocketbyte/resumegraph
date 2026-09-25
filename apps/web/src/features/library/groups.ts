import { m } from '../../i18n/index.js';
export type RecencyKey = 'today' | 'week' | 'month' | 'earlier';

const RECENCY_LABEL: Record<RecencyKey, () => string> = {
  today: m.recency_today,
  week: m.recency_week,
  month: m.recency_month,
  earlier: m.recency_earlier,
};

const ORDER: RecencyKey[] = ['today', 'week', 'month', 'earlier'];
const DAY = 24 * 60 * 60 * 1000;

function startOfDay(at: Date): number {
  return new Date(at.getFullYear(), at.getMonth(), at.getDate()).getTime();
}

/** Which heading a date falls under, by calendar day in the reader's timezone. */
export function recencyOf(iso: string, now: Date = new Date()): RecencyKey {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return 'earlier';
  const days = (startOfDay(now) - startOfDay(at)) / DAY;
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
): { key: RecencyKey; label: string; items: T[] }[] {
  const buckets = new Map<RecencyKey, T[]>();
  for (const item of items) {
    const key = recencyOf(item.created_at, now);
    buckets.set(key, [...(buckets.get(key) ?? []), item]);
  }
  return ORDER.filter((key) => buckets.has(key)).map((key) => ({
    key,
    label: RECENCY_LABEL[key](),
    items: buckets.get(key) as T[],
  }));
}
