import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { planDetails, type UsageView, type UserProfile } from '@cvgs/core';
import { SidebarCollapseProvider, useSidebarClaim } from './SidebarCollapse';
import { readAppliedCollapsed } from './sidebarState';
import { Sidebar } from './Sidebar';
import { RailToggle } from './ShellControls';

const profile: UserProfile = {
  uid: 'u1',
  email: 'ada.lovelace@example.com',
  created_at: '2026-01-01T00:00:00.000Z',
};
const usage: UsageView = {
  plan: 'free',
  limit: 3,
  used: 1,
  remaining: 2,
  period: '2026-07',
  credits: 0,
  subscription: null,
};

/**
 * The two components that consume the flag, under the provider that owns it —
 * the real integration, without the whole shell's client stubs. Anything the
 * flag does beyond these two is CSS, and CSS is verified in a browser.
 *
 * The toggle is `RailToggle` now that there is no top bar to hold it: it is
 * docked on the sidebar's own edge, which is the same control in a better
 * place, so what this file asserts is unchanged.
 */
function renderShellParts() {
  return render(
    <MemoryRouter initialEntries={['/resumes']}>
      <SidebarCollapseProvider>
        <RailToggle />
        <Sidebar
          usage={usage}
          profile={profile}
          open={false}
          onNavigate={() => undefined}
        />
      </SidebarCollapseProvider>
    </MemoryRouter>,
  );
}

/**
 * A screen that wants the width, like the editor does.
 *
 * `open` is the route being mounted; `ready` is its document having loaded.
 * The editor claims on the second, not the first, so both are modelled here.
 */
function ClaimingScreen({ ready }: { ready: boolean }) {
  useSidebarClaim(ready);
  return <div>editor</div>;
}

/* One tree, re-rendered — so the provider keeps its state across a navigation
   the way it does in the app, and every case below is a real path rather than
   a fresh mount dressed up as one. */
const tree = (screenState: 'gone' | 'loading' | 'ready') => (
  <MemoryRouter initialEntries={['/resumes']}>
    <SidebarCollapseProvider>
      <RailToggle />
      <Sidebar
        usage={usage}
        profile={profile}
        open={false}
        onNavigate={() => undefined}
      />
      {screenState !== 'gone' && (
        <ClaimingScreen ready={screenState === 'ready'} />
      )}
    </SidebarCollapseProvider>
  </MemoryRouter>
);

function renderWithScreen(screenState: 'gone' | 'loading' | 'ready') {
  const view = render(tree(screenState));
  return {
    ...view,
    go: (next: Parameters<typeof tree>[0]) => view.rerender(tree(next)),
  };
}

const railToggle = () => screen.getByRole('button', { name: /sidebar/i });
/* No jest-dom in this workspace — attributes are read, not matched. */
const expanded = () => railToggle().getAttribute('aria-expanded');
const railAttr = () => document.documentElement.getAttribute('data-sidebar');

beforeEach(() => localStorage.clear());
afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute('data-sidebar');
});

describe('collapsing the sidebar', () => {
  it('starts expanded and reports it on the toggle', () => {
    renderShellParts();
    expect(expanded()).toBe('true');
    expect(railAttr()).toBeNull();
  });

  it('collapses and expands from the toggle', () => {
    renderShellParts();

    fireEvent.click(railToggle());
    expect(expanded()).toBe('false');
    expect(railAttr()).toBe('collapsed');

    fireEvent.click(railToggle());
    expect(expanded()).toBe('true');
    expect(railAttr()).toBeNull();
  });

  it('collapses and expands from the keyboard', () => {
    renderShellParts();

    fireEvent.keyDown(window, { key: 'b', metaKey: true });
    expect(expanded()).toBe('false');

    fireEvent.keyDown(window, { key: 'b', ctrlKey: true });
    expect(expanded()).toBe('true');
  });

  /*
   * The editor is a screen made of text inputs and contenteditable blocks. A
   * shortcut that fired there would move a sidebar as a side effect of typing.
   */
  it('does not steal the keystroke from a field', () => {
    renderShellParts();
    /*
     * Any field will do — the guard reads the event target's ancestry, not a
     * particular control. Rendered here rather than borrowed from the shell so
     * the test keeps working whatever inputs the shell happens to carry.
     */
    const field = document.createElement('input');
    document.body.append(field);
    field.focus();

    fireEvent.keyDown(field, { key: 'b', metaKey: true });
    fireEvent.keyDown(field, { key: 'b' });

    expect(expanded()).toBe('true');
    field.remove();
  });

  /*
   * The assertion a visual review cannot make. Labels are withdrawn in CSS —
   * visually hidden, not removed — so the accessible name survives collapsing.
   * If anyone ever reaches for conditional rendering or `display: none`, the
   * names disappear from the tree and this fails.
   */
  it('keeps every destination named when collapsed', () => {
    renderShellParts();
    fireEvent.click(railToggle());

    for (const name of [
      'Documents',
      'Tailor a resume to a job',
      'Cover letters',
      'Career profile',
      'Settings',
    ]) {
      expect(screen.getByRole('link', { name })).toBeTruthy();
    }
    // The announced-but-unbuilt row is not a link, and still says what it is.
    expect(screen.getByLabelText('Assessments')).toBeTruthy();
  });

  /* Prose, not a destination: withdrawn entirely rather than truncated. */
  it('withdraws the plan chip when collapsed and restores it on expand', () => {
    /*
     * The catalog's name, matching what the chip renders. It used to be the raw
     * plan id, capitalised by `text-transform` — so the accessible name and
     * anything copied off the screen said "free plan" while the eye read "Free
     * Plan". Read from the catalog here so this cannot re-fossilise an id.
     */
    const name = `${planDetails('free').name} plan`;
    renderShellParts();
    expect(screen.getByText(name)).toBeTruthy();

    fireEvent.click(railToggle());
    expect(screen.queryByText(name)).toBeNull();
    expect(screen.queryByRole('meter', { name: /runs used/i })).toBeNull();

    fireEvent.click(railToggle());
    expect(screen.getByText(name)).toBeTruthy();
  });
});

