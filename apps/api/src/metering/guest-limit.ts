import { createHmac } from 'node:crypto';
import type { Context } from 'hono';
import {
  GUEST_LIMITS,
  GuestLimitError,
  type RateLimiter,
  type RunStore,
} from '@resumegraph/core';

/** Guest work limited per network and, for tailoring, by the day's budget. */
export type GuestWork = 'extract' | 'run';

const HOUR = 3600;
const DAY = 24 * HOUR;

const DEFAULT_PER_ADDRESS_PER_HOUR = 10;
const DEFAULT_RUNS_PER_DAY = 100;

function positive(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

export interface GuestLimitConfig {
  /** Keys the address hash. Unset means guest uploads are refused. */
  addressKey?: string;
  perAddressPerHour: number;
  /** Tailored resumes all guests together may make in a day. */
  runsPerDay: number;
}

export function readGuestLimitConfig(
  env: NodeJS.ProcessEnv = process.env,
): GuestLimitConfig {
  return {
    addressKey: env['CVGS_GUEST_ADDRESS_KEY']?.trim() || undefined,
    perAddressPerHour: positive(
      env['CVGS_LIMIT_GUEST_EXTRACT_PER_IP_PER_HOUR'],
      DEFAULT_PER_ADDRESS_PER_HOUR,
    ),
    runsPerDay: positive(env['CVGS_GUEST_RUNS_PER_DAY'], DEFAULT_RUNS_PER_DAY),
  };
}

/**
 * The caller's address as Google's front end saw it: the LAST entry of
 * `X-Forwarded-For`. The front end appends the address it received the
 * connection from, so anything a client wrote into the header sits to its
 * left and cannot change this value.
 */
export function clientAddress(c: Context): string {
  const forwarded = c.req.header('x-forwarded-for') ?? '';
  const last = forwarded
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean)
    .at(-1);
  return last ?? 'unknown';
}

/** A keyed hash of the address: countable, never reversible, never stored raw. */
export function addressKey(key: string, address: string): string {
  return createHmac('sha256', key)
    .update(address)
    .digest('base64url')
    .slice(0, 22);
}

export type GuestLimit = (c: Context, work: GuestWork) => Promise<void>;

/**
 * Guest limits (`guest-try-before-signup`, #117). Fails CLOSED: a guest is a
 * stranger with no allowance at stake, so when the limiter cannot answer, or no
 * address key is configured, the upload is refused rather than let through —
 * the opposite of the account limiter, which serves the paying customer.
 */
export function makeGuestLimit(
  limiter: RateLimiter,
  config: GuestLimitConfig,
  onError: (error: unknown) => void,
): GuestLimit {
  let warned = false;
  return async (c, work) => {
    if (!config.addressKey) {
      if (!warned) {
        warned = true;
        console.error(
          '[guest] CVGS_GUEST_ADDRESS_KEY is not set; guest uploads are refused.',
        );
      }
      throw new GuestLimitError('unavailable');
    }
    const address = addressKey(config.addressKey, clientAddress(c));
    try {
      const perAddress = await limiter.hit(
        `guest-ip:${address}`,
        config.perAddressPerHour,
        HOUR,
      );
      if (!perAddress.allowed) throw new GuestLimitError('address');
      if (work === 'run') {
        const budget = await limiter.hit('guest:runs', config.runsPerDay, DAY);
        if (!budget.allowed) throw new GuestLimitError('budget');
      }
    } catch (error) {
      if (error instanceof GuestLimitError) throw error;
      onError(error);
      throw new GuestLimitError('unavailable');
    }
  };
}

/** Whether a guest may start another blank resume (#117). */
export async function guestMayStartBlank(
  runs: RunStore,
  owner: string,
): Promise<boolean> {
  const blanks = (await runs.listByOwner(owner)).filter(
    (r) => r.origin === 'scratch',
  ).length;
  return blanks < GUEST_LIMITS.blank_resumes;
}
