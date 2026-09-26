import type { Context } from 'hono';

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
