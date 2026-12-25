// MUST stay first: the SDK patches modules as they are required, so anything
// imported above this line is never instrumented. See instrument.ts.
import './instrument.js';
import { getRequestListener, serve } from '@hono/node-server';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { defineInt, defineSecret } from 'firebase-functions/params';
import { flush } from '@sentry/hono/node';
import { createApp } from './app.js';
import {
  buildDeps,
  deployedMisconfiguration,
  isDeployedRuntime,
  localProductionAccess,
} from './composition.js';

/**
 * Runtime credentials, delivered from Secret Manager.
 *
 * They cannot come from an env file: the functions source directory is
 * `apps/api/dist`, a build artifact, so anything written there is destroyed by
 * the next build. Binding via `secrets:` below puts the value in `process.env`
 * when the function actually runs.
 *
 * Set before the first deploy:
 *   firebase functions:secrets:set ANTHROPIC_API_KEY
 *
 * The PayPal credentials are bound too, so payments work in the deployed
 * function. Note what binding costs: a bound secret must exist with a version or
 * the deploy FAILS. All three are therefore a hard prerequisite for deploying —
 * set them before the first deploy that includes this code:
 *   firebase functions:secrets:set PAYPAL_CLIENT_ID
 *   firebase functions:secrets:set PAYPAL_CLIENT_SECRET
 *   firebase functions:secrets:set PAYPAL_WEBHOOK_ID
 *
 * The code itself still treats payment as optional — `composition.ts` answers
 * "not configured" and every other route works — so a fork that removes these
 * three entries from the array below deploys and runs fine without a merchant
 * account. The binding is what makes them available, not what makes them
 * required by the application.
 *
 * Non-secret configuration (CORS origin, model tiers, the PayPal environment and
 * its plan-id mapping) travels a different path — `apps/api/.env.deploy`, copied
 * into the artifact by `nx run api:package`.
 */
const ANTHROPIC_API_KEY = defineSecret('ANTHROPIC_API_KEY');
const PAYPAL_CLIENT_ID = defineSecret('PAYPAL_CLIENT_ID');
const PAYPAL_CLIENT_SECRET = defineSecret('PAYPAL_CLIENT_SECRET');
const PAYPAL_WEBHOOK_ID = defineSecret('PAYPAL_WEBHOOK_ID');
/** The assessment service's key (#146); its URL is plain config (`SYNAPSET_URL`). */
const SYNAPSET_API_KEY = defineSecret('SYNAPSET_API_KEY');
/**
 * Google Calendar (#177): the OAuth client's secret, and the key that encrypts
 * what Google grants. Bound like the others, so BOTH must exist before a deploy,
 * even while the feature is off (`GOOGLE_CALENDAR_CLIENT_ID` empty). See "Google
 * Calendar" in the README.
 */
const GOOGLE_CALENDAR_CLIENT_SECRET = defineSecret(
  'GOOGLE_CALENDAR_CLIENT_SECRET',
);
const CALENDAR_TOKEN_KEY = defineSecret('CALENDAR_TOKEN_KEY');
const CALENDAR_SECRETS = [GOOGLE_CALENDAR_CLIENT_SECRET, CALENDAR_TOKEN_KEY];

/*
 * Capacity, tuned per environment in `.env.deploy` rather than in code
 * (`production-capacity`, #98). See docs/production-capacity.md for how to size
 * them against the model provider's limits.
 */
const API_MIN_INSTANCES = defineInt('API_MIN_INSTANCES', { default: 1 });
const API_MAX_INSTANCES = defineInt('API_MAX_INSTANCES', { default: 20 });
const WORK_MAX_INSTANCES = defineInt('WORK_MAX_INSTANCES', { default: 40 });

// Load a local `.env` for development (no-op in the Functions runtime / tests).
if (!process.env['VITEST']) {
  try {
    process.loadEnvFile();
  } catch {
    // no .env present — rely on the process environment
  }
}

/** Production wiring: Anthropic adapter + Firestore store (adapters are lazy). */
const deps = buildDeps();
export const app = createApp(deps);

/**
 * Cloud Functions v2 entries. `getRequestListener` turns the Hono Web `fetch`
 * handler into a Node listener `onRequest` accepts.
 *
 * TWO functions serve the SAME app (`production-capacity`, #98). They differ in
 * instance class, not in code: `api` takes quick requests at high concurrency
 * with a warm instance; `apiWork` takes model calls, extraction and rendering,
 * which hold a slot for up to two minutes and a parsed PDF in memory. Kept
 * apart, a queue of rewrites cannot starve the reads that paint the app. The
 * web decides which to call; a request that reaches the other one still works.
 *
 * The SPA calls both on their DIRECT urls, never through a Hosting rewrite
 * (Hosting caps proxied requests at 60s).
 */
const listener = getRequestListener(app.fetch);

