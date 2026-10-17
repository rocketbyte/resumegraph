/**
 * Where a page of applications or activity ended: the last item's sort value
 * and id. Opaque to callers, shared by the Firestore and in-memory stores so
 * both page identically.
 */
export interface SortCursor {
  sort: string;
  id: string;
}

export function encodeSortCursor(cursor: SortCursor): string {
  return Buffer.from(JSON.stringify(cursor)).toString('base64url');
}

/** The cursor's sort key, or null for one that is not ours. */
export function decodeSortCursor(cursor: string): SortCursor | null {
  try {
    const value = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    ) as Partial<SortCursor>;
    return typeof value.sort === 'string' && typeof value.id === 'string'
      ? { sort: value.sort, id: value.id }
      : null;
  } catch {
    return null;
  }
}

/** Newest first; the id breaks ties so two writes in one instant keep an order. */
export function byNewest(a: SortCursor, b: SortCursor): number {
  return b.sort.localeCompare(a.sort) || b.id.localeCompare(a.id);
}
