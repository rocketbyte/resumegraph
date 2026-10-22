import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type UsageView, type UserProfile } from '@resumegraph/core';
import { SidebarCollapseProvider, useSidebarClaim } from './SidebarCollapse';
import { Sidebar } from './Sidebar';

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
 * The toggle is docked on the sidebar's own edge and rendered by the sidebar,
 * so the sidebar alone carries it; what this file asserts is unchanged.
 */
function renderShellParts() {
  return render(
    <MemoryRouter initialEntries={['/resumes']}>
      <SidebarCollapseProvider>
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
  it('collapses and expands from the toggle', () => {
    renderShellParts();

    fireEvent.click(railToggle());
    expect(expanded()).toBe('false');
    expect(railAttr()).toBe('collapsed');

    fireEvent.click(railToggle());
    expect(expanded()).toBe('true');
    expect(railAttr()).toBeNull();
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
