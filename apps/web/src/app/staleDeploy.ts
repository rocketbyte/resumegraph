/**
 * A tab opened before a deploy asks for the old build's chunks, which Hosting
 * no longer serves: the next lazy screen fails with "Failed to fetch
 * dynamically imported module" or "Unable to preload CSS" (Sentry
 * RESUME-GRAPH-WEB-S). Vite announces that as `vite:preloadError`; loading the
 * page again picks up the new build, and the screen the person asked for.
 *
 * Once per minute at most: a chunk that is missing from the NEW build too would
 * otherwise reload forever. Then the error goes through as before, to the error
 * boundary and to Sentry, which is where a real missing chunk belongs.
 */
const KEY = 'stale-deploy-reload';
const WINDOW_MS = 60_000;

export function installStaleDeployReload(
  win: Window = window,
  now: () => number = Date.now,
): void {
  win.addEventListener('vite:preloadError', (event) => {
    let last = 0;
    try {
      last = Number(win.sessionStorage.getItem(KEY)) || 0;
    } catch {
      return; // No storage, no loop guard: let the error through.
    }
    if (now() - last < WINDOW_MS) return;
    try {
      win.sessionStorage.setItem(KEY, String(now()));
    } catch {
      return;
    }
    event.preventDefault();
    win.location.reload();
  });
}
