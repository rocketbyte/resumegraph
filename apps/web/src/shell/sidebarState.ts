/*
 * The sidebar's collapsed flag (shell-collapsible-sidebar, #49). UI-free.
 *
 * Modelled on `lib/theme.ts`, which already owns exactly this problem: read,
 * write and default a device-local preference behind ONE module, so nothing
 * else in the app touches `localStorage`, and apply it to the document root as
 * an attribute so CSS — not React — decides what the layout does with it.
 *
 * Device-local rather than an account preference: the same candidate wants a
 * rail on a 13-inch laptop and a full sidebar on a desktop, so syncing the
 * choice would make one of those wrong.
 */

const STORAGE_KEY = 'cvgs.sidebar';
const ATTR = 'data-sidebar';

/** The stored choice. Absent — or unreadable — means expanded. */
export function readCollapsed(): boolean {
  try {
    return globalThis.localStorage?.getItem(STORAGE_KEY) === 'collapsed';
  } catch {
    /* storage unavailable — fall through to the default */
    return false;
  }
}

/**
 * Persist the choice. Expanded is the default, so it is stored by REMOVING the
 * key rather than by writing a second value — one value means one thing.
 */
export function writeCollapsed(collapsed: boolean): void {
  try {
    if (collapsed) globalThis.localStorage?.setItem(STORAGE_KEY, 'collapsed');
    else globalThis.localStorage?.removeItem(STORAGE_KEY);
  } catch {
    /* storage unavailable — the session still honours the choice */
  }
}

/**
 * Apply the flag to the document root. Safe when there is no DOM.
 *
 * The attribute is how the width reaches the layout: `shell.css` re-declares
 * `--sidebar-w` under it, and every consumer of that token — the shell grid,
 * the narrow-viewport drawer, the editor's layout — follows without being told.
 * Nothing about the collapsed width travels through React.
 */
export function applyToDocument(collapsed: boolean): void {
  const root = globalThis.document?.documentElement;
  if (!root) return;
  if (collapsed) root.setAttribute(ATTR, 'collapsed');
  else root.removeAttribute(ATTR);
}

/**
 * What the sidebar is doing RIGHT NOW, read back off the document.
 *
 * Deliberately not the React value. A screen that only needs to know whether
 * the layout is about to move should not subscribe to a flag that changes every
 * time the sidebar does — `SidebarCollapse.tsx` explains what that costs the
 * editor — and this answers the question without a subscription, from the same
 * attribute CSS resolves the width from.
 *
 * Read it during a first render, before any claim has been made, and it is the
 * answer to "was the sidebar already collapsed when this screen opened".
 */
export function readAppliedCollapsed(): boolean {
  return (
    globalThis.document?.documentElement.getAttribute(ATTR) === 'collapsed'
  );
}