const SECRETS = [
  ANTHROPIC_API_KEY,
  PAYPAL_CLIENT_ID,
  PAYPAL_CLIENT_SECRET,
  PAYPAL_WEBHOOK_ID,
  SYNAPSET_API_KEY,
  ...CALENDAR_SECRETS,
];

/**
 * Flush after the response, so an instance reclaimed by the platform cannot
 * drop the event that explains the failure that caused it. `res.once` rather
 * than `await`: the handler must not delay the response, and a failing flush
 * must never surface as a failed request.
 */
const handle = (
  req: Parameters<typeof listener>[0],
  res: Parameters<typeof listener>[1],
) => {
  res.once('close', () => {
    void flush(2000).catch(() => undefined);
  });
  return listener(req, res);
};

/**
 * Quick requests. Concurrency 80 is Cloud Run's default and right for I/O-bound
 * reads; a warm instance removes the cold start from the first screen. 60s: a
 * quick request that takes longer is hung, and should fail rather than hold
 * the slot.
 */
export const api = onRequest(
  {
    timeoutSeconds: 60,
    memory: '512MiB',
    cpu: 1,
    region: 'us-central1',
    concurrency: 80,
    minInstances: API_MIN_INSTANCES,
    maxInstances: API_MAX_INSTANCES,
    secrets: SECRETS,
  },
  handle,
);

/**
 * Long work. `timeoutSeconds: 600` — ~5x the 60–120s writer, not the 3600s
 * ceiling: the instance bills while a request is in flight, so a wedged stream
 * is reaped at a bounded cost.
 *
 * 8 per instance: each slot may hold a 5 MB upload's parse or a stream and a
 * model response, and 8 × ~100 MB fits 1 GiB. `WORK_MAX_INSTANCES × 8` is the
 * global cap on concurrent model calls — the ceiling on spend, and the number
 * to keep under the provider's rate limits. Past it the platform answers 429,
 * which the app reads as "busy".
 */
export const apiWork = onRequest(
  {
    timeoutSeconds: 600,
    memory: '1GiB',
    cpu: 1,
    region: 'us-central1',
    concurrency: 8,
    maxInstances: WORK_MAX_INSTANCES,
    secrets: SECRETS,
  },
  handle,
);

/**
 * Finishes account deletions (`account-deletion`, #28): the ones a failed step
 * left pending, and the final pass each deletion owes once the ID tokens issued
 * before it have expired. Hourly, because the final pass is due 65 minutes
 * after the identity is removed and a retry's shortest backoff is an hour.
 *
 * Bound to the PayPal secrets because a pending deletion may still have a
 * subscription to cancel, and to the calendar's because it may still have
 * access at Google to withdraw. Refuses to run on a misconfigured deployment for the
 * same reason the API refuses requests there.
 */
export const accountDeletionSweep = onSchedule(
  {
    schedule: 'every 60 minutes',
    region: 'us-central1',
    timeoutSeconds: 540,
    memory: '256MiB',
    maxInstances: 1,
    secrets: [
      PAYPAL_CLIENT_ID,
      PAYPAL_CLIENT_SECRET,
      PAYPAL_WEBHOOK_ID,
      ...CALENDAR_SECRETS,
    ],
  },
  async () => {
    const misconfigured = deployedMisconfiguration();
    if (misconfigured) throw new Error(misconfigured);
    try {
      await deps.accountDeletion.sweep();
    } catch (error) {
      // Each deletion reports its own failure; this is the sweep itself failing.
      await deps.reportFailure(error, {
        process: 'account.delete',
        step: 'sweep',
      });
      throw error;
    } finally {
      await flush(2000).catch(() => undefined);
    }
  },
);

/**
 * Erases guests whose 7 days are up (`guest-try-before-signup`, #117). Each
 * one is checked against the live identity first, so a guest who signed up is
 * never erased. Bound to the PayPal secrets for the same reason as the
 * deletion sweep: it deletes through the same account deletion.
 */
export const guestExpirySweep = onSchedule(
  {
    schedule: 'every 60 minutes',
    region: 'us-central1',
    timeoutSeconds: 540,
    memory: '256MiB',
    maxInstances: 1,
    secrets: [PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID],
  },
  async () => {
    const misconfigured = deployedMisconfiguration();
    if (misconfigured) throw new Error(misconfigured);
    try {
      await deps.guestExpiry.sweep();
    } catch (error) {
      // Each guest reports its own failure; this is the sweep itself failing.
      await deps.reportFailure(error, {
        process: 'guest.expire',
        step: 'sweep',
      });
      throw error;
    } finally {
      await flush(2000).catch(() => undefined);
    }
  },
);

/**
 * The payment backstop (`payment-events-hardening`): every subscription the
 * provider may still bill is re-read and applied, so a renewal, a failed
 * charge or a cancellation whose notification was lost is recorded within six
 * hours, and a webhook missing a notification type is reported. Each record
 * reports its own failure; this is the sweep itself failing.
 */
