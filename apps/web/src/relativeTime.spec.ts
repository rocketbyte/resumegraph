import { describe, expect, it } from 'vitest';
import { relativeTime } from './relativeTime';

const NOW = new Date('2026-08-19T12:00:00Z');
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

describe('relativeTime', () => {
  it('reads in the largest unit that fits', () => {
    expect(relativeTime(ago(4 * 60 * 1000), NOW)).toBe('4 minutes ago');
    expect(relativeTime(ago(3 * 60 * 60 * 1000), NOW)).toBe('3 hours ago');
    expect(relativeTime(ago(9 * 24 * 60 * 60 * 1000), NOW)).toBe('last week');
  });

  it('says "just now" rather than counting seconds', () => {
    expect(relativeTime(ago(5 * 1000), NOW)).toBe('just now');
  });

  /*
   * A clock a few seconds ahead of the server's is the only way this happens,
   * and "in 3 seconds" would read as a bug about something that does not matter.
   */
  it('never reports a resume as edited in the future', () => {
    expect(
      relativeTime(new Date(NOW.getTime() + 3000).toISOString(), NOW),
    ).toBe('just now');
  });

  /*
   * The caller omits the phrase entirely on null. Printing "Invalid Date" beside
   * a resume is worse than saying nothing about when it changed.
   */
  it('yields null for a missing or unparseable timestamp', () => {
    expect(relativeTime(undefined, NOW)).toBeNull();
    expect(relativeTime('', NOW)).toBeNull();
    expect(relativeTime('not a date', NOW)).toBeNull();
  });
});
