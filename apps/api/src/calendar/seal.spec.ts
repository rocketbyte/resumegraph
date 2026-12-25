import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { createSealer } from './seal.js';

const key = () => randomBytes(32).toString('base64');

describe('a sealed credential', () => {
  it('opens only for its own account', () => {
    const sealer = createSealer(`1:${key()}`);
    const sealed = sealer.seal('refresh-token', 'ana');
    expect(sealed).not.toContain('refresh-token');
    expect(sealer.open(sealed, 'ana')).toBe('refresh-token');
    expect(() => sealer.open(sealed, 'eva')).toThrow();
  });

  it('still opens while its key is being replaced', () => {
    const old = `1:${key()}`;
    const sealed = createSealer(old).seal('refresh-token', 'ana');
    const next = createSealer(`2:${key()},${old}`);
    expect(next.open(sealed, 'ana')).toBe('refresh-token');
    expect(next.isOld(sealed)).toBe(true);
    expect(next.isOld(next.seal('refresh-token', 'ana'))).toBe(false);
  });

  it('refuses a key that is too short to protect anything', () => {
    expect(() => createSealer('1:c2hvcnQ=')).toThrow('CALENDAR_TOKEN_KEY');
  });
});
