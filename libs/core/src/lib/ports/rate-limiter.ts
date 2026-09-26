/** What a limiter answers for one request. */
export type RateLimitDecision =
  { allowed: true } | { allowed: false; retryAfterSeconds: number };

/**
 * Counts requests per key in fixed windows, shared by every instance of the
 * service, so a limit holds however many instances serve the traffic.
 *
 * `key` names who and what (`<uid>:export`); `limit` is how many requests one
 * window allows; the window is `windowSeconds` long, aligned to the epoch.
 */
export interface RateLimiter {
  hit(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<RateLimitDecision>;
  /** Drop every counter whose key starts with `keyPrefix`; yields how many. */
  forget(keyPrefix: string): Promise<number>;
}
