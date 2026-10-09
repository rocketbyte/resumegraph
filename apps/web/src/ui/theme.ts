/*
 * Theme controller (web-design-system, #14). UI-free: the only place that
 * touches localStorage/matchMedia so the rest of the app (and tests) never do.
 * Resolution order: explicit choice > OS prefers-color-scheme > light.
 */

export type ThemePref = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'cvgs.theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readStored(): ThemePref {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (v === 'light' || v === 'dark' || v === 'system') return v;
  } catch {
    /* storage unavailable — fall through to default */
  }
  return 'system';
}

function osPrefersDark(): boolean {
  const mm = globalThis.matchMedia;
  return typeof mm === 'function'
    ? mm.call(globalThis, DARK_QUERY).matches
    : false;
}

function resolve(pref: ThemePref): ResolvedTheme {
  if (pref === 'light' || pref === 'dark') return pref;
  return osPrefersDark() ? 'dark' : 'light';
}

/** Apply the resolved theme to the document root. Safe when there is no DOM. */
function applyToDocument(theme: ResolvedTheme): void {
  globalThis.document?.documentElement.setAttribute('data-theme', theme);
}

type Listener = (theme: ResolvedTheme) => void;

/** Factory for the controller. Exported so tests can use isolated instances. */
export function createController() {
  const listeners = new Set<Listener>();
  /*
   * A theme a screen insists on, over the preference — the sign-in page, which
   * is always light because it continues the (light) landing page. While set,
   * neither a stored preference nor the OS can change what is on screen.
   */
  let pinned: ResolvedTheme | null = null;
  // Screens nest (the launch screen inside the guest pages): the pin holds
  // until the last of them lets go.
  let pins = 0;
  const apply = (theme: ResolvedTheme) => applyToDocument(pinned ?? theme);
  let mediaQuery: MediaQueryList | undefined;
  let mediaListener: ((e: MediaQueryListEvent) => void) | undefined;

  function notify(): void {
    const theme = resolve(readStored());
    apply(theme);
    for (const l of listeners) l(theme);
  }

  /** Track OS changes only while the preference is "system". */
  function syncMediaListener(): void {
    const wantsTracking = readStored() === 'system';
    const mm = globalThis.matchMedia;
    if (wantsTracking && !mediaQuery && typeof mm === 'function') {
      mediaQuery = mm.call(globalThis, DARK_QUERY);
      mediaListener = () => notify();
      mediaQuery.addEventListener('change', mediaListener);
    } else if (!wantsTracking && mediaQuery && mediaListener) {
      mediaQuery.removeEventListener('change', mediaListener);
      mediaQuery = undefined;
      mediaListener = undefined;
    }
  }

  return {
    /** The stored preference (defaults to "system"). */
    get(): ThemePref {
      return readStored();
    },
    /** The theme actually in effect right now. */
    resolved(): ResolvedTheme {
      return resolve(readStored());
    },
    /** Set the preference, persist it, apply it, and notify subscribers. */
    set(pref: ThemePref): void {
      try {
        globalThis.localStorage?.setItem(STORAGE_KEY, pref);
      } catch {
        /* storage unavailable — still apply for this session */
      }
      syncMediaListener();
      notify();
    },
    /** Subscribe to resolved-theme changes; returns an unsubscribe function. */
    subscribe(cb: Listener): () => void {
      listeners.add(cb);
      syncMediaListener();
      return () => {
        listeners.delete(cb);
      };
    },
    /** Apply the currently-resolved theme (used at boot). */
    init(): void {
      syncMediaListener();
      apply(resolve(readStored()));
    },
    /**
     * Hold the document in one theme regardless of the preference, until the
     * returned function releases it and the preference applies again.
     */
    pin(theme: ResolvedTheme): () => void {
      pins += 1;
      pinned = theme;
      applyToDocument(theme);
      let released = false;
      return () => {
        if (released) return;
        released = true;
        pins -= 1;
        if (pins > 0) return;
        pinned = null;
        applyToDocument(resolve(readStored()));
      };
    },
  };
}

export const themeController = createController();

/**
 * Minimal pre-paint snippet, inlined into index.html <head> so the correct
 * theme is on <html> before first paint (no FOUC). Kept in sync with the
 * resolution logic above.
 */
export const THEME_BOOT_SNIPPET = `(function(){try{var p=localStorage.getItem('cvgs.theme');var d=p==='dark'||((p===null||p==='system')&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.setAttribute('data-theme',d?'dark':'light');}catch(e){}})();`;
