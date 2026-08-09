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
  collapsed: boolean;
  toggle: () => void;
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

/** Read the collapsed flag and the control that flips it. */
export const useSidebarCollapse = (): SidebarCollapseValue =>
  useContext(SidebarCollapseContext);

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
  const [collapsed, setCollapsed] = useState(readCollapsed);
  const toggle = useCallback(() => setCollapsed((c) => !c), []);

  /*
   * Before paint, not after: an effect would let one frame render at the full
   * width before snapping to the rail. Because the attribute is already set on
   * the first layout there is no previous value to animate from, so the mount
   * is a plain render rather than a transition playing itself on arrival.
   */
  useLayoutEffect(() => {
    applyToDocument(collapsed);
  }, [collapsed]);

  /* Persisting is not worth blocking a frame for, so it is a separate effect. */
  useEffect(() => {
    writeCollapsed(collapsed);
  }, [collapsed]);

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

  return (
    <SidebarCollapseContext.Provider value={value}>
      {children}
    </SidebarCollapseContext.Provider>
  );
}
