/** The code in an invite address, `/invite/{code}`, or null (#160). */
export function inviteCodeOf(path: string): string | null {
  const match = /^\/invite\/([^/?#]+)/.exec(path);
  return match ? decodeURIComponent(match[1]) : null;
}

const KEY = 'rg.invite.apply';

/**
 * Remembers that a signed-out visitor chose to continue from this invite, so
 * the account they sign up (or in) with applies it on arrival instead of
 * asking twice. Per tab, and only a convenience: without storage the invite
 * page still offers "Apply code".
 */
export function rememberInvite(code: string): void {
  try {
    sessionStorage.setItem(KEY, code.toUpperCase());
  } catch {
    /* storage refused: the page falls back to the explicit action */
  }
}

/** Whether the visitor continued from `code`'s invite. Reading forgets nothing. */
export function rememberedInvite(code: string): boolean {
  try {
    return sessionStorage.getItem(KEY) === code.toUpperCase();
  } catch {
    return false;
  }
}

/** Forgets the invite once applying it has been tried, whatever the outcome. */
export function forgetInvite(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* nothing to forget */
  }
}

const SEEN = 'rg.invite.code';

/**
 * Remembers the code of an invite the visitor opened, so checkout can fill
 * its referral field with it. Only a suggestion: nothing is applied until the
 * buyer presses Apply, and the server decides whether it may be.
 */
export function rememberSeenCode(code: string): void {
  try {
    localStorage.setItem(SEEN, code.toUpperCase());
  } catch {
    /* storage refused: the field starts empty */
  }
}

/** The code of the last invite opened, or an empty string. */
export function seenCode(): string {
  try {
    return localStorage.getItem(SEEN) ?? '';
  } catch {
    return '';
  }
}
