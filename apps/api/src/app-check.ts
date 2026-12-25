import type { MiddlewareHandler } from 'hono';
import { AppCheckFailedError } from '@resumegraph/core';
import { APP_CHECK_VALID } from './auth.js';

/**
 * Whether a request must prove it came from the real app
 * (`production-capacity`, #98). `off` by default: enforcing before the web
 * sends tokens would refuse every real user.
 */
export type AppCheckMode = 'off' | 'monitor' | 'enforce';

/** True when the token is a valid App Check token for this project. */
export type AppCheckVerifier = (token: string) => Promise<boolean>;

export interface AppCheckConfig {
  mode: AppCheckMode;
  verify: AppCheckVerifier;
}

export function readAppCheckMode(
  env: NodeJS.ProcessEnv = process.env,
): AppCheckMode {
  const mode = env['CVGS_APP_CHECK'];
  return mode === 'monitor' || mode === 'enforce' ? mode : 'off';
}

/** Callers that cannot carry a token: the uptime checker, PayPal, and Google Calendar. */
/*
 * Paths App Check never applies to: the health check, the payment provider's
 * webhook, Google Calendar's notifications (#177), and the public template catalog — the same body for everyone, with
 * no account, no cost and no user data, which the deploy's smoke test reads
 * with no token (`ci.yml`, "Verify the deployed API serves this build's
 * catalog"). Enforcing it would fail every deploy at its last step.
 */
const EXEMPT = new Set([
  '/health',
  '/payments/webhook',
  '/webhooks/google-calendar',
  '/templates',
]);

/* A shared link is opened by a recruiter's browser, which has no attestation (#142). */
const EXEMPT_PREFIX = '/public/';

export const APP_CHECK_HEADER = 'x-firebase-appcheck';

/**
 * Checks the App Check token before any route runs. In `monitor` a missing or
 * invalid token is logged — one structured line, no identity, so a log-based
 * metric can count them before switching to `enforce` — and the request is
 * served.
 */
export function appCheck(config?: AppCheckConfig): MiddlewareHandler {
  return async (c, next) => {
    if (
      !config ||
      config.mode === 'off' ||
      c.req.method === 'OPTIONS' ||
      EXEMPT.has(c.req.path) ||
      c.req.path.startsWith(EXEMPT_PREFIX)
    ) {
      return next();
    }
    const token = c.req.header(APP_CHECK_HEADER);
    const valid = token ? await config.verify(token).catch(() => false) : false;
    // Read by the guest gate, which requires a valid token in `monitor` too.
    c.set(APP_CHECK_VALID as never, valid as never);
    if (!valid) {
      console.info('[app-check]', {
        outcome: token ? 'invalid' : 'missing',
        mode: config.mode,
        method: c.req.method,
      });
      if (config.mode === 'enforce') throw new AppCheckFailedError();
    }
    return next();
  };
}
