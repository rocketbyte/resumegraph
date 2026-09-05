import { useEffect, type RefObject } from 'react';

/**
 * Close an open thing on an outside click or Escape — the two ways anyone
 * dismisses a menu.
 *
 * Extracted from `DownloadMenu`, which had it inline, at the point a second
 * menu needed the same behaviour. Both listen on the DOCUMENT rather than on
 * their own root, because the click that dismisses a menu is by definition one
 * the menu never receives.
 *
 * `mousedown`, not `click`: a click fires after the press has already moved
 * focus and, on a card whose whole surface is a link, after the press has begun
 * following it. Closing on the way down is what keeps dismissing a menu from
 * also activating whatever was underneath it.
 */
export function useDismiss(
  open: boolean,
  root: RefObject<HTMLElement | null>,
  close: () => void,
): void {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, root, close]);
}
