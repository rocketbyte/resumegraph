import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  applyToDocument,
  readCollapsed,
  writeCollapsed,
} from './sidebarState.js';

export interface SidebarCollapseValue {
  /** What the shell is actually showing — the candidate's choice, or a claim. */
  collapsed: boolean;
  toggle: () => void;
}

export interface SidebarClaimValue {
  /**
   * Ask for the rail while a screen is open, and give it back when it closes.
   *
   * A CLAIM, not a setting: it never expands anything, and it never touches
   * what the candidate chose. Releasing it returns the sidebar to their choice,
   * which is how "put it back only if it was open" is true without this having
   * to remember anything.
   */
  setClaimed: (claimed: boolean) => void;
}

/*
 * Its own context, and deliberately NOT state in `AppShell`.
 *
 * `AppShell` already holds `drawerOpen`, so putting this beside it looks like
 * the same shape of change — and it is not. `drawerOpen` only moves on a narrow
 * viewport, where the routed content is a list. This flag moves on a WIDE one,
 * where the routed content can be the editor: a Craft.js document tree, a
 * paginator, and a résumé rendered at real size. `TemplateEditor` is memoised,
 * but that memo only holds if every prop it is given is referentially stable —
 * and a state change in `AppShell` re-renders the route that builds them.
 *
 * So the flag lives here, the provider takes `children` as a prop (the same
 * element objects across its own re-renders, which React bails out on), and
 * only the two components that actually consume it re-render. The width itself
 * never travels through React at all — see `sidebarState.applyToDocument`.
 */
const SidebarCollapseContext = createContext<SidebarCollapseValue>({
  collapsed: false,
  toggle: () => undefined,
});

/*
 * The claim is a SECOND context, and that is the whole reason it works.
 *
 * The value above changes whenever the sidebar moves, so anything reading it
 * re-renders when it does. The editor cannot afford that — the note above is
 * about exactly this — and the editor is the screen that needs to claim the
 * width. So the setter lives in its own context whose value never changes
 * identity: a screen can claim the rail without subscribing to it, and the
 * route that builds the editor's props re-renders no more often than before.
 */
const SidebarClaimContext = createContext<SidebarClaimValue>({
  setClaimed: () => undefined,
});

/** Read the collapsed flag and the control that flips it. */
export const useSidebarCollapse = (): SidebarCollapseValue =>
  useContext(SidebarCollapseContext);

/**
 * Hold the sidebar collapsed while `active`, and release it on the way out.
 *
 * The release is the point. It restores the candidate's own choice rather than
 * expanding: a sidebar they had already collapsed stays collapsed when they
 * leave, and one they had open comes back. Nothing here stores a "previous
 * state" — the choice was never overwritten, so there is nothing to restore
 * from and nothing that can go stale.
 */
export function useSidebarClaim(active: boolean): void {
  const { setClaimed } = useContext(SidebarClaimContext);
  useEffect(() => {
    if (!active) return;
    setClaimed(true);
    return () => setClaimed(false);
  }, [active, setClaimed]);
}

/** ⌘B / Ctrl+B, the same chord editors use for the same panel. */
const SHORTCUT_KEY = 'b';

/**
 * Whether the keystroke belongs to something the candidate is typing into.
 *
 * The editor is full of inputs and `contenteditable` blocks — a résumé is
 * literally edited in them — so a shortcut that fired regardless would corrupt
 * a document instead of moving a sidebar.
 */
function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el || typeof el.closest !== 'function') return false;
  return (
    el.closest(
      'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
    ) !== null
  );
}

/** Owns the collapsed flag for the authenticated shell. */
export function SidebarCollapseProvider({ children }: { children: ReactNode }) {
  /*
   * Two pieces, and only one of them is the candidate's.
   *
   * `chosen` is what they set and what survives a reload. `claimed` is a screen
   * asking for the width for as long as it is open. The sidebar shows
   * `chosen || claimed`, so a claim can take width but never give it: a
   * candidate who collapsed the sidebar sees nothing happen when they open the
   * editor, and nothing happen when they leave it.
   */
  const [chosen, setChosen] = useState(readCollapsed);
  const [claimed, setClaimed] = useState(false);
  const collapsed = chosen || claimed;

  /*
   * A manual toggle negates what they can SEE, and ends any claim.
   *
   * Both halves matter. Negating `chosen` while a claim is up would look
   * broken — pressing Expand on a claimed rail would leave it collapsed — and
   * keeping the claim would mean the shell overrode them on their own screen.
   * Expanding the sidebar inside the editor therefore sticks, and it is still
   * expanded on the way out, because by then it is their choice and not a
   * claim.
   */
  const toggle = useCallback(() => {
    setChosen(!collapsed);
    setClaimed(false);
  }, [collapsed]);

  /*
   * Before paint, not after: an effect would let one frame render at the full
   * width before snapping to the rail. Because the attribute is already set on
   * the first layout there is no previous value to animate from, so the mount
   * is a plain render rather than a transition playing itself on arrival.
   */
  useLayoutEffect(() => {
    applyToDocument(collapsed);
  }, [collapsed]);

  /*
   * `chosen`, never `collapsed`. A claim is a property of the screen that is
   * open, not of the device — persisting it would mean closing the tab inside
   * the editor taught the app that this candidate likes a collapsed sidebar,
   * and every screen after the next reload would open with one they never
   * asked for.
   *
   * Persisting is not worth blocking a frame for, so it is a separate effect.
   */
  useEffect(() => {
    writeCollapsed(chosen);
  }, [chosen]);

  /*
   * The attribute is on the document root, which outlives this component —
   * signing out would otherwise leave the signed-out screens laid out for a
   * sidebar that is no longer there.
   */
  useEffect(() => () => applyToDocument(false), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      if (e.key.toLowerCase() !== SHORTCUT_KEY) return;
      if (isTyping(e.target)) return;
      e.preventDefault();
      toggle();
    };
    globalThis.addEventListener?.('keydown', onKeyDown);
    return () => globalThis.removeEventListener?.('keydown', onKeyDown);
  }, [toggle]);

  const value = useMemo(() => ({ collapsed, toggle }), [collapsed, toggle]);
  /*
   * `setClaimed` is `useState`'s own setter, so this object is built once and
   * never again. That is the contract `useSidebarClaim` relies on: claiming the
   * width costs the claiming screen no re-render, ever.
   */
  const claim = useMemo(() => ({ setClaimed }), []);

  return (
    <SidebarClaimContext.Provider value={claim}>
      <SidebarCollapseContext.Provider value={value}>
        {children}
      </SidebarCollapseContext.Provider>
    </SidebarClaimContext.Provider>
  );
}
