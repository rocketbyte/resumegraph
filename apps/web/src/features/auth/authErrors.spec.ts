import { describe, expect, it } from 'vitest';
import { authErrorMessage, isEmailAlreadyInUse } from './authErrors';

describe('authErrorMessage', () => {
  it('maps known codes to friendly messages', () => {
    expect(authErrorMessage({ code: 'auth/wrong-password' })).toMatch(/incorrect/i);
    expect(authErrorMessage({ code: 'auth/email-already-in-use' })).toMatch(
      /already exists/i,
    );
    expect(authErrorMessage({ code: 'auth/weak-password' })).toMatch(/stronger/i);
    expect(authErrorMessage({ code: 'auth/network-request-failed' })).toMatch(
      /network/i,
    );
  });

  it('never leaks the raw code and falls back for unknown errors', () => {
    const msg = authErrorMessage({ code: 'auth/some-new-code' });
    expect(msg).not.toMatch(/auth\//);
    expect(msg).toMatch(/something went wrong/i);
  });

  it('handles non-Firebase throwables', () => {
    expect(authErrorMessage(new Error('boom'))).toMatch(/something went wrong/i);
    expect(authErrorMessage(undefined)).toMatch(/something went wrong/i);
  });

  it('detects email-already-in-use', () => {
    expect(isEmailAlreadyInUse({ code: 'auth/email-already-in-use' })).toBe(true);
    expect(isEmailAlreadyInUse({ code: 'auth/wrong-password' })).toBe(false);
  });
});
