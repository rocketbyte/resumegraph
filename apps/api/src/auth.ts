import type { Context } from 'hono';
import { EmailUnverifiedError } from '@cvgs/core';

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
