import { RateLimitedError, type RateLimiter } from '@resumegraph/core';

/** The window a moment falls in, aligned to the epoch so every instance agrees. */
export function windowOf(
  nowMs: number,
  windowSeconds: number,
): { start: number; resetsInSeconds: number } {
  const size = windowSeconds * 1000;
  const start = Math.floor(nowMs / size) * size;
  return {
    start,
    resetsInSeconds: Math.max(1, Math.ceil((start + size - nowMs) / 1000)),
  };
}

/**
 * Work that costs real money but draws no allowance: extraction and rendering
 * are billed compute, and a rewrite re-runs the most expensive model call on an
 * allowance spent once, at analysis.
 */
export type RateLimitedWork =
  | 'extract'
  | 'source_add'
  | 'export'
  | 'rewrite'
  | 'data_export'
  | 'extension_token';

const HOUR = 3600;

/**
 * Per account per hour. Generous for a person — a few imports, a few rewrites,
 * an export after every edit — and far below what abuse needs.
 */
const DEFAULT_LIMITS: Record<RateLimitedWork, number> = {
  extract: 30,
  source_add: 20,
  export: 120,
  rewrite: 20,
  // Reads every document the account has; a person needs one, not dozens.
  data_export: 5,
  // Connecting the browser extension: a handful a day is normal use.
  extension_token: 20,
};

const ENV: Record<RateLimitedWork, string> = {
  extract: 'CVGS_LIMIT_EXTRACT_PER_HOUR',
  source_add: 'CVGS_LIMIT_SOURCE_ADD_PER_HOUR',
  export: 'CVGS_LIMIT_EXPORT_PER_HOUR',
  rewrite: 'CVGS_LIMIT_REWRITE_PER_HOUR',
  data_export: 'CVGS_LIMIT_DATA_EXPORT_PER_HOUR',
  extension_token: 'CVGS_LIMIT_EXTENSION_TOKEN_PER_HOUR',
};

function limitFor(work: RateLimitedWork): number {
  const configured = Number(process.env[ENV[work]]);
  return Number.isInteger(configured) && configured > 0
    ? configured
    : DEFAULT_LIMITS[work];
}

/** Throws `RateLimitedError` when the account is over its limit for `work`. */
export type RateLimit = (uid: string, work: RateLimitedWork) => Promise<void>;

/**
 * The check routes call once they know who is asking.
 *
 * **Fails open.** A counter that cannot be read is reported and the request
 * proceeds: refusing every upload because the limiter is down would turn a
 * protective measure into an outage, and the function's instance cap still
 * bounds the worst case.
 */
export function makeRateLimit(
  limiter: RateLimiter,
  onLimiterError: (error: unknown) => void,
): RateLimit {
  return async (uid, work) => {
    let decision;
    try {
      decision = await limiter.hit(`${uid}:${work}`, limitFor(work), HOUR);
    } catch (error) {
      onLimiterError(error);
      return;
    }
    if (!decision.allowed) {
      throw new RateLimitedError(decision.retryAfterSeconds);
    }
  };
}
