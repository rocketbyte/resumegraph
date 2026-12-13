import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { SidebarProvider } from '@/components/ui/sidebar';
import {
  applyToDocument,
  readCollapsed,
  writeCollapsed,
} from './sidebarState.js';

/** The rail's width from the token library (`--sidebar-w`). */
const RAIL_SIZE = {
  /* The full-height panel has no frame around it: the token's width and a
     little room, so the longest labels and the account's email breathe. */
  '--sidebar-width': 'calc(var(--sidebar-w) + 0.5rem)',
  /* Sized so each icon, left where it sits in the open rail, lands on the
     narrow rail's centre (measured: 36px of 71px): nothing moves as it
     collapses, and the folded column is centred. */
  '--sidebar-width-icon': '3.375rem',
} as CSSProperties;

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
 * paginator, and a resume rendered at real size. `TemplateEditor` is memoised,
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
 * How long the layout is left alone after the sidebar moves, before anything
 * that sizes itself to the room is told the room changed.
 *
 * One wait, deliberately. The sidebar's own transition is 200ms, so this
 * outlasts it many times over — which means it does the job the transition
 * would have reported (never measure a column that is still changing size) AND
 * the job of a pause, without an event listener that has to be
 * feature-detected, backstopped for `prefers-reduced-motion`, and reasoned
 * about twice.
 *
 * Read: the menu hides, the screen is left alone, and then the resume grows
 * into the room. The beat is the point — a document that re-fitted the instant
 * the sidebar stopped read as one long animation rather than as two movements.
 *
 * Chosen by eye rather than derived. It is well beyond what any measurement
 * needs, so if it is ever retuned the thing to judge is how the pair of
 * movements READS, not whether the number is still sufficient — it always will
 * be.
 *
 * A plain constant, not a token: nothing in CSS reads it, and if a stylesheet
 * ever needed it, it would have stopped being a pause and become part of an
 * animation.
 */
const REFIT_DELAY_MS = 2000;

/**
 * Whether the keystroke belongs to something the candidate is typing into.
 *
 * The editor is full of inputs and `contenteditable` blocks — a resume is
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
   * Tell the layout the room changed — but only AFTER the sidebar has finished
   * moving, never while it is still moving.
   *
   * The editor measures the width it has and picks a zoom to fit. Nothing was
   * telling it that width had changed: `useFitZoom` listens for `resize`, and
   * collapsing the sidebar re-declares a CSS token rather than resizing the
   * window, so the document kept its old zoom and simply sat in a wider canvas.
   *
   * Announcing it immediately would be worse than not announcing it. The page
   * would start growing into a column that was itself still shrinking, and the
   * shell's 200ms width transition and the sheet's 200ms zoom would run over
   * each other. `REFIT_DELAY_MS` outlasts the first many times over, so the
   * page re-fits into a canvas that stopped moving long ago: the menu hides,
   * the screen rests, and then the resume grows.
   *
   * A `resize` event, rather than a prop threaded from here down through the
   * workbench and the editor to the paged sheet. It is the vocabulary both
   * sides already speak, `scope:templates` learns nothing about a sidebar it
   * must not know exists, and it costs the editor's memoisation nothing — the
   * alternative is a new prop on the memoised component, which is the one thing
   * that re-renders the whole document.
   *
   * Cancelled if the sidebar moves again inside the wait. Two seconds is far
   * more than long enough for a candidate to change their mind, and a late
   * announcement would re-fit the document for a width it no longer has — the
   * longer the pause, the more this matters.
   *
   * Skipped on mount: nothing has moved yet, and the first layout is a plain
   * render rather than a transition (see the layout effect above).
   */
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const timer = setTimeout(
      () => globalThis.dispatchEvent?.(new Event('resize')),
      REFIT_DELAY_MS,
    );
    return () => clearTimeout(timer);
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
  /*
   * `setClaimed` is `useState`'s own setter, so this object is built once and
   * never again. That is the contract `useSidebarClaim` relies on: claiming the
   * width costs the claiming screen no re-render, ever.
   */
  const claim = useMemo(() => ({ setClaimed }), []);

  /*
   * shadcn's sidebar is DRIVEN by this state rather than keeping its own: the
   * choice, the claim, the shortcut and the remembering all live here, so the
   * rail cannot disagree with them.
   */
  const onOpenChange = useCallback(
    (open: boolean) => {
      if (open === collapsed) toggle();
    },
    [collapsed, toggle],
  );

  return (
    <SidebarClaimContext.Provider value={claim}>
      <SidebarCollapseContext.Provider value={value}>
        <SidebarProvider
          open={!collapsed}
          onOpenChange={onOpenChange}
          style={RAIL_SIZE}
        >
          {children}
        </SidebarProvider>
      </SidebarCollapseContext.Provider>
    </SidebarClaimContext.Provider>
  );
}
