import type { Context } from 'hono';
import {
  MODEL_BUSY_RETRY_AFTER_SECONDS,
  ModelBusyError,
} from '@resumegraph/core';

/**
 * The response for a model call the provider refused for capacity, or null for
 * any other failure. `503` with `Retry-After`, so the app says "busy, try again
 * shortly" rather than "failed" (`production-capacity`, #98). `extra` carries
 * what the route's own failure response would have: a run id, a reference.
 */
export function modelBusyResponse(
  c: Context,
  error: unknown,
  extra: Record<string, unknown> = {},
): Response | null {
  if (!(error instanceof ModelBusyError)) return null;
  c.header('Retry-After', String(MODEL_BUSY_RETRY_AFTER_SECONDS));
  return c.json({ error: 'model_busy', ...extra }, 503);
}
