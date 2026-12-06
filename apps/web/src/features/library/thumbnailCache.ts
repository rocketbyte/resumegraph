import type { RunView } from '@resumegraph/core';

/**
 * The resumes the library has drawn, kept for this tab (`library-real-thumbnails`).
 *
 * Without it, every visit to the library read every visible resume again: the
 * same documents, unchanged, seconds after the last read.
 *
 * - KEYED BY VERSION. The listing carries each run's `updated_at`; a card
 *   reads its resume again only when that moved, so an edit anywhere (another
 *   tab, another device, a translation) shows, and nothing unchanged is re-read.
 *   A listing without the field keys on the run alone: one read per tab.
 * - IN MEMORY ONLY. Resume content does not belong in storage that outlives
 *   the tab; a reload reads again.
 * - SHARED. Two readers of one version share one request.
 * - BOUNDED. At most {@link MAX_KEPT} resumes, least recently drawn dropped
 *   first; at most {@link MAX_IN_FLIGHT} reads at a time, so a fast scroll
 *   does not open a burst of requests.
 */

const MAX_KEPT = 40;
const MAX_IN_FLIGHT = 3;

const kept = new Map<string, { version: string; read: Promise<RunView> }>();
let inFlight = 0;
const waiting: (() => void)[] = [];

async function limited<T>(work: () => Promise<T>): Promise<T> {
  while (inFlight >= MAX_IN_FLIGHT) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  inFlight++;
  try {
    return await work();
  } finally {
    inFlight--;
    waiting.shift()?.();
  }
}

/** The run to draw: this tab's copy of that version, or one read through `load`. */
export function thumbnailRun(
  runId: string,
  version: string | undefined,
  load: (runId: string) => Promise<RunView>,
): Promise<RunView> {
  const key = version ?? '';
  const found = kept.get(runId);
  kept.delete(runId);
  if (found && found.version === key) {
    // Re-inserted, so the least recently drawn is the one dropped.
    kept.set(runId, found);
    return found.read;
  }
  const read = limited(() => load(runId));
  const entry = { version: key, read };
  kept.set(runId, entry);
  // A failed read is not remembered: the next visit may succeed.
  read.catch(() => {
    if (kept.get(runId) === entry) kept.delete(runId);
  });
  while (kept.size > MAX_KEPT) {
    kept.delete(kept.keys().next().value as string);
  }
  return read;
}

/** The person asked the browser to save data: cards keep the template drawing. */
export function savingData(): boolean {
  return (
    (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection?.saveData === true
  );
}
