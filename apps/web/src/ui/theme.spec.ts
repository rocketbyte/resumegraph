import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createController } from './theme';

/**
 * Controllable matchMedia mock: all returned MediaQueryList objects share one
 * `dark` flag and one listener set, so `setDark` flips `matches` and fires the
 * change listeners the controller registered.
 */
function installMatchMedia(initialDark: boolean) {
  let dark = initialDark;
  const listeners = new Set<(e: { matches: boolean }) => void>();
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: dark,
    media: query,
    addEventListener: (_type: string, cb: (e: { matches: boolean }) => void) =>
      listeners.add(cb),
    removeEventListener: (
      _type: string,
      cb: (e: { matches: boolean }) => void,
    ) => listeners.delete(cb),
  }));
  return {
    setDark(v: boolean) {
      dark = v;
      for (const cb of listeners) cb({ matches: dark });
    },
  };
}

function theme() {
  return document.documentElement.getAttribute('data-theme');
}

describe('themeController', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });
  afterEach(() => vi.unstubAllGlobals());

  it('defaults to "system" and resolves via the OS when nothing is stored', () => {
    installMatchMedia(false);
    const c = createController();
    expect(c.get()).toBe('system');
    expect(c.resolved()).toBe('light');
  });

  it('resolves dark from the OS in system mode', () => {
    installMatchMedia(true);
    const c = createController();
    expect(c.resolved()).toBe('dark');
  });

  it('an explicit choice wins over the OS and persists', () => {
    installMatchMedia(true); // OS is dark…
    const c = createController();
    c.set('light'); // …but the user chose light
    expect(c.get()).toBe('light');
    expect(c.resolved()).toBe('light');
    expect(localStorage.getItem('cvgs.theme')).toBe('light');
    expect(theme()).toBe('light');

    // A fresh controller reads the persisted choice.
    const c2 = createController();
    expect(c2.resolved()).toBe('light');
  });

  it('tracks the OS live while in system mode and notifies subscribers', () => {
    const media = installMatchMedia(false);
    const c = createController();
    c.set('system');
    const seen: string[] = [];
    c.subscribe((t) => seen.push(t));

    media.setDark(true);
    expect(c.resolved()).toBe('dark');
    expect(theme()).toBe('dark');
    expect(seen).toContain('dark');
  });

  it('ignores OS changes once an explicit choice is set', () => {
    const media = installMatchMedia(false);
    const c = createController();
    c.set('light');
    const seen: string[] = [];
    c.subscribe((t) => seen.push(t));

    media.setDark(true); // OS flips…
    expect(c.resolved()).toBe('light'); // …explicit light is unchanged
    expect(seen).not.toContain('dark');
  });

  it('init applies the resolved theme to the document root', () => {
    installMatchMedia(false);
    localStorage.setItem('cvgs.theme', 'dark');
    const c = createController();
    c.init();
    expect(theme()).toBe('dark');
  });

  it('holds a pinned theme against the preference and the OS, until released', () => {
    const os = installMatchMedia(true);
    const c = createController();
    c.set('system');
    expect(theme()).toBe('dark');

    const release = c.pin('light');
    expect(theme()).toBe('light');
    os.setDark(true);
    c.set('dark');
    expect(theme()).toBe('light');

    release();
    expect(theme()).toBe('dark');
  });

  it('holds a pin until the last of nested screens releases it', () => {
    installMatchMedia(true);
    const c = createController();
    c.set('system');

    const outer = c.pin('light');
    const inner = c.pin('light');
    inner();
    inner();
    expect(theme()).toBe('light');

    outer();
    expect(theme()).toBe('dark');
  });
});