describe('remembering the choice', () => {
  it('survives a remount', () => {
    const first = renderShellParts();
    fireEvent.click(railToggle());
    first.unmount();

    renderShellParts();
    expect(expanded()).toBe('false');
    expect(railAttr()).toBe('collapsed');
  });

  it('defaults to expanded when nothing has been chosen', () => {
    renderShellParts();
    expect(expanded()).toBe('true');
  });

  /* The attribute is on the document root, which outlives the shell. */
  it('releases the document root when the shell goes away', () => {
    const view = renderShellParts();
    fireEvent.click(railToggle());
    view.unmount();
    expect(railAttr()).toBeNull();
  });

  it('still toggles for the session when storage is unavailable', () => {
    const denied = () => {
      throw new Error('storage denied');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(denied);

    renderShellParts();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeTruthy();

    fireEvent.click(railToggle());
    expect(expanded()).toBe('false');
  });
});

/*
 * A screen claiming the width, and giving back exactly what it took.
 *
 * The requirement is asymmetric and that asymmetry is the whole feature: the
 * editor may CLOSE the sidebar and must never OPEN one the candidate had
 * already closed. Nothing stores a "state before the editor" — the candidate's
 * choice is never overwritten in the first place, so these tests are really
 * asserting that no such memory exists to go stale.
 */
describe('a screen that claims the sidebar', () => {
  it('collapses it once the screen is ready, not when it mounts', () => {
    const { go } = renderWithScreen('loading');
    // Mounted but still loading: the shell has not moved. Nothing should flinch
    // for a route that may yet turn out to be an error card.
    expect(railAttr()).toBeNull();

    go('ready');
    expect(railAttr()).toBe('collapsed');
  });

  it('gives an open sidebar back on the way out', () => {
    const { go } = renderWithScreen('ready');
    expect(railAttr()).toBe('collapsed');

    go('gone');
    expect(railAttr()).toBeNull();
    expect(expanded()).toBe('true');
  });

  it('leaves a collapsed sidebar collapsed, coming and going', () => {
    /*
     * The case the feature is really about, and the one an implementation that
     * remembered a "state before the editor" would get wrong: a candidate who
     * had ALREADY given the width back must not have it handed to them on the
     * way out. Nothing visible may change at either boundary.
     */
    const { go } = renderWithScreen('gone');
    fireEvent.click(railToggle());
    expect(railAttr()).toBe('collapsed');

    go('ready');
    expect(railAttr()).toBe('collapsed');

    go('gone');
    expect(railAttr()).toBe('collapsed');
    expect(expanded()).toBe('false');
  });

  it('never stores a claim as the candidate’s choice', () => {
    /*
     * Closing the tab inside the editor must not teach the app that this device
     * prefers a rail. Only what they chose is written down — so the sidebar is
     * collapsed on screen while storage still says nothing was ever chosen.
     */
    renderWithScreen('ready');
    expect(railAttr()).toBe('collapsed');
    expect(localStorage.getItem('cvgs.sidebar')).toBeNull();
  });

  it('lets the candidate overrule a claim, and keeps that on the way out', () => {
    const { go } = renderWithScreen('ready');
    expect(railAttr()).toBe('collapsed');

    // Expanding on the claimed screen has to work — a toggle that negated the
    // stored choice rather than what is on screen would do nothing here, and
    // the control would look broken on the one screen that claims the width.
    fireEvent.click(railToggle());
    expect(railAttr()).toBeNull();
    expect(expanded()).toBe('true');

    go('gone');
    expect(railAttr()).toBeNull();
  });
});

/*
 * The menu hides, half a second passes, and then the document re-fits.
 *
 * `useFitZoom` picks a zoom from the width it measures and listens for `resize`
 * to know that width changed. Collapsing the sidebar re-declares a CSS token
 * rather than resizing the window, so without this the editor kept its old zoom
 * in a wider canvas; announcing it immediately instead would start the page
 * growing into a column that was still shrinking.
 *
 * The wait outlasts the sidebar's own 200ms transition, so it is doing two jobs
 * with one timer: never measure a column that is still moving, and leave a beat
 * between the two movements. What is asserted here is the ORDER and the pause,
 * on fake timers — waiting out a constant in real time would be a slow test
 * asserting a number.
 */
describe('announcing the width the sidebar gave up', () => {
  let resizes = 0;
  const count = () => (resizes += 1);

  beforeEach(() => {
    resizes = 0;
    vi.useFakeTimers();
    window.addEventListener('resize', count);
  });
  afterEach(() => {
    window.removeEventListener('resize', count);
    vi.useRealTimers();
  });

  /** The wait between the menu hiding and the document re-fitting. */
  const DELAY = 2000;

  it('says nothing on mount — nothing has moved', () => {
    renderShellParts();
    vi.advanceTimersByTime(DELAY * 2);
    expect(resizes).toBe(0);
  });

  it('hides the menu first, then waits, then announces', () => {
    renderShellParts();
    fireEvent.click(railToggle());

    // The menu is already hidden — that is not what waits.
    expect(railAttr()).toBe('collapsed');
    expect(resizes).toBe(0);

    // Past the sidebar's own 200ms transition, and still nothing: the pause is
    // deliberate, so the two movements read as one following the other.
    vi.advanceTimersByTime(200);
    expect(resizes).toBe(0);

    vi.advanceTimersByTime(DELAY - 200 - 1);
    expect(resizes).toBe(0);

    vi.advanceTimersByTime(1);
    expect(resizes).toBe(1);
  });

  it('announces when the sidebar comes back too', () => {
    // Leaving the editor gives the width back, and the document has to re-fit
    // down into the smaller canvas by the same route.
    renderShellParts();
    fireEvent.click(railToggle());
    vi.advanceTimersByTime(DELAY);
    expect(resizes).toBe(1);

    fireEvent.click(railToggle());
    vi.advanceTimersByTime(DELAY);
    expect(resizes).toBe(2);
  });

  it('abandons the wait when the sidebar moves again inside it', () => {
    /*
     * Re-fitting for a width the document no longer has is the failure a pause
     * makes possible, and a longer pause makes likelier: two seconds is ample
     * time for a candidate to change their mind, and the announcement would
     * then describe the previous layout.
     */
    renderShellParts();
    fireEvent.click(railToggle());
    vi.advanceTimersByTime(DELAY - 100);

    fireEvent.click(railToggle());
    vi.advanceTimersByTime(100);
    // Past where the first wait would have fired, had it survived.
    // The first wait was dropped rather than allowed to land late.
    expect(resizes).toBe(0);

    vi.advanceTimersByTime(DELAY);
    expect(resizes).toBe(1);
  });
});

/*
 * Reading the sidebar back off the document, without subscribing to it.
 *
 * The editor asks one question as it opens — was the menu already collapsed
 * when the candidate pressed Edit? — because the answer decides whether there
 * is a retraction to wait out before the page is fitted. It must ask WITHOUT
 * reading the context: subscribing there would re-render the editor every time
 * the sidebar moved, which is the memoisation the whole file is arranged
 * around.
 */
describe('reading the applied sidebar state', () => {
  it('is false before anything has collapsed', () => {
    renderShellParts();
    expect(readAppliedCollapsed()).toBe(false);
  });

  it('reports a collapsed sidebar', () => {
    renderShellParts();
    fireEvent.click(railToggle());
    expect(readAppliedCollapsed()).toBe(true);
  });

  it('agrees with the attribute the layout is drawn from', () => {
    // One source, not two: this reads the same attribute CSS resolves
    // `--sidebar-w` from, so the answer cannot disagree with the screen.
    renderShellParts();
    expect(readAppliedCollapsed()).toBe(railAttr() === 'collapsed');

    fireEvent.click(railToggle());
    expect(readAppliedCollapsed()).toBe(railAttr() === 'collapsed');
  });

  it('survives a claim being released', () => {
    // A claimed rail reads as collapsed while it is up, and as the candidate's
    // own choice once it is gone — which is what the next visit to the editor
    // needs to see.
    const { go } = renderWithScreen('ready');
    expect(readAppliedCollapsed()).toBe(true);

    go('gone');
    expect(readAppliedCollapsed()).toBe(false);
  });
});
