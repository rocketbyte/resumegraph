import { defineConfig } from 'vitest/config';

export default defineConfig(() => ({
  root: __dirname,
  cacheDir: '../../node_modules/.vite/apps/api',
  test: {
    name: 'api',
    watch: false,
    globals: true,
    environment: 'node',
    /*
     * No test may reach Firebase.
     *
     * `buildDeps` picks in-memory stores only when this is set, so a spec that
     * overrides some stores and not others silently got real Firestore adapters
     * for the rest. That passed on any machine with `gcloud auth
     * application-default login` — by talking to the real project — and failed
     * in CI, where there are no credentials. The suite was both hitting
     * production data and hiding it behind a green local run.
     *
     * Set here rather than per-spec so it cannot be forgotten by the next one.
     * The few tests that exercise the production branch stub the variable
     * themselves and restore it.
     */
    env: {
      CVGS_STORE: 'memory',
      /*
       * No test may reach a MERCHANT ACCOUNT either, for the same reason and by
       * the same mechanism as the store above.
       *
       * Nx loads the workspace `.env` into every task, so the moment a developer
       * fills in real PayPal credentials to try checkout locally, `buildPayments`
       * starts succeeding inside the suite: the spec asserting that an
       * unconfigured deployment answers 503 got a fully built payment stack and
       * a 200, and specs that meant to run without payments would quietly
       * construct a client pointed at a live merchant account.
       *
       * Blanked here rather than per-spec so it cannot be forgotten, and so the
       * suite's behaviour does not depend on what is in one machine's `.env`.
       * Tests that need payments pass an explicit stack to `buildDeps`.
       */
      PAYPAL_CLIENT_ID: '',
      PAYPAL_CLIENT_SECRET: '',
      PAYPAL_WEBHOOK_ID: '',
      /* And no Google Calendar, which a filled-in `.env` would switch on. */
      GOOGLE_CALENDAR_CLIENT_ID: '',
      GOOGLE_CALENDAR_CLIENT_SECRET: '',
      CALENDAR_TOKEN_KEY: '',
    },
    include: ['{src,tests}/**/*.{test,spec}.{js,mjs,cjs,ts,mts,cts,jsx,tsx}'],
    reporters: ['default'],
    coverage: {
      reportsDirectory: './test-output/vitest/coverage',
      provider: 'v8' as const,
    },
  },
}));
