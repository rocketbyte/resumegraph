import type { Context } from 'hono';
import { RateLimitedError, type RateLimiter } from '@resumegraph/core';
import { addressKey, clientAddress } from './guest-limit.js';

/** What a stranger may do on a shared link (#142), limited per network. */
export type PublicWork = 'public_read' | 'public_view';

const HOUR = 3600;

const DEFAULT_PER_HOUR: Record<PublicWork, number> = {
  // A recruiter opens a handful of links; a scraper opens thousands.
  public_read: 120,
  // Counted at most once per link per browser per day by the page itself.
  public_view: 30,
};

const ENV: Record<PublicWork, string> = {
  public_read: 'CVGS_LIMIT_PUBLIC_READ_PER_IP_PER_HOUR',
  public_view: 'CVGS_LIMIT_PUBLIC_VIEW_PER_IP_PER_HOUR',
};

export interface PublicLimitConfig {
  /** Keys the address hash; the guest key, one secret for every stranger. */
  addressKey?: string;
  perHour: Record<PublicWork, number>;
}

function positive(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export function readPublicLimitConfig(
  env: NodeJS.ProcessEnv = process.env,
): PublicLimitConfig {
  return {
    addressKey: env['CVGS_GUEST_ADDRESS_KEY']?.trim() || undefined,
    perHour: {
      public_read: positive(env[ENV.public_read], DEFAULT_PER_HOUR.public_read),
      public_view: positive(env[ENV.public_view], DEFAULT_PER_HOUR.public_view),
    },
  };
}

export type PublicLimit = (c: Context, work: PublicWork) => Promise<void>;

/** How long a refused stranger is told to wait when the limiter cannot answer. */
const UNAVAILABLE_RETRY_SECONDS = 60;

/**
 * Limits on the public share endpoints. Fails CLOSED, like the guest limit: a
 * stranger has nothing at stake, so when no address key is configured or the
 * limiter cannot answer, the request is refused rather than served unlimited.
 */
export function makePublicLimit(
  limiter: RateLimiter,
  config: PublicLimitConfig,
  onError: (error: unknown) => void,
): PublicLimit {
  let warned = false;
  return async (c, work) => {
    if (!config.addressKey) {
      if (!warned) {
        warned = true;
        console.error(
          '[public] CVGS_GUEST_ADDRESS_KEY is not set; shared links are refused.',
        );
      }
      throw new RateLimitedError(UNAVAILABLE_RETRY_SECONDS);
    }
    const address = addressKey(config.addressKey, clientAddress(c));
    let decision;
    try {
      decision = await limiter.hit(
        `${work}-ip:${address}`,
        config.perHour[work],
        HOUR,
      );
    } catch (error) {
      onError(error);
      throw new RateLimitedError(UNAVAILABLE_RETRY_SECONDS);
    }
    if (!decision.allowed) {
      throw new RateLimitedError(decision.retryAfterSeconds);
    }
  };
}
