import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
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
 * The property whose transition IS the sidebar moving.
 *
 * `shell.css` animates the shell grid's `grid-template-columns` — the sidebar
 * has no width of its own to watch, because `--sidebar-w` is a token the grid
 * resolves. So this is the one event that means "the column has finished
 * changing size".
 */
const SHELL_WIDTH_PROPERTY = 'grid-template-columns';

/**
 * The longest we wait for that transition before giving up on it.
 *
 * A fallback, not a duration to tune: `prefers-reduced-motion` removes the
 * transition entirely and jsdom never runs one, so `transitionend` is a signal
 * that may simply never arrive. Comfortably longer than `--dur-base` (200ms) so
 * that when the event does fire it is what settles this, and the timer is only
 * ever the backstop.
 */
const SHELL_SETTLE_TIMEOUT_MS = 400;

/**
 * A beat between the sidebar finishing and the document re-fitting.
 *
 * Nothing technical needs it — the transition is already over by then, and the
 * measurement would be correct without it. It is a deliberate pause so the two
 * movements read as one thing following another rather than as one long
 * animation: the sidebar closes, the eye catches up, and then the résumé grows
 * into the room.
 *
 * Which is why it is a plain number here rather than a token: it is a beat, not
 * a duration shared with a transition. Nothing in CSS reads it, and nothing in
 * CSS should — if a stylesheet ever needs it, it has stopped being a pause and
 * become part of an animation.
 */
const ZOOM_HOLD_MS = 500;

/**
 * Run `then` once the shell has finished changing width.
 *
 * `transitionend` bubbles, so this listens on the document and filters by
 * property rather than holding a ref to a grid that belongs to `AppShell`.
 * Whichever of the event and the timer arrives first wins, and the other is
 * torn down — so this fires exactly once, or not at all if the sidebar moves
 * again before it settles.
 */
function whenShellSettles(then: () => void): () => void {
  let spent = false;
  let stop = () => undefined as void;

  const finish = () => {
    if (spent) return;
    spent = true;
    stop();
    then();
  };

  const onTransitionEnd = (event: Event) => {
    if ((event as TransitionEvent).propertyName === SHELL_WIDTH_PROPERTY) {
      finish();
    }
  };

  const timer = setTimeout(finish, SHELL_SETTLE_TIMEOUT_MS);
  globalThis.document?.addEventListener('transitionend', onTransitionEnd);
  stop = () => {
    clearTimeout(timer);
    globalThis.document?.removeEventListener('transitionend', onTransitionEnd);
  };

  return () => {
    spent = true;
    stop();
  };
}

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
   * two 200ms animations — the shell's `grid-template-columns` and the sheet's
   * `zoom` — would run over each other. Waiting for the first means the page
   * re-fits into a canvas that has already stopped moving, and `ZOOM_HOLD_MS`
   * puts a beat between them: the sidebar closes, then the résumé grows.
   *
   * A `resize` event, rather than a prop threaded from here down through the
   * workbench and the editor to the paged sheet. It is the vocabulary both
   * sides already speak, `scope:templates` learns nothing about a sidebar it
   * must not know exists, and it costs the editor's memoisation nothing — the
   * alternative is a new prop on the memoised component, which is the one thing
   * that re-renders the whole document.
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
    let hold: ReturnType<typeof setTimeout> | undefined;
    const cancel = whenShellSettles(() => {
      hold = setTimeout(
        () => globalThis.dispatchEvent?.(new Event('resize')),
        ZOOM_HOLD_MS,
      );
    });
    /* Both, and in this order: the sidebar can move again mid-hold, and a hold
       left running would then re-fit the document for a width it no longer has. */
    return () => {
      cancel();
      clearTimeout(hold);
    };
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

  return (
    <SidebarClaimContext.Provider value={claim}>
      <SidebarCollapseContext.Provider value={value}>
        {children}
      </SidebarCollapseContext.Provider>
    </SidebarClaimContext.Provider>
  );
}
