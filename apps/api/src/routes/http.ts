import type { Context } from 'hono';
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
