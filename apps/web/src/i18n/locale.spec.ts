import { describe, expect, it } from 'vitest';
import { getLocale, setLocale } from '../paraglide/runtime.js';
import {
  adoptAccountLocale,
  changeLocale,
  hasRememberedLocale,
} from './locale.js';

/*
 * In order: the session's choice is module state, and once made it stays made
 * — which is the behaviour under test.
 */
describe('the account’s language', () => {
  it('is detected from the device when the account has none, and saved', () => {
    localStorage.clear();
    // Paraglide's first read writes its guess back through this call; the
    // device must still count as not knowing, or the shell paints the guess.
    setLocale('en', { reload: false });
    expect(hasRememberedLocale()).toBe(false);
    expect(adoptAccountLocale(undefined)).toBe('en');
    expect(hasRememberedLocale()).toBe(true);
  });

  it('is adopted when this session has not chosen one', () => {
    expect(adoptAccountLocale('es')).toBeNull();
    expect(getLocale()).toBe('es');
    expect(document.documentElement.lang).toBe('es');
  });

  it('never overrides a choice made this session, which the account then takes', () => {
    changeLocale('en');
    expect(adoptAccountLocale('es')).toBe('en');
    expect(getLocale()).toBe('en');
    expect(adoptAccountLocale('en')).toBeNull();
  });
});
