import type { Context } from 'hono';
import { applicationEtag, versionFromIfMatch } from '@resumegraph/core';
import type { z } from 'zod';

/**
 * A rejected body, described one way across the API (`api-route-hygiene`,
 * #156): the failing path and the message only. Zod 4 does not echo input, and
 * this shape keeps it that way whatever the schema's error map does.
 */
export function invalidRequest(c: Context, error: z.ZodError): Response {
  return c.json(
    {
      error: 'invalid_request',
      issues: error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    },
    400,
  );
}

/**
 * The request's JSON body checked against `schema`. A body that is not JSON at
 * all reads as `fallback` (`null` by default), so it fails the schema like any
 * other bad body instead of throwing a `500`.
 *
 *   const parsed = await readBody(c, Schema);
 *   if (!parsed.success) return invalidRequest(c, parsed.error);
 */
export async function readBody<S extends z.ZodType>(
  c: Context,
  schema: S,
  fallback: unknown = null,
): Promise<z.ZodSafeParseResult<z.infer<S>>> {
  return schema.safeParse(await c.req.json().catch(() => fallback));
}

/** The one 404 every owner-scoped route answers: missing and not-yours alike. */
export function notFound(c: Context): Response {
  return c.json({ error: 'not_found' }, 404);
}

/**
 * A versioned record's view, with its version as a strong entity tag, so the
 * next edit can send it back in `If-Match` (#122).
 */
export function taggedJson(
  c: Context,
  version: number,
  view: unknown,
  status: 200 | 201 = 200,
): Response {
  c.header('ETag', applicationEtag(version));
  return c.json(view, status);
}

/**
 * The version an edit was made against, from `If-Match`, or the `428` to
 * return when the header is missing: an edit that names no version could
 * overwrite one it never saw.
 */
export function ifMatchVersion(c: Context): number | undefined | Response {
  const ifMatch = c.req.header('If-Match');
  if (!ifMatch) return c.json({ error: 'precondition_required' }, 428);
  return versionFromIfMatch(ifMatch);
}
