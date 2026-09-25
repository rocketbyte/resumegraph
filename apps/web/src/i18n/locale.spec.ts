import { describe, expect, it } from 'vitest';
import { getLocale } from '../paraglide/runtime.js';
import { adoptAccountLocale, changeLocale } from './locale.js';

/*
 * In order: the session's choice is module state, and once made it stays made
 * — which is the behaviour under test.
 */
describe('the account’s language', () => {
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
