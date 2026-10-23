import type { Context } from 'hono';
import {
  AccountRequiredError,
  AppCheckFailedError,
  EmailUnverifiedError,
  GUEST_SIGN_IN_PROVIDER,
} from '@resumegraph/core';

/**
 * Resolves the caller's owner id. Injected seam: `auth-accounts` (#7) replaces the
 * dev default with real Firebase Auth token verification, without touching routes.
 */
export type OwnerResolver = (c: Context) => Promise<string> | string;

/**
 * Dev owner resolver: trusts an `x-owner-id` header, falling back to a fixed dev
 * user. NOT for production — replaced by verified-token resolution in #7.
 */
export const devOwnerResolver: OwnerResolver = (c) =>
  c.req.header('x-owner-id') ?? 'dev-user';

/**
 * The caller's identity as the token knows it. `uid` is what every route scopes
 * by; `email` is only what `/me` stores on the profile so the account UI can
 * show who is signed in.
 *
 * @pii carries the caller's email.
 */
export interface CallerIdentity {
  uid: string;
  /** @pii — absent for providers that supply no address (anonymous, phone). */
  email?: string;
  /** When the person last actually signed in (epoch seconds), not when the token was refreshed. */
  auth_time?: number;
  /** Whether the provider has verified the address. */
  email_verified?: boolean;
  /** How they signed in: `password`, `google.com`, … */
  sign_in_provider?: string;
}

export type IdentityResolver = (
  c: Context,
) => Promise<CallerIdentity> | CallerIdentity;

/**
 * Mints a Firebase custom token for a uid — what the browser extension signs
 * in with (#141). A capability, not a lookup: whoever holds the token is that
 * account, so only the extension-token route calls it, for the verified caller.
 */
export type CustomTokenMinter = (uid: string) => Promise<string>;

/** Dev identity: the dev owner id, with an optional `x-owner-email`. Not for production. */
export const devIdentityResolver: IdentityResolver = (c) => ({
  uid: devOwnerResolver(c) as string,
  email: c.req.header('x-owner-email'),
  auth_time: Math.floor(Date.now() / 1000),
});

/**
 * Whether this request needs a verified email: a password account, not yet
 * verified, asking to create or change something. Reads are served so the app
 * renders; `PATCH /me` and `DELETE /me` are served so the person can set their
 * language, and leave (`production-capacity`, #98).
 */
function needsVerification(c: Context, caller: CallerIdentity): boolean {
  if (
    caller.sign_in_provider !== 'password' ||
    caller.email_verified !== false
  ) {
    return false;
  }
  const method = c.req.method;
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS')
    return false;
  return !(c.req.path === '/me' && (method === 'PATCH' || method === 'DELETE'));
}

/**
 * The same resolver, refusing an unverified password account's writes when
 * `CVGS_REQUIRE_VERIFIED_EMAIL=1`. Off by default: turning it on before the app
 * can send and re-check the verification would lock new accounts out.
 */
export function requiringVerifiedEmail(
  identity: IdentityResolver,
  env: NodeJS.ProcessEnv = process.env,
): IdentityResolver {
  if (env['CVGS_REQUIRE_VERIFIED_EMAIL'] !== '1') return identity;
  return async (c) => {
    const caller = await identity(c);
    if (needsVerification(c, caller)) throw new EmailUnverifiedError();
    return caller;
  };
}

/**
 * What a guest — an anonymous account (`guest-try-before-signup`, #117) — may
 * call: method and MATCHED ROUTE PATTERN, never the raw path, so `/runs/blank`
 * and `/runs/:id` cannot be confused and no query string widens a match.
 *
 * Default deny. A route not listed here refuses a guest with
 * `account_required`, including every route added after this list was written
 * — `app.spec.ts` enumerates the app's routes and fails until a new one is
 * classified. Reads of the guest's own (often empty) data are listed so the
 * app renders, and the one capped tailored resume; deleting, importing,
 * translating, writing letters, rendering a file, buying and changing the
 * career profile are not.
 */
export const GUEST_ROUTES: ReadonlySet<string> = new Set([
  'GET /me',
  'PATCH /me',
  'GET /usage',
  'GET /runs',
  'GET /runs/:id',
  'GET /runs/:id/job',
  'GET /runs/:id/languages',
  'GET /cover-letters',
  'GET /career-profile',
  'POST /runs/blank',
  // One tailored resume: read the file and the posting, analyze, interview, write.
  'POST /intake/resume',
  'POST /intake/job',
  'POST /runs',
  'POST /runs/:id/answers',
  'POST /runs/:id/retry',
  'PUT /runs/:id/presentation',
  'PUT /runs/:id/name',
  'PUT /runs/:id/archive',
]);

export function isGuestRoute(method: string, routePath: string): boolean {
  return GUEST_ROUTES.has(`${method.toUpperCase()} ${routePath}`);
}

/** The context key the gate sets on a guest's request. */
const GUEST_FLAG = 'cvgs.guest';
/** The context key the App Check middleware sets once it has checked a token. */
export const APP_CHECK_VALID = 'cvgs.appCheckValid';

/** Whether this request's caller is a guest. Set by {@link guestGate}. */
export function callerIsGuest(c: Context): boolean {
  return c.get(GUEST_FLAG as never) === true;
}

export interface GuestGateOptions {
  /** App Check's mode; anything but `off` makes a valid token mandatory for guests. */
  appCheckMode: () => 'off' | 'monitor' | 'enforce';
  /** Called once a guest request is allowed — records the guest's session. */
  onGuest?: (uid: string) => Promise<void>;
}

/**
 * The guest gate. An anonymous caller is served only on {@link GUEST_ROUTES},
 * and only with a valid App Check token whenever App Check is configured —
 * guests are the population a bot would impersonate, so they get the strict
 * mode before accounts do. Everyone else passes through unchanged.
 */
export function guestGate(
  identity: IdentityResolver,
  options: GuestGateOptions,
): IdentityResolver {
  return async (c) => {
    const caller = await identity(c);
    if (caller.sign_in_provider !== GUEST_SIGN_IN_PROVIDER) return caller;

    if (!isGuestRoute(c.req.method, c.req.routePath)) {
      throw new AccountRequiredError();
    }
    if (
      options.appCheckMode() !== 'off' &&
      c.get(APP_CHECK_VALID as never) !== true
    ) {
      throw new AppCheckFailedError();
    }
    c.set(GUEST_FLAG as never, true as never);
    await options.onGuest?.(caller.uid);
    return caller;
  };
}
