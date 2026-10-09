import { describe, expect, it } from 'vitest';
import { authErrorMessage, isEmailAlreadyInUse } from './authErrors';

describe('authErrorMessage', () => {
  it('maps known codes to friendly messages', () => {
    expect(authErrorMessage({ code: 'auth/wrong-password' })).toMatch(
      /incorrect email or password/i,
    );
    expect(authErrorMessage({ code: 'auth/email-already-in-use' })).toMatch(
      /already exists/i,
    );
    expect(authErrorMessage({ code: 'auth/weak-password' })).toMatch(
      /at least 6 characters/i,
    );
    expect(authErrorMessage({ code: 'auth/network-request-failed' })).toMatch(
      /internet connection/i,
    );
  });

  it('never leaks the raw code and falls back for unknown errors', () => {
    const msg = authErrorMessage({ code: 'auth/some-new-code' });
    expect(msg).not.toMatch(/auth\//);
    expect(msg).toMatch(/something went wrong/i);
  });

  it('handles non-Firebase throwables', () => {
    expect(authErrorMessage(new Error('boom'))).toMatch(
      /something went wrong/i,
    );
    expect(authErrorMessage(undefined)).toMatch(/something went wrong/i);
  });

  /*
   * Warmth does not get to leak whether an account exists.
   *
   * These three codes are the ones a probe distinguishes accounts with, and the
   * only defence is that they are indistinguishable. It is exactly the kind of
   * invariant a copy edit breaks by accident — writing a kinder, more specific
   * line for "we don't know that email" is a natural thing to do and it turns
   * the form into an account-enumeration oracle.
   */
  it('says the same thing whether or not the account exists', () => {
    const messages = [
      'auth/wrong-password',
      'auth/user-not-found',
      'auth/invalid-credential',
    ].map((code) => authErrorMessage({ code }));
    expect(new Set(messages).size).toBe(1);
  });

  /*
   * Every message names a way forward. A line that only reports the failure
   * leaves someone staring at a form with nothing to do, which is how a
   * sign-up is abandoned — and this is the screen where that costs the most.
   */
  it('leaves no message that is only bad news', () => {
    const deadEnds = Object.values({
      wrong: authErrorMessage({ code: 'auth/wrong-password' }),
      email: authErrorMessage({ code: 'auth/invalid-email' }),
      weak: authErrorMessage({ code: 'auth/weak-password' }),
      popup: authErrorMessage({ code: 'auth/popup-blocked' }),
      network: authErrorMessage({ code: 'auth/network-request-failed' }),
      unknown: authErrorMessage({ code: 'auth/unmapped' }),
    }).filter(
      (m) => !/try again|instead|reset|enter|use at least|allow/i.test(m),
    );
    expect(deadEnds).toEqual([]);
  });

  it('detects email-already-in-use', () => {
    expect(isEmailAlreadyInUse({ code: 'auth/email-already-in-use' })).toBe(
      true,
    );
    expect(isEmailAlreadyInUse({ code: 'auth/wrong-password' })).toBe(false);
  });
});
