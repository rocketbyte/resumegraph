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
