import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { planDetails, type UsageView, type UserProfile } from '@cvgs/core';
import { SidebarCollapseProvider } from './SidebarCollapse';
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
