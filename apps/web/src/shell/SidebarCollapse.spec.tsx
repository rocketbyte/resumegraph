import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { planDetails, type UsageView, type UserProfile } from '@cvgs/core';
import { SidebarCollapseProvider, useSidebarClaim } from './SidebarCollapse';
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
  return { ...view, go: (next: Parameters<typeof tree>[0]) =>
    view.rerender(tree(next)) };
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
      'Tailor to Job',
      'Cover letters',
      'Global resume',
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
 * The sidebar moves, THEN the document re-fits — never both at once.
 *
 * `useFitZoom` picks a zoom from the width it measures and listens for
 * `resize` to know that width changed. Collapsing the sidebar re-declares a CSS
 * token rather than resizing the window, so without this the editor kept its
 * old zoom in a wider canvas; announcing it immediately instead would start the
 * page growing into a column that was still shrinking, and run the shell's
 * 200ms width transition and the sheet's 200ms zoom over each other.
 *
 * What is asserted here is the ORDER, which is the whole request: nothing is
 * announced while the shell is still moving, and exactly one announcement lands
 * once it has stopped.
 */
describe('announcing the width the sidebar gave up', () => {
  const shellSettles = () =>
    fireEvent(
      document,
      Object.assign(new Event('transitionend', { bubbles: true }), {
        propertyName: 'grid-template-columns',
      }),
    );

  let resizes = 0;
  const count = () => (resizes += 1);

  /* Fake timers throughout: the hold after the transition is 500ms, and a test
     that waited it out in real time would be a slow test asserting a constant. */
  beforeEach(() => {
    resizes = 0;
    vi.useFakeTimers();
    window.addEventListener('resize', count);
  });
  afterEach(() => {
    window.removeEventListener('resize', count);
    vi.useRealTimers();
  });

  /** The beat between the sidebar stopping and the document re-fitting. */
  const HOLD = 500;

  it('says nothing on mount — nothing has moved', () => {
    renderShellParts();
    shellSettles();
    vi.advanceTimersByTime(HOLD);
    expect(resizes).toBe(0);
  });

  it('waits for the shell to stop moving, then holds a beat', () => {
    renderShellParts();
    fireEvent.click(railToggle());

    // The flag has flipped and the grid is mid-transition. Measuring now would
    // measure a column that is still changing size.
    expect(railAttr()).toBe('collapsed');
    expect(resizes).toBe(0);

    shellSettles();
    // Still nothing: the sidebar has stopped, and the pause is deliberate so
    // the two movements read as one following the other.
    expect(resizes).toBe(0);

    vi.advanceTimersByTime(HOLD - 1);
    expect(resizes).toBe(0);

    vi.advanceTimersByTime(1);
    expect(resizes).toBe(1);
  });

  it('ignores a transition that is not the shell changing width', () => {
    renderShellParts();
    fireEvent.click(railToggle());

    fireEvent(
      document,
      Object.assign(new Event('transitionend', { bubbles: true }), {
        propertyName: 'opacity',
      }),
    );
    vi.advanceTimersByTime(HOLD);
    expect(resizes).toBe(0);
  });

  it('still announces when there is no transition to wait for', () => {
    /*
     * `prefers-reduced-motion` removes the transition, so `transitionend` never
     * arrives. The editor must still be told, or reduced motion would mean a
     * document that never re-fits.
     */
    renderShellParts();
    fireEvent.click(railToggle());
    expect(resizes).toBe(0);

    // The backstop, and then the same beat after it.
    vi.advanceTimersByTime(400 + HOLD);
    expect(resizes).toBe(1);
  });

  it('announces once, not once per signal', () => {
    renderShellParts();
    fireEvent.click(railToggle());

    shellSettles();
    shellSettles();
    vi.advanceTimersByTime(HOLD);
    expect(resizes).toBe(1);
  });

  it('abandons the hold when the sidebar moves again inside it', () => {
    /*
     * Re-fitting for a width the document no longer has is the failure a hold
     * makes possible: half a second is long enough for a candidate to change
     * their mind, and the announcement would then describe the previous layout.
     */
    renderShellParts();
    fireEvent.click(railToggle());
    shellSettles();
    vi.advanceTimersByTime(HOLD - 100);

    fireEvent.click(railToggle());
    vi.advanceTimersByTime(100);
    // The first hold was dropped rather than allowed to land late.
    expect(resizes).toBe(0);

    shellSettles();
    vi.advanceTimersByTime(HOLD);
    expect(resizes).toBe(1);
  });
});
