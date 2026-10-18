import { describe, expect, it } from 'vitest';
import { authErrorMessage } from './authErrors';

describe('authErrorMessage', () => {
  it('never leaks the raw code and falls back for unknown errors', () => {
    const msg = authErrorMessage({ code: 'auth/some-new-code' });
    expect(msg).not.toMatch(/auth\//);
    expect(msg).toMatch(/something went wrong/i);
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
});