export const paymentReconcileSweep = onSchedule(
  {
    schedule: 'every 6 hours',
    region: 'us-central1',
    timeoutSeconds: 540,
    memory: '256MiB',
    maxInstances: 1,
    secrets: [PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_WEBHOOK_ID],
  },
  async () => {
    const misconfigured = deployedMisconfiguration();
    if (misconfigured) throw new Error(misconfigured);
    if (!deps.reconcileSweep) return;
    try {
      const result = await deps.reconcileSweep();
      const summary = {
        checked: result.checked,
        failed: result.failed,
        gaps: result.gaps.length,
      };
      /*
       * Logged at error level when anything needs a look, so the log-based
       * alert (`tools/setup-monitoring.sh`) fires without depending on Sentry.
       * Each problem is already reported; this line is the heartbeat.
       */
      if (summary.failed > 0 || summary.gaps > 0) {
        console.error('payment reconcile sweep found problems', summary);
      } else {
        console.info('payment reconcile sweep', summary);
      }
    } catch (error) {
      await deps.reportFailure(error, {
        process: 'payment.reconcile',
        step: 'sweep',
      });
      throw error;
    } finally {
      await flush(2000).catch(() => undefined);
    }
  },
);

/**
 * Keeps connected Google calendars in step (`google-calendar-sync`, #177):
 * sends the changes that could not be sent when they were made, and reads the
 * calendars whose turn has come — every six hours, sooner after a failure. Both
 * are one indexed query, so accounts with nothing to do cost nothing.
 */
export const calendarSyncSweep = onSchedule(
  {
    schedule: 'every 15 minutes',
    region: 'us-central1',
    timeoutSeconds: 540,
    memory: '256MiB',
    maxInstances: 1,
    secrets: CALENDAR_SECRETS,
  },
  async () => {
    const misconfigured = deployedMisconfiguration();
    if (misconfigured) throw new Error(misconfigured);
    if (!deps.calendarSync) return;
    try {
      await deps.calendarSync.sweep();
    } catch (error) {
      // Each account reports its own failure; this is the sweep itself failing.
      await deps.reportFailure(error, {
        process: 'calendar.pull',
        step: 'sweep',
      });
      throw error;
    } finally {
      await flush(2000).catch(() => undefined);
    }
  },
);

/**
 * Start a local listener only when nothing else owns the process.
 *
 * Three contexts must NOT bind a port:
 *
 * - **Firebase CLI discovery.** The CLI loads this module during deploy to find
 *   exported functions, with `FUNCTIONS_CONTROL_API=true` and `PORT` set to its
 *   own admin port. Without this guard `serve()` runs and the deploy dies with
 *   `EADDRINUSE`. (`K_SERVICE`/`FUNCTION_TARGET` are absent in that pass, so
 *   they do not cover it, and `require.main === module` does not work either —
 *   the Nx build emits a bootstrap shim, so the real entry is never `main`.)
 * - **The deployed runtime**, where the platform owns the listener.
 * - **Tests.**
 */
const underFirebaseCli = process.env['FUNCTIONS_CONTROL_API'] === 'true';
if (!underFirebaseCli && !process.env['VITEST'] && !isDeployedRuntime()) {
  /* Never production data from a developer's machine. */
  const unsafe = localProductionAccess();
  if (unsafe) {
    console.error(`[api] refusing to start: ${unsafe}. See .env.example.`);
    process.exit(1);
  }
  const port = Number(process.env['PORT'] ?? 3000);
  serve({ fetch: app.fetch, port }, (info) => {
    console.log(`cvgs-api listening on http://localhost:${info.port}`);
    void seedDemoIfAsked();
  });
}

/**
 * Put a finished, exportable resume in front of a developer.
 *
 * Looking at the export by hand otherwise needs a real model call to produce a
 * tailored resume and a real purchase to grant `template_export` — slow and
 * expensive, to look at a PDF.
 *
 * Guarded twice, and both guards matter. `CVGS_SEED_DEMO` must be asked for
 * explicitly, and the store must be the in-memory one — so this cannot write to
 * Firestore, cannot run in the deployed function (which never reaches this
 * branch anyway), and cannot mint an entitled subscription anywhere it would
 * outlive the process. For the emulator, `nx run api:seed-run` does the same
 * thing against Firestore, with its own guard.
 */
async function seedDemoIfAsked(): Promise<void> {
  if (process.env['CVGS_SEED_DEMO'] !== '1') return;
  if (process.env['CVGS_STORE'] !== 'memory') {
    console.error(
      '[seed] CVGS_SEED_DEMO needs CVGS_STORE=memory. Use ' +
        '`nx run api:seed-run` against the emulator instead.',
    );
    return;
  }
  const { seedDemo } = await import('./dev/demo-fixture.js');
  const owner = process.env['CVGS_SEED_OWNER'] ?? 'dev-user';
  const runId = await seedDemo(deps.runStore, deps.subscriptionStore, owner);
  console.log(`[seed] exportable resume for ${owner}: ${runId}`);
  console.log(`[seed] open http://localhost:4200/resumes/${runId}/editor`);
}
