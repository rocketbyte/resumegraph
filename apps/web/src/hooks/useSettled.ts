import { useState } from 'react';

/**
 * Whether a page's first data has arrived — and, once it has, for good.
 *
 * A page waits for its data before it shows anything, so it arrives whole and
 * settles in as one (`PAGE_ARRIVAL`) instead of drawing its frame and popping
 * its content in later. Only the FIRST load: a page that hid itself again
 * every time a filter refetched would vanish under the reader's hand, so later
 * loads stay in the page's own body.
 */
export function useSettled(ready: boolean): boolean {
  const [settled, setSettled] = useState(ready);
  if (ready && !settled) setSettled(true);
  return settled || ready;
}
