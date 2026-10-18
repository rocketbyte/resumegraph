import type { RunSummary, RunSummaryPage } from '@resumegraph/core';

/** Where a page ended: the last item's sort key. Opaque to callers. */
interface Cursor {
  created_at: string;
  run_id: string;
}

export function encodeCursor(summary: RunSummary): string {
  const cursor: Cursor = {
    created_at: summary.created_at,
    run_id: summary.run_id,
  };
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

/** The cursor's sort key, or null for one that is not ours. */
export function decodeCursor(cursor: string): Cursor | null {
  try {
    const value = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    ) as Partial<Cursor>;
    return typeof value.created_at === 'string' &&
      typeof value.run_id === 'string'
      ? { created_at: value.created_at, run_id: value.run_id }
      : null;
  } catch {
    return null;
  }
}

/** Newest first; the id breaks ties so two runs created together keep an order. */
export function byNewest(a: RunSummary, b: RunSummary): number {
  return (
    b.created_at.localeCompare(a.created_at) || b.run_id.localeCompare(a.run_id)
  );
}

/** A page of an already-sorted listing — the in-memory stores' paging. */
export function pageOf(
  sorted: RunSummary[],
  limit: number,
  cursor?: string,
): RunSummaryPage {
  const after = cursor ? decodeCursor(cursor) : null;
  const start = after
    ? sorted.findIndex(
        (s) =>
          byNewest(s, {
            ...s,
            created_at: after.created_at,
            run_id: after.run_id,
          }) > 0,
      )
    : 0;
  const rest = start < 0 ? [] : sorted.slice(start);
  const items = rest.slice(0, limit);
  const last = items.at(-1);
  return rest.length > limit && last
    ? { items, next_cursor: encodeCursor(last) }
    : { items };
}

/** A summary as Firestore stores it: no `undefined` values. */
export function storedSummary(summary: RunSummary): RunSummary {
  return JSON.parse(JSON.stringify(summary)) as RunSummary;
}
